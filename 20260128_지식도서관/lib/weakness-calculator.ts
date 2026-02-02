import type { WeaknessResult, WeaknessGrade, ConceptWeakness } from "@/types"
import { WEAKNESS_WEIGHTS, WEAKNESS_THRESHOLDS } from "./constants"

interface ReviewForWeakness {
  rating?: number | null
  quality?: number | null
  interval: number
  reviewedAt: Date
}

// Task 1.3: Lapses Score
export function calculateLapsesScore(lapses: number): number {
  return Math.min(lapses * 20, 100)
}

// Task 1.4: Low Rating Score
export function calculateLowRatingScore(
  reviews: ReviewForWeakness[]
): { count: number; total: number; rate: number; score: number } {
  const total = reviews.length
  if (total === 0) return { count: 0, total: 0, rate: 0, score: 0 }

  const lowCount = reviews.filter(
    (r) =>
      (r.rating != null && r.rating <= 2) ||
      (r.quality != null && r.quality <= 2)
  ).length

  const rate = lowCount / total
  const score = rate * 100

  return { count: lowCount, total, rate, score }
}

// Task 1.5: Interval Shrink Score
export function calculateIntervalShrinkScore(
  reviews: ReviewForWeakness[]
): { count: number; total: number; rate: number; score: number } {
  if (reviews.length <= 1) return { count: 0, total: 0, rate: 0, score: 0 }

  const sorted = [...reviews].sort(
    (a, b) =>
      new Date(a.reviewedAt).getTime() - new Date(b.reviewedAt).getTime()
  )

  let shrinkCount = 0
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].interval < sorted[i - 1].interval) {
      shrinkCount++
    }
  }

  const total = sorted.length - 1
  const rate = total > 0 ? shrinkCount / total : 0
  const score = rate * 100

  return { count: shrinkCount, total, rate, score }
}

// Task 1.6: Grade Determination
export function determineWeaknessGrade(score: number): WeaknessGrade {
  if (score >= WEAKNESS_THRESHOLDS.danger) return "danger"
  if (score >= WEAKNESS_THRESHOLDS.warning) return "warning"
  return "good"
}

// Task 1.7: Main Calculation
export function calculateWeakness(
  reviews: ReviewForWeakness[],
  lapses: number = 0
): WeaknessResult {
  const lapsesScore = calculateLapsesScore(lapses)
  const lowRatings = calculateLowRatingScore(reviews)
  const intervalShrinks = calculateIntervalShrinkScore(reviews)

  const weightedScore =
    WEAKNESS_WEIGHTS.lapses * lapsesScore +
    WEAKNESS_WEIGHTS.lowRatings * lowRatings.score +
    WEAKNESS_WEIGHTS.intervalShrinks * intervalShrinks.score

  const score = Math.round(weightedScore * 10) / 10
  const grade = determineWeaknessGrade(score)

  return {
    score,
    grade,
    breakdown: {
      lapses: { value: lapses, score: lapsesScore },
      lowRatings,
      intervalShrinks,
    },
  }
}

// Task 1.8: Weekly Plan Generation
export function generateWeeklyPlanConcepts(
  conceptsWithWeakness: ConceptWeakness[],
  limit: number = 5
): string[] {
  return conceptsWithWeakness
    .filter((c) => c.weakness.grade !== "good")
    .sort((a, b) => b.weakness.score - a.weakness.score)
    .slice(0, limit)
    .map((c) => c.conceptId)
}

export function getWeekStart(date: Date = new Date()): Date {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  d.setDate(diff)
  d.setHours(0, 0, 0, 0)
  return d
}
