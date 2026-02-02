import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { needsReview } from "@/lib/sm2"

export const dynamic = "force-dynamic"

// GET /api/review - 오늘 복습해야 할 개념 조회
export async function GET() {
  try {
    const today = new Date()
    today.setHours(23, 59, 59, 999)

    // 1. 복습 기록이 있는 개념 중 오늘 복습 예정인 것
    const conceptsWithReview = await prisma.concept.findMany({
      include: {
        reviewHistory: {
          orderBy: { reviewedAt: "desc" },
          take: 1,
        },
      },
    })

    // 복습 예정인 개념 필터링
    const dueForReview = conceptsWithReview
      .filter((concept) => {
        const lastReview = concept.reviewHistory[0]
        if (lastReview) {
          return needsReview(lastReview.nextReviewAt)
        }
        return false
      })
      .map((concept) => {
        const lastReview = concept.reviewHistory[0]
        const daysOverdue = Math.max(
          0,
          Math.floor(
            (today.getTime() - new Date(lastReview.nextReviewAt).getTime()) /
              (1000 * 60 * 60 * 24)
          )
        )

        return {
          id: concept.id,
          title: concept.title,
          status: concept.status,
          domain: concept.domain,
          definitionL5: concept.definitionL5,
          lastReviewedAt: lastReview.reviewedAt,
          nextReviewAt: lastReview.nextReviewAt,
          interval: lastReview.interval,
          repetition: lastReview.repetition,
          easeFactor: lastReview.easeFactor,
          daysOverdue,
          priority: daysOverdue >= 7 ? "high" : daysOverdue >= 3 ? "medium" : "low",
        }
      })
      // 오래된 것부터 정렬
      .sort((a, b) => b.daysOverdue - a.daysOverdue)

    // 2. 아직 복습 기록이 없는 개념 (새로 추가된 것)
    const newConcepts = conceptsWithReview
      .filter((concept) => concept.reviewHistory.length === 0)
      .map((concept) => ({
        id: concept.id,
        title: concept.title,
        status: concept.status,
        domain: concept.domain,
        definitionL5: concept.definitionL5,
        lastReviewedAt: null,
        nextReviewAt: null,
        interval: 0,
        repetition: 0,
        easeFactor: 2.5,
        daysOverdue: 0,
        priority: "new" as const,
        isNew: true,
      }))

    // 3일 이상된 새 개념만 표시
    const threeDaysAgo = new Date()
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3)

    const newConceptsToReview = newConcepts.filter((concept) => {
      const original = conceptsWithReview.find((c) => c.id === concept.id)
      return original && new Date(original.createdAt) < threeDaysAgo
    })

    return NextResponse.json({
      due: dueForReview,
      new: newConceptsToReview,
      total: dueForReview.length + newConceptsToReview.length,
      stats: {
        dueCount: dueForReview.length,
        newCount: newConceptsToReview.length,
        highPriority: dueForReview.filter((c) => c.priority === "high").length,
        mediumPriority: dueForReview.filter((c) => c.priority === "medium").length,
      },
    })
  } catch (error) {
    console.error("Failed to fetch review concepts:", error)
    return NextResponse.json(
      { error: "복습 개념을 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}
