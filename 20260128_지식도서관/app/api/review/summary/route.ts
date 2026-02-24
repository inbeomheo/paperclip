import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, subWeeks, subMonths } from "date-fns"

export const dynamic = "force-dynamic"

// GET /api/review/summary?period=week|month
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const period = searchParams.get("period") || "week"
    const offset = parseInt(searchParams.get("offset") || "0")

    const now = new Date()
    let startDate: Date
    let endDate: Date

    if (period === "week") {
      const targetDate = subWeeks(now, offset)
      startDate = startOfWeek(targetDate, { weekStartsOn: 1 }) // 월요일 시작
      endDate = endOfWeek(targetDate, { weekStartsOn: 1 })
    } else {
      const targetDate = subMonths(now, offset)
      startDate = startOfMonth(targetDate)
      endDate = endOfMonth(targetDate)
    }

    // 해당 기간 동안 생성된 개념
    const newConcepts = await prisma.concept.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: { createdAt: "desc" },
      include: {
        tags: {
          include: { tag: true },
        },
      },
    })

    // 해당 기간 동안 수정된 개념 (생성 제외)
    const updatedConcepts = await prisma.concept.findMany({
      where: {
        updatedAt: {
          gte: startDate,
          lte: endDate,
        },
        createdAt: {
          lt: startDate,
        },
      },
      orderBy: { updatedAt: "desc" },
      include: {
        tags: {
          include: { tag: true },
        },
      },
    })

    // 해당 기간 동안의 복습 기록
    const reviews = await prisma.reviewHistory.findMany({
      where: {
        reviewedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        concept: true,
      },
      orderBy: { reviewedAt: "desc" },
    })

    // 해당 기간 동안 생성된 관계
    const newRelations = await prisma.relation.count({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    })

    // 해당 기간의 일간 노트
    const dailyNotes = await prisma.dailyNote.findMany({
      where: {
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: { date: "desc" },
    })

    // 상태별 집계
    const statusCounts = await prisma.concept.groupBy({
      by: ["status"],
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _count: true,
    })

    // 도메인별 집계
    const domainCounts = await prisma.concept.groupBy({
      by: ["domain"],
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        domain: { not: null },
      },
      _count: true,
    })

    // 복습 품질 평균
    const avgQuality =
      reviews.length > 0
        ? reviews.reduce((sum, r) => sum + r.quality, 0) / reviews.length
        : 0

    // 고유 복습 개념 수
    const uniqueReviewedConcepts = new Set(reviews.map((r) => r.conceptId)).size

    return NextResponse.json({
      period,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      summary: {
        newConceptsCount: newConcepts.length,
        updatedConceptsCount: updatedConcepts.length,
        reviewsCount: reviews.length,
        uniqueReviewedConcepts,
        avgReviewQuality: Math.round(avgQuality * 10) / 10,
        newRelationsCount: newRelations,
        dailyNotesCount: dailyNotes.length,
      },
      newConcepts: newConcepts.slice(0, 10), // 최근 10개만
      updatedConcepts: updatedConcepts.slice(0, 10),
      reviews: reviews.slice(0, 20), // 최근 20개만
      dailyNotes,
      statusCounts: statusCounts.reduce(
        (acc, item) => {
          acc[item.status] = item._count
          return acc
        },
        {} as Record<string, number>
      ),
      domainCounts: domainCounts.reduce(
        (acc, item) => {
          if (item.domain) {
            acc[item.domain] = item._count
          }
          return acc
        },
        {} as Record<string, number>
      ),
    })
  } catch (error) {
    console.error("Failed to fetch review summary:", error)
    return NextResponse.json(
      { error: "리뷰 요약을 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}
