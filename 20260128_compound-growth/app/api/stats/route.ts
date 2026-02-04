import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateStreak } from "@/lib/utils";
import type { Stats, ConceptStatus } from "@/types";

// GET /api/stats - 통계 조회
export async function GET() {
  try {
    // 개념 통계
    const conceptsByStatus = await prisma.concept.groupBy({
      by: ["status"],
      _count: true,
    });

    const statusCounts: Record<ConceptStatus, number> = {
      seedling: 0,
      growing: 0,
      evergreen: 0,
    };

    conceptsByStatus.forEach((item: { status: string; _count: number }) => {
      if (item.status in statusCounts) {
        statusCounts[item.status as ConceptStatus] = item._count;
      }
    });

    const totalConcepts = Object.values(statusCounts).reduce((a, b) => a + b, 0);

    // 관계 수
    const totalRelations = await prisma.relation.count();

    // 일간 노트 통계
    const dailyNotes = await prisma.dailyNote.findMany({
      select: { date: true },
      orderBy: { date: "desc" },
    });

    const { current: currentStreak, longest: longestStreak } = calculateStreak(
      dailyNotes.map((n: { date: Date }) => n.date)
    );

    // 완료된 소크라테스 질문 수 (5개 질문 모두 답변된 경우)
    const completedSocrates = await prisma.socratesLog.count({
      where: {
        whatAnswer: { not: null },
        howAnswer: { not: null },
        whyAnswer: { not: null },
        whatIfAnswer: { not: null },
        soWhatAnswer: { not: null },
      },
    });

    const stats: Stats = {
      totalConcepts,
      conceptsByStatus: statusCounts,
      totalRelations,
      totalDailyNotes: dailyNotes.length,
      currentStreak,
      longestStreak,
      completedSocrates,
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error("Failed to fetch stats:", error);
    return NextResponse.json(
      { error: "통계를 불러오는데 실패했습니다." },
      { status: 500 }
    );
  }
}
