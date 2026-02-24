import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateStreak } from "@/lib/badges";

// GET /api/streaks - 스트릭 조회
export async function GET() {
  try {
    // UserStats 싱글톤 조회 또는 생성
    let stats = await prisma.userStats.findUnique({
      where: { id: "singleton" },
    });

    if (!stats) {
      stats = await prisma.userStats.create({
        data: { id: "singleton" },
      });
    }

    return NextResponse.json(stats);
  } catch (error) {
    console.error("Failed to fetch streaks:", error);
    return NextResponse.json(
      { error: "스트릭 조회에 실패했습니다." },
      { status: 500 }
    );
  }
}

// POST /api/streaks - 오늘 활동 기록 (스트릭 업데이트)
export async function POST() {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 현재 stats 조회
    let stats = await prisma.userStats.findUnique({
      where: { id: "singleton" },
    });

    if (!stats) {
      stats = await prisma.userStats.create({
        data: { id: "singleton" },
      });
    }

    // 스트릭 계산
    const { shouldIncrement, shouldReset } = calculateStreak(
      stats.lastActiveDate,
      today
    );

    if (!shouldIncrement) {
      // 오늘 이미 기록됨
      return NextResponse.json(stats);
    }

    // 스트릭 업데이트
    const newStreak = shouldReset ? 1 : stats.currentStreak + 1;
    const newLongest = Math.max(stats.longestStreak, newStreak);

    const updatedStats = await prisma.userStats.update({
      where: { id: "singleton" },
      data: {
        currentStreak: newStreak,
        longestStreak: newLongest,
        lastActiveDate: today,
        totalActiveDays: stats.totalActiveDays + 1,
      },
    });

    return NextResponse.json({
      ...updatedStats,
      streakIncreased: true,
      wasReset: shouldReset,
    });
  } catch (error) {
    console.error("Failed to update streak:", error);
    return NextResponse.json(
      { error: "스트릭 업데이트에 실패했습니다." },
      { status: 500 }
    );
  }
}
