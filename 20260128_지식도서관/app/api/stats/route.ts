import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

// GET /api/stats - 통계 조회
export async function GET() {
  try {
    // 병렬 쿼리
    const [totalConcepts, totalRelations, totalDailyNotes, conceptsByStatus, recentDailyNotes] =
      await Promise.all([
        prisma.concept.count(),
        prisma.relation.count(),
        prisma.dailyNote.count(),
        prisma.concept.groupBy({
          by: ["status"],
          _count: true,
        }),
        prisma.dailyNote.findMany({
          orderBy: { date: "desc" },
          take: 30,
          select: { date: true },
        }),
      ])

    // 연속 기록 (스트릭) 계산
    let streak = 0
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    for (let i = 0; i < recentDailyNotes.length; i++) {
      const noteDate = new Date(recentDailyNotes[i].date)
      noteDate.setHours(0, 0, 0, 0)

      const expectedDate = new Date(today)
      expectedDate.setDate(today.getDate() - i)

      if (noteDate.getTime() === expectedDate.getTime()) {
        streak++
      } else {
        break
      }
    }

    // 상태별 집계
    const statusCounts = {
      seedling: 0,
      growing: 0,
      evergreen: 0,
    }
    conceptsByStatus.forEach((item) => {
      if (item.status in statusCounts) {
        statusCounts[item.status as keyof typeof statusCounts] = item._count
      }
    })

    return NextResponse.json({
      totalConcepts,
      totalRelations,
      totalDailyNotes,
      streak,
      conceptsByStatus: statusCounts,
    })
  } catch (error) {
    console.error("Failed to fetch stats:", error)
    return NextResponse.json(
      { error: "통계를 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}
