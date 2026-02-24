import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CreateDailyLogInput } from "@/types";

// GET /api/daily-logs?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: "startDate와 endDate가 필요합니다" },
        { status: 400 }
      );
    }

    const logs = await prisma.dailyLog.findMany({
      where: {
        logDate: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
      },
      orderBy: {
        logDate: "asc",
      },
    });

    return NextResponse.json(logs);
  } catch (error) {
    console.error("[GET /api/daily-logs] Error:", error);
    return NextResponse.json(
      { error: "일간 로그 조회 실패" },
      { status: 500 }
    );
  }
}

// POST /api/daily-logs (upsert)
export async function POST(request: NextRequest) {
  try {
    const body: CreateDailyLogInput = await request.json();
    const { logDate, ...data } = body;

    if (!logDate) {
      return NextResponse.json(
        { error: "logDate가 필요합니다" },
        { status: 400 }
      );
    }

    const log = await prisma.dailyLog.upsert({
      where: {
        logDate: new Date(logDate),
      },
      create: {
        logDate: new Date(logDate),
        conceptsCreated: data.conceptsCreated ?? 0,
        conceptsReviewed: data.conceptsReviewed ?? 0,
        relationsCreated: data.relationsCreated ?? 0,
        notes: data.notes ?? null,
      },
      update: {
        conceptsCreated: data.conceptsCreated,
        conceptsReviewed: data.conceptsReviewed,
        relationsCreated: data.relationsCreated,
        notes: data.notes,
      },
    });

    return NextResponse.json(log);
  } catch (error) {
    console.error("[POST /api/daily-logs] Error:", error);
    return NextResponse.json(
      { error: "일간 로그 생성/업데이트 실패" },
      { status: 500 }
    );
  }
}
