"use client"

import { useQuery } from "@tanstack/react-query"
import type { Stats } from "@/types"

// 기본 통계
async function fetchStats(): Promise<Stats> {
  const res = await fetch("/api/stats")
  if (!res.ok) throw new Error("통계를 불러오는데 실패했습니다.")
  return res.json()
}

export function useStats() {
  return useQuery({
    queryKey: ["stats"],
    queryFn: fetchStats,
    refetchInterval: 60000, // 1분마다 갱신
  })
}

// 복습 통계 타입
export interface ReviewStats {
  totalReviews: number
  successRate: number
  avgEaseFactor: number
  activeConceptsCount: number
  qualityDistribution: {
    labels: string[]
    data: number[]
  }
  weekly: {
    reviewCount: number
    successRate: number
  }
  dailyReviews: Array<{
    date: string
    count: number
    successCount: number
  }>
  activityHeatmap: Array<{
    date: string
    count: number
  }>
}

// 복습 통계 조회
async function fetchReviewStats(): Promise<ReviewStats> {
  const res = await fetch("/api/stats/review")
  if (!res.ok) throw new Error("복습 통계를 불러오는데 실패했습니다.")
  return res.json()
}

export function useReviewStats() {
  return useQuery({
    queryKey: ["stats", "review"],
    queryFn: fetchReviewStats,
    staleTime: 1000 * 60 * 5, // 5분간 캐시
  })
}
