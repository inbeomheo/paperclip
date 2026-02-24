import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// GET /api/retrospectives - 회고 목록 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type"); // "weekly" or "monthly"
    const limit = parseInt(searchParams.get("limit") || "10");

    const where = type ? { type } : {};

    const retrospectives = await prisma.retrospective.findMany({
      where,
      orderBy: { periodStart: "desc" },
      take: limit,
    });

    return NextResponse.json(retrospectives);
  } catch (error) {
    console.error("Failed to fetch retrospectives:", error);
    return NextResponse.json(
      { error: "회고를 가져오는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// POST /api/retrospectives - 새 회고 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      type,
      periodStart,
      periodEnd,
      wins,
      challenges,
      learnings,
      improvements,
      nextGoals,
      gratitude,
      mood,
      energy,
    } = body;

    if (!type || !periodStart || !periodEnd) {
      return NextResponse.json(
        { error: "type, periodStart, periodEnd가 필요합니다." },
        { status: 400 }
      );
    }

    const startDate = new Date(periodStart);
    const endDate = new Date(periodEnd);

    // 해당 기간의 통계 계산
    const [conceptCount, noteCount, flashcardStats, dailyNotes] = await Promise.all([
      prisma.concept.count({
        where: {
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
        },
      }),
      prisma.dailyNote.count({
        where: {
          date: {
            gte: startDate,
            lte: endDate,
          },
        },
      }),
      prisma.flashcard.count({
        where: {
          lastReview: {
            gte: startDate,
            lte: endDate,
          },
        },
      }),
      prisma.dailyNote.findMany({
        where: {
          date: {
            gte: startDate,
            lte: endDate,
          },
          NOT: { flywheelProgress: { equals: Prisma.JsonNull } },
        },
        select: { flywheelProgress: true },
      }),
    ]);

    // 평균 플라이휠 진행률 계산
    let avgFlywheelProgress = 0;
    if (dailyNotes.length > 0) {
      const totalProgress = dailyNotes.reduce((sum, note) => {
        const progress = note.flywheelProgress as Record<string, boolean> | null;
        if (!progress) return sum;
        const completed = Object.values(progress).filter(Boolean).length;
        return sum + (completed / 6) * 100;
      }, 0);
      avgFlywheelProgress = Math.round(totalProgress / dailyNotes.length);
    }

    const stats = {
      conceptCount,
      noteCount,
      flashcardReviews: flashcardStats,
      avgFlywheelProgress,
    };

    const retrospective = await prisma.retrospective.create({
      data: {
        type,
        periodStart: startDate,
        periodEnd: endDate,
        wins,
        challenges,
        learnings,
        improvements,
        nextGoals,
        gratitude,
        mood,
        energy,
        stats,
      },
    });

    return NextResponse.json(retrospective, { status: 201 });
  } catch (error) {
    console.error("Failed to create retrospective:", error);

    // 중복 체크
    if ((error as { code?: string }).code === "P2002") {
      return NextResponse.json(
        { error: "해당 기간의 회고가 이미 존재합니다." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "회고를 생성하는데 실패했습니다." },
      { status: 500 }
    );
  }
}
