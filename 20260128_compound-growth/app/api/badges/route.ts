import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { BADGES, getBadgeById } from "@/lib/badges";

// GET /api/badges - 획득한 배지 목록 조회
export async function GET() {
  try {
    const badges = await prisma.badge.findMany({
      orderBy: { earnedAt: "desc" },
    });

    // 배지 정의와 함께 반환
    const badgesWithInfo = badges.map((badge) => {
      const definition = getBadgeById(badge.type);
      return {
        ...badge,
        name: definition?.name || badge.type,
        description: definition?.description || "",
        emoji: definition?.emoji || "🏅",
        category: definition?.category || "unknown",
      };
    });

    return NextResponse.json({
      earned: badgesWithInfo,
      total: BADGES.length,
      earnedCount: badges.length,
    });
  } catch (error) {
    console.error("Failed to fetch badges:", error);
    return NextResponse.json(
      { error: "배지 조회에 실패했습니다." },
      { status: 500 }
    );
  }
}
