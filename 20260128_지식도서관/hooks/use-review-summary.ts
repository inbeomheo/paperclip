"use client"

import { useQuery } from "@tanstack/react-query"
import type { Concept } from "@/types"

interface ReviewHistoryItem {
  id: string
  conceptId: string
  reviewedAt: string
  quality: number
  easeFactor: number
  interval: number
  repetition: number
  nextReviewAt: string
  concept: Concept
}

interface DailyNote {
  id: string
  date: string
  curiosity: string | null
  execution: string | null
  feedback: string | null
  insightL5: string | null
  flywheelProgress: string | null
}

interface ConceptWithTags extends Concept {
  tags?: { tag: { id: string; name: string; color: string } }[]
}

export interface ReviewSummary {
  period: "week" | "month"
  startDate: string
  endDate: string
  summary: {
    newConceptsCount: number
    updatedConceptsCount: number
    reviewsCount: number
    uniqueReviewedConcepts: number
    avgReviewQuality: number
    newRelationsCount: number
    dailyNotesCount: number
  }
  newConcepts: ConceptWithTags[]
  updatedConcepts: ConceptWithTags[]
  reviews: ReviewHistoryItem[]
  dailyNotes: DailyNote[]
  statusCounts: Record<string, number>
  domainCounts: Record<string, number>
}

export function useReviewSummary(
  period: "week" | "month" = "week",
  offset: number = 0
) {
  return useQuery<ReviewSummary>({
    queryKey: ["review-summary", period, offset],
    queryFn: async () => {
      const res = await fetch(
        `/api/review/summary?period=${period}&offset=${offset}`
      )
      if (!res.ok) throw new Error("Failed to fetch review summary")
      return res.json()
    },
  })
}
