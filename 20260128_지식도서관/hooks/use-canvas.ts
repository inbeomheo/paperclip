"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

interface Position {
  x: number
  y: number
}

interface Viewport {
  x: number
  y: number
  zoom: number
}

interface CanvasLayout {
  id: string
  name: string
  positions: Record<string, Position>
  viewport: Viewport | null
  isDefault: boolean
}

// 캔버스 레이아웃 조회
export function useCanvasLayout(name: string = "default") {
  return useQuery<CanvasLayout>({
    queryKey: ["canvas", name],
    queryFn: async () => {
      const res = await fetch(`/api/canvas?name=${name}`)
      if (!res.ok) throw new Error("레이아웃을 불러오는데 실패했습니다.")
      return res.json()
    },
  })
}

// 캔버스 레이아웃 저장
export function useSaveCanvasLayout() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      name = "default",
      positions,
      viewport,
    }: {
      name?: string
      positions: Record<string, Position>
      viewport?: Viewport
    }) => {
      const res = await fetch("/api/canvas", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, positions, viewport }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "레이아웃 저장에 실패했습니다.")
      }

      return res.json()
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["canvas", variables.name || "default"],
      })
    },
  })
}
