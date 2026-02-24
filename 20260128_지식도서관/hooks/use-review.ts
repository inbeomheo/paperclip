"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

interface ReviewConcept {
  id: string
  title: string
  status: string
  domain: string | null
  definitionL5: string | null
  lastReviewedAt: string | null
  nextReviewAt: string | null
  interval: number
  repetition: number
  easeFactor: number
  daysOverdue: number
  priority: "high" | "medium" | "low" | "new"
  isNew?: boolean
}

interface ReviewResponse {
  due: ReviewConcept[]
  new: ReviewConcept[]
  total: number
  stats: {
    dueCount: number
    newCount: number
    highPriority: number
    mediumPriority: number
  }
}

interface ReviewHistoryItem {
  id: string
  conceptId: string
  reviewedAt: string
  quality: number
  easeFactor: number
  interval: number
  repetition: number
  nextReviewAt: string
}

interface MaturityProgress {
  progress: number
  nextMilestone: string
}

interface ConceptReviewHistory {
  reviews: ReviewHistoryItem[]
  latest: {
    nextReviewAt: string
    interval: number
    easeFactor: number
    repetition: number
    lastQuality: number
  } | null
  totalReviews: number
  maturityProgress: MaturityProgress | null
}

interface RecordReviewResult {
  success: boolean
  review: ReviewHistoryItem
  nextReview: {
    date: string
    interval: number
    easeFactor: number
  }
  maturity: {
    upgraded: boolean
    newStatus: string
    reason: string
  } | null
}

// 복습 필요 개념 조회
async function fetchReviewConcepts(): Promise<ReviewResponse> {
  const res = await fetch("/api/review")
  if (!res.ok) throw new Error("복습 개념을 불러오는데 실패했습니다.")
  return res.json()
}

export function useReviewConcepts() {
  return useQuery({
    queryKey: ["review"],
    queryFn: fetchReviewConcepts,
    staleTime: 1000 * 60 * 5, // 5분간 캐시
  })
}

// 특정 개념의 복습 기록 조회
async function fetchConceptReviewHistory(conceptId: string): Promise<ConceptReviewHistory> {
  const res = await fetch(`/api/review/${conceptId}`)
  if (!res.ok) throw new Error("복습 기록을 불러오는데 실패했습니다.")
  return res.json()
}

export function useConceptReviewHistory(conceptId: string) {
  return useQuery({
    queryKey: ["review", conceptId],
    queryFn: () => fetchConceptReviewHistory(conceptId),
    enabled: !!conceptId,
  })
}

// 복습 완료 기록
async function recordReview(conceptId: string, quality: number): Promise<RecordReviewResult> {
  const res = await fetch(`/api/review/${conceptId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quality }),
  })
  if (!res.ok) {
    const error = await res.json()
    throw new Error(error.error || "복습 기록에 실패했습니다.")
  }
  return res.json()
}

export function useRecordReview() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ conceptId, quality }: { conceptId: string; quality: number }) =>
      recordReview(conceptId, quality),
    onSuccess: (result, variables) => {
      // 캐시 무효화
      queryClient.invalidateQueries({ queryKey: ["review"] })
      queryClient.invalidateQueries({ queryKey: ["review", variables.conceptId] })

      // 성숙도가 승급되면 개념 목록도 갱신
      if (result.maturity?.upgraded) {
        queryClient.invalidateQueries({ queryKey: ["concepts"] })
        queryClient.invalidateQueries({ queryKey: ["concepts", variables.conceptId] })
      }
    },
  })
}
