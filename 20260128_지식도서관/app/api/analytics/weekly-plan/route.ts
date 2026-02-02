import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import {
  getWeekStart,
  generateWeeklyPlanConcepts,
  calculateWeakness,
} from "@/lib/weakness-calculator"
import type { ConceptWeakness } from "@/types"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const weekStart = getWeekStart()

    // 기존 플랜 조회
    let plan = await prisma.weeklyPlan.findUnique({
      where: { weekStart },
    })

    // 없으면 새로 생성
    if (!plan) {
      const concepts = await prisma.concept.findMany({
        include: { reviewHistory: { orderBy: { reviewedAt: "desc" } } },
      })

      const conceptsWithWeakness: ConceptWeakness[] = concepts.map((c) => {
        const reviews = c.reviewHistory.map((r) => ({
          rating: r.rating,
          quality: r.quality,
          interval: r.interval,
          reviewedAt: r.reviewedAt,
        }))
        const lapses = c.reviewHistory[0]?.lapses || 0
        return {
          conceptId: c.id,
          concept: {
            id: c.id,
            title: c.title,
            domain: c.domain,
            status: c.status,
          },
          weakness: calculateWeakness(reviews, lapses),
          lastReviewAt: c.reviewHistory[0]?.reviewedAt || null,
          totalReviews: reviews.length,
        }
      })

      const conceptIds = generateWeeklyPlanConcepts(conceptsWithWeakness)

      plan = await prisma.weeklyPlan.create({
        data: {
          weekStart,
          conceptIds: JSON.stringify(conceptIds),
          completedIds: "[]",
        },
      })
    }

    // 개념 상세 조회
    const conceptIds = JSON.parse(plan.conceptIds) as string[]
    const completedIds = JSON.parse(plan.completedIds) as string[]

    const planConcepts = await prisma.concept.findMany({
      where: { id: { in: conceptIds } },
      select: { id: true, title: true, domain: true, status: true },
    })

    // conceptIds 순서 유지
    const orderedConcepts = conceptIds
      .map((id) => planConcepts.find((c) => c.id === id))
      .filter(Boolean)

    return NextResponse.json({
      id: plan.id,
      weekStart: plan.weekStart,
      concepts: orderedConcepts,
      completedIds,
      progress: {
        total: conceptIds.length,
        completed: completedIds.length,
        rate: conceptIds.length > 0 ? completedIds.length / conceptIds.length : 0,
      },
    })
  } catch (error) {
    console.error("Weekly plan failed:", error)
    return NextResponse.json(
      { error: "주간 플랜 조회에 실패했습니다." },
      { status: 500 }
    )
  }
}
