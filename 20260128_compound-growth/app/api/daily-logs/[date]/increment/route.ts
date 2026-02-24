import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DailyLogField } from "@/types";

// POST /api/daily-logs/[date]/increment
export async function POST(
  request: NextRequest,
  { params }: { params: { date: string } }
) {
  try {
    const { date } = params;
    const body: { field: DailyLogField } = await request.json();
    const { field } = body;

    if (!field || !["conceptsCreated", "conceptsReviewed", "relationsCreated"].includes(field)) {
      return NextResponse.json(
        { error: "유효하지 않은 필드입니다" },
        { status: 400 }
      );
    }

    // 오늘 날짜의 로그가 없으면 생성
    const log = await prisma.dailyLog.upsert({
      where: {
        logDate: new Date(date),
      },
      create: {
        logDate: new Date(date),
        [field]: 1,
      },
      update: {
        [field]: {
          increment: 1,
        },
      },
    });

    return NextResponse.json(log);
  } catch (error) {
    console.error(`[POST /api/daily-logs/${params.date}/increment] Error:`, error);
    return NextResponse.json(
      { error: "필드 증가 실패" },
      { status: 500 }
    );
  }
}
