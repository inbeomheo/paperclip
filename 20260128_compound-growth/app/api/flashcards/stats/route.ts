import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { startOfDay, endOfDay, subDays, addDays, format } from "date-fns";

// GET /api/flashcards/stats - 플래시카드 학습 통계
export async function GET() {
  try {
    const now = new Date();

    // 전체 플래시카드 통계
    const [total, dueToday, newCards, masteredCards] = await Promise.all([
      prisma.flashcard.count(),
      prisma.flashcard.count({
        where: {
          nextReview: { lte: endOfDay(now) },
        },
      }),
      prisma.flashcard.count({
        where: { repetitions: 0 },
      }),
      prisma.flashcard.count({
        where: {
          interval: { gte: 21 }, // 3주 이상 간격이면 마스터
        },
      }),
    ]);

    // 학습 중인 카드 (1회 이상 복습했지만 마스터 아님)
    const learningCards = total - newCards - masteredCards;

    // 향후 7일간 복습 예정
    const upcomingReviews: { date: string; count: number }[] = [];
    for (let i = 0; i < 7; i++) {
      const dayStart = startOfDay(addDays(now, i));
      const dayEnd = endOfDay(addDays(now, i));
      const count = await prisma.flashcard.count({
        where: {
          nextReview: {
            gte: dayStart,
            lte: dayEnd,
          },
        },
      });
      upcomingReviews.push({
        date: format(dayStart, "yyyy-MM-dd"),
        count,
      });
    }

    // 지난 30일 복습 히스토리 (lastReview 기준)
    const reviewHistory: { date: string; count: number }[] = [];
    for (let i = 29; i >= 0; i--) {
      const dayStart = startOfDay(subDays(now, i));
      const dayEnd = endOfDay(subDays(now, i));
      const count = await prisma.flashcard.count({
        where: {
          lastReview: {
            gte: dayStart,
            lte: dayEnd,
          },
        },
      });
      reviewHistory.push({
        date: format(dayStart, "yyyy-MM-dd"),
        count,
      });
    }

    // 평균 난이도 계수
    const avgEaseResult = await prisma.flashcard.aggregate({
      _avg: { easeFactor: true },
    });

    // 간격별 분포
    const intervalDistribution = {
      day0: await prisma.flashcard.count({ where: { interval: 0 } }),
      day1: await prisma.flashcard.count({ where: { interval: 1 } }),
      day2to6: await prisma.flashcard.count({
        where: { interval: { gte: 2, lte: 6 } },
      }),
      day7to13: await prisma.flashcard.count({
        where: { interval: { gte: 7, lte: 13 } },
      }),
      day14to30: await prisma.flashcard.count({
        where: { interval: { gte: 14, lte: 30 } },
      }),
      day31plus: await prisma.flashcard.count({
        where: { interval: { gte: 31 } },
      }),
    };

    // 정답률 추정 (repetitions > 0인 카드들의 평균 easeFactor 기준)
    const retentionRate =
      avgEaseResult._avg.easeFactor
        ? Math.min(100, Math.round(((avgEaseResult._avg.easeFactor - 1.3) / 1.2) * 100))
        : 0;

    return NextResponse.json({
      summary: {
        total,
        dueToday,
        newCards,
        learningCards,
        masteredCards,
        avgEaseFactor: avgEaseResult._avg.easeFactor?.toFixed(2) || "2.50",
        retentionRate,
      },
      upcomingReviews,
      reviewHistory,
      intervalDistribution,
    });
  } catch (error) {
    console.error("Failed to fetch flashcard stats:", error);
    return NextResponse.json(
      { error: "통계를 불러오는데 실패했습니다." },
      { status: 500 }
    );
  }
}
