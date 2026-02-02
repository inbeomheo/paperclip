import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

// GET /api/stats/review - 복습 통계 조회
export async function GET() {
  try {
    // 전체 복습 기록
    const allReviews = await prisma.reviewHistory.findMany({
      orderBy: { reviewedAt: "desc" },
    })

    // 1. 품질 분포
    const qualityDistribution = [0, 0, 0, 0, 0, 0] // 0-5
    allReviews.forEach((review) => {
      if (review.quality >= 0 && review.quality <= 5) {
        qualityDistribution[review.quality]++
      }
    })

    // 2. 성공률 (quality >= 3이면 성공)
    const successCount = allReviews.filter((r) => r.quality >= 3).length
    const successRate = allReviews.length > 0
      ? Math.round((successCount / allReviews.length) * 100)
      : 0

    // 3. 최근 30일 일별 복습 횟수
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    thirtyDaysAgo.setHours(0, 0, 0, 0)

    const dailyReviews: Record<string, { count: number; successCount: number }> = {}

    // 30일간의 날짜 초기화
    for (let i = 0; i < 30; i++) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateKey = date.toISOString().split("T")[0]
      dailyReviews[dateKey] = { count: 0, successCount: 0 }
    }

    // 복습 기록 집계
    allReviews
      .filter((r) => new Date(r.reviewedAt) >= thirtyDaysAgo)
      .forEach((review) => {
        const dateKey = new Date(review.reviewedAt).toISOString().split("T")[0]
        if (dailyReviews[dateKey]) {
          dailyReviews[dateKey].count++
          if (review.quality >= 3) {
            dailyReviews[dateKey].successCount++
          }
        }
      })

    // 4. 최근 90일 학습 활동 (히트맵용)
    const ninetyDaysAgo = new Date()
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90)

    // 일별 활동 집계 (복습 + 개념 생성 + 일간 노트)
    const [reviewsIn90Days, conceptsIn90Days, dailyNotesIn90Days] = await Promise.all([
      prisma.reviewHistory.findMany({
        where: { reviewedAt: { gte: ninetyDaysAgo } },
        select: { reviewedAt: true },
      }),
      prisma.concept.findMany({
        where: { createdAt: { gte: ninetyDaysAgo } },
        select: { createdAt: true },
      }),
      prisma.dailyNote.findMany({
        where: { date: { gte: ninetyDaysAgo } },
        select: { date: true },
      }),
    ])

    const activityMap: Record<string, number> = {}

    // 90일간의 날짜 초기화
    for (let i = 0; i < 90; i++) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateKey = date.toISOString().split("T")[0]
      activityMap[dateKey] = 0
    }

    // 활동 집계
    reviewsIn90Days.forEach((r) => {
      const key = new Date(r.reviewedAt).toISOString().split("T")[0]
      if (activityMap[key] !== undefined) activityMap[key]++
    })
    conceptsIn90Days.forEach((c) => {
      const key = new Date(c.createdAt).toISOString().split("T")[0]
      if (activityMap[key] !== undefined) activityMap[key]++
    })
    dailyNotesIn90Days.forEach((d) => {
      const key = new Date(d.date).toISOString().split("T")[0]
      if (activityMap[key] !== undefined) activityMap[key]++
    })

    // 5. 주간/월간 통계
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const weeklyReviews = allReviews.filter(
      (r) => new Date(r.reviewedAt) >= sevenDaysAgo
    )
    const weeklySuccessCount = weeklyReviews.filter((r) => r.quality >= 3).length
    const weeklySuccessRate = weeklyReviews.length > 0
      ? Math.round((weeklySuccessCount / weeklyReviews.length) * 100)
      : 0

    // 6. 평균 난이도 계수
    const avgEaseFactor = allReviews.length > 0
      ? allReviews.reduce((sum, r) => sum + r.easeFactor, 0) / allReviews.length
      : 2.5

    // 7. 복습 중인 개념 수 (최소 1번 이상 복습한 개념)
    const uniqueConceptIds = new Set(allReviews.map((r) => r.conceptId))
    const activeConceptsCount = uniqueConceptIds.size

    return NextResponse.json({
      // 전체 통계
      totalReviews: allReviews.length,
      successRate,
      avgEaseFactor: Math.round(avgEaseFactor * 100) / 100,
      activeConceptsCount,

      // 품질 분포
      qualityDistribution: {
        labels: ["완전히 모름", "거의 모름", "힌트로 기억", "어렵게 기억", "쉽게 기억", "완벽"],
        data: qualityDistribution,
      },

      // 주간 통계
      weekly: {
        reviewCount: weeklyReviews.length,
        successRate: weeklySuccessRate,
      },

      // 일별 복습 (30일)
      dailyReviews: Object.entries(dailyReviews)
        .map(([date, data]) => ({ date, ...data }))
        .sort((a, b) => a.date.localeCompare(b.date)),

      // 활동 히트맵 (90일)
      activityHeatmap: Object.entries(activityMap)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date)),
    })
  } catch (error) {
    console.error("Failed to fetch review stats:", error)
    return NextResponse.json(
      { error: "복습 통계를 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}
