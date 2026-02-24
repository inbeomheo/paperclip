"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import type { ConceptHistory } from "@/types"

const HISTORY_KEY = ["concept-history"]

// API 함수들
async function fetchHistory(conceptId: string): Promise<ConceptHistory[]> {
  const res = await fetch(`/api/concepts/${conceptId}/history`)
  if (!res.ok) throw new Error("히스토리를 불러오는데 실패했습니다.")
  return res.json()
}

async function restoreVersion({
  conceptId,
  version,
}: {
  conceptId: string
  version: number
}): Promise<{ success: boolean; newVersion: number }> {
  const res = await fetch(`/api/concepts/${conceptId}/history`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ version }),
  })
  if (!res.ok) {
    const error = await res.json()
    throw new Error(error.error || "버전 복원에 실패했습니다.")
  }
  return res.json()
}

// 훅들
export function useConceptHistory(conceptId: string) {
  return useQuery({
    queryKey: [...HISTORY_KEY, conceptId],
    queryFn: () => fetchHistory(conceptId),
    enabled: !!conceptId,
  })
}

export function useRestoreVersion() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: restoreVersion,
    onSuccess: (_, variables) => {
      // 히스토리 캐시 무효화
      queryClient.invalidateQueries({
        queryKey: [...HISTORY_KEY, variables.conceptId],
      })
      // 개념 캐시도 무효화
      queryClient.invalidateQueries({
        queryKey: ["concepts", variables.conceptId],
      })
      queryClient.invalidateQueries({
        queryKey: ["concepts"],
      })
    },
  })
}
