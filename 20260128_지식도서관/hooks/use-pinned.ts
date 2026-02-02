"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import type { Concept } from "@/types"

interface PinnedConcept extends Concept {
  tags?: { tag: { id: string; name: string; color: string } }[]
}

// 핀된 개념 목록 조회
export function usePinnedConcepts() {
  return useQuery<PinnedConcept[]>({
    queryKey: ["concepts", "pinned"],
    queryFn: async () => {
      const res = await fetch("/api/concepts/pinned")
      if (!res.ok) throw new Error("Failed to fetch pinned concepts")
      return res.json()
    },
  })
}

// 핀 토글
export function useTogglePin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (conceptId: string) => {
      const res = await fetch(`/api/concepts/${conceptId}/pin`, {
        method: "PUT",
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "Failed to toggle pin")
      }
      return res.json()
    },
    onSuccess: () => {
      // 핀 목록과 개념 목록 모두 갱신
      queryClient.invalidateQueries({ queryKey: ["concepts", "pinned"] })
      queryClient.invalidateQueries({ queryKey: ["concepts"] })
    },
  })
}
