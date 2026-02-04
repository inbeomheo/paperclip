import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { BADGES, BADGE_CATEGORY_LABELS } from "@/lib/badges";

// GET /api/badges/all - 전체 배지 목록 (획득/미획득 포함)
export async function GET() {
  try {
    const earnedBadges = await prisma.badge.findMany({
      select: { type: true, earnedAt: true },
    });

    const earnedMap = new Map(
      earnedBadges.map((b) => [b.type, b.earnedAt])
    );

    // 모든 배지 + 획득 여부
    const allBadges = BADGES.map((badge) => ({
      ...badge,
      earned: earnedMap.has(badge.id),
      earnedAt: earnedMap.get(badge.id) || null,
    }));

    // 카테고리별 그룹화
    const byCategory = Object.entries(BADGE_CATEGORY_LABELS).map(([key, label]) => ({
      category: key,
      label,
      badges: allBadges.filter((b) => b.category === key),
      earnedCount: allBadges.filter((b) => b.category === key && b.earned).length,
      totalCount: allBadges.filter((b) => b.category === key).length,
    }));

    return NextResponse.json({
      badges: allBadges,
      byCategory,
      summary: {
        earned: earnedBadges.length,
        total: BADGES.length,
        percentage: Math.round((earnedBadges.length / BADGES.length) * 100),
      },
    });
  } catch (error) {
    console.error("Failed to fetch all badges:", error);
    return NextResponse.json(
      { error: "배지 목록 조회에 실패했습니다." },
      { status: 500 }
    );
  }
}
