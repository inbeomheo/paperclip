import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { UpdateDailyNoteInput } from "@/types";

interface RouteParams {
  params: Promise<{ date: string }>;
}

// GET /api/daily/[date] - 특정 날짜 일간 노트 조회
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { date: dateStr } = await params;
    const date = new Date(dateStr);

    const dailyNote = await prisma.dailyNote.findUnique({
      where: { date },
    });

    if (!dailyNote) {
      return NextResponse.json(
        { error: "일간 노트를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json(dailyNote);
  } catch (error) {
    console.error("Failed to fetch daily note:", error);
    return NextResponse.json(
      { error: "일간 노트를 불러오는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// PUT /api/daily/[date] - 특정 날짜 일간 노트 수정 (없으면 생성)
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { date: dateStr } = await params;
    const date = new Date(dateStr);
    const body: UpdateDailyNoteInput = await request.json();

    const dailyNote = await prisma.dailyNote.upsert({
      where: { date },
      update: {
        ...(body.curiosity !== undefined && {
          curiosity: body.curiosity?.trim() || null,
        }),
        ...(body.execution !== undefined && {
          execution: body.execution?.trim() || null,
        }),
        ...(body.feedback !== undefined && {
          feedback: body.feedback?.trim() || null,
        }),
        ...(body.insightL5 !== undefined && {
          insightL5: body.insightL5?.trim() || null,
        }),
        ...(body.flywheelProgress !== undefined && {
          flywheelProgress: body.flywheelProgress,
        }),
      },
      create: {
        date,
        curiosity: body.curiosity?.trim() || null,
        execution: body.execution?.trim() || null,
        feedback: body.feedback?.trim() || null,
        insightL5: body.insightL5?.trim() || null,
        flywheelProgress: body.flywheelProgress ?? undefined,
      },
    });

    return NextResponse.json(dailyNote);
  } catch (error) {
    console.error("Failed to update daily note:", error);
    return NextResponse.json(
      { error: "일간 노트를 수정하는데 실패했습니다." },
      { status: 500 }
    );
  }
}
