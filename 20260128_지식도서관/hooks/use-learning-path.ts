"use client"

import { useQuery } from "@tanstack/react-query"

interface LearningPathItem {
  id: string
  title: string
  status: string
  domain: string | null
  reason: string
  priority: number
  isPrerequisite: boolean
  needsReview: boolean
}

interface LearningPathResponse {
  path: LearningPathItem[]
  total: number
  targetId: string | null
}

export function useLearningPath(targetId?: string, limit: number = 10) {
  return useQuery<LearningPathResponse>({
    queryKey: ["learning-path", targetId, limit],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (targetId) params.set("target", targetId)
      params.set("limit", String(limit))

      const res = await fetch(`/api/learning-path?${params}`)
      if (!res.ok) throw new Error("학습 경로를 불러오는데 실패했습니다.")
      return res.json()
    },
  })
}

// 오늘의 추천 학습
export function useTodayRecommendations(limit: number = 5) {
  return useLearningPath(undefined, limit)
}
