/**
 * 개념 성숙도 자동 승급 로직
 *
 * 승급 조건:
 * - seedling → growing: 복습 3회 이상 + 평균 품질 3.0 이상
 * - growing → evergreen: 복습 7회 이상 + 평균 품질 4.0 이상 + 최근 3회 연속 품질 4 이상
 */

import type { ConceptStatus } from "@/types"

interface ReviewRecord {
  quality: number
  reviewedAt: Date
}

interface MaturityCheckResult {
  shouldUpgrade: boolean
  newStatus: ConceptStatus
  reason: string
}

// 성숙도 체크 결과
export function checkMaturityUpgrade(
  currentStatus: ConceptStatus,
  reviews: ReviewRecord[]
): MaturityCheckResult {
  const reviewCount = reviews.length
  const avgQuality =
    reviewCount > 0
      ? reviews.reduce((sum, r) => sum + r.quality, 0) / reviewCount
      : 0

  // 최근 3회 복습 품질
  const recent3 = reviews.slice(0, 3)
  const allRecent3Above4 =
    recent3.length >= 3 && recent3.every((r) => r.quality >= 4)

  // seedling → growing
  if (currentStatus === "seedling") {
    if (reviewCount >= 3 && avgQuality >= 3.0) {
      return {
        shouldUpgrade: true,
        newStatus: "growing",
        reason: `복습 ${reviewCount}회, 평균 품질 ${avgQuality.toFixed(1)}`,
      }
    }
  }

  // growing → evergreen
  if (currentStatus === "growing") {
    if (reviewCount >= 7 && avgQuality >= 4.0 && allRecent3Above4) {
      return {
        shouldUpgrade: true,
        newStatus: "evergreen",
        reason: `복습 ${reviewCount}회, 평균 품질 ${avgQuality.toFixed(1)}, 최근 3회 연속 4 이상`,
      }
    }
  }

  return {
    shouldUpgrade: false,
    newStatus: currentStatus,
    reason: "",
  }
}

// 성숙도 진행도 계산 (0-100%)
export function calculateMaturityProgress(
  currentStatus: ConceptStatus,
  reviews: ReviewRecord[]
): { progress: number; nextMilestone: string } {
  const reviewCount = reviews.length
  const avgQuality =
    reviewCount > 0
      ? reviews.reduce((sum, r) => sum + r.quality, 0) / reviewCount
      : 0
  const recent3 = reviews.slice(0, 3)

  if (currentStatus === "seedling") {
    // seedling → growing: 복습 3회 + 평균 3.0
    const reviewProgress = Math.min(reviewCount / 3, 1) * 50
    const qualityProgress = Math.min(avgQuality / 3.0, 1) * 50
    return {
      progress: Math.round(reviewProgress + qualityProgress),
      nextMilestone: `성장 중까지: 복습 ${3 - reviewCount}회 더, 평균 품질 ${Math.max(0, 3.0 - avgQuality).toFixed(1)} 더 필요`,
    }
  }

  if (currentStatus === "growing") {
    // growing → evergreen: 복습 7회 + 평균 4.0 + 최근 3회 연속 4+
    const reviewProgress = Math.min(reviewCount / 7, 1) * 40
    const qualityProgress = Math.min(avgQuality / 4.0, 1) * 30
    const recentCount = recent3.filter((r) => r.quality >= 4).length
    const recentProgress = (recentCount / 3) * 30
    return {
      progress: Math.round(reviewProgress + qualityProgress + recentProgress),
      nextMilestone: `상록수까지: 복습 ${Math.max(0, 7 - reviewCount)}회 더, 평균 품질 ${Math.max(0, 4.0 - avgQuality).toFixed(1)} 더 필요`,
    }
  }

  // evergreen
  return {
    progress: 100,
    nextMilestone: "최고 레벨에 도달했습니다!",
  }
}
