import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkNewBadges, type BadgeCheckStats } from "@/lib/badges";

// POST /api/badges/check - 새 배지 체크 및 부여
export async function POST() {
  try {
    // 현재 통계 수집
    const [
      userStats,
      totalConcepts,
      evergreenConcepts,
      totalRelations,
      flashcardStats,
      earnedBadges,
    ] = await Promise.all([
      prisma.userStats.findUnique({ where: { id: "singleton" } }),
      prisma.concept.count(),
      prisma.concept.count({ where: { status: "evergreen" } }),
      prisma.relation.count(),
      prisma.flashcard.aggregate({
        _sum: { repetitions: true },
      }),
      prisma.badge.findMany({ select: { type: true } }),
    ]);

    const stats: BadgeCheckStats = {
      currentStreak: userStats?.currentStreak || 0,
      longestStreak: userStats?.longestStreak || 0,
      totalConcepts,
      evergreenConcepts,
      totalRelations,
      flashcardReviews: flashcardStats._sum.repetitions || 0,
    };

    const earnedBadgeIds = earnedBadges.map((b) => b.type);

    // 새로 획득 가능한 배지 체크
    const newBadges = checkNewBadges(stats, earnedBadgeIds);

    if (newBadges.length === 0) {
      return NextResponse.json({
        newBadges: [],
        message: "새로 획득한 배지가 없습니다.",
      });
    }

    // 새 배지 저장
    const createdBadges = await Promise.all(
      newBadges.map((badge) =>
        prisma.badge.create({
          data: { type: badge.id },
        })
      )
    );

    return NextResponse.json({
      newBadges: newBadges.map((badge, index) => ({
        ...badge,
        earnedAt: createdBadges[index].earnedAt,
      })),
      message: `${newBadges.length}개의 새 배지를 획득했습니다!`,
    });
  } catch (error) {
    console.error("Failed to check badges:", error);
    return NextResponse.json(
      { error: "배지 체크에 실패했습니다." },
      { status: 500 }
    );
  }
}
