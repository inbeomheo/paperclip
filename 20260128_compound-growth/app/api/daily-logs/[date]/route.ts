import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { UpdateDailyLogInput } from "@/types";

// GET /api/daily-logs/[date]
export async function GET(
  _request: NextRequest,
  { params }: { params: { date: string } }
) {
  try {
    const { date } = params;

    const log = await prisma.dailyLog.findUnique({
      where: {
        logDate: new Date(date),
      },
    });

    if (!log) {
      return NextResponse.json(
        { error: "일간 로그를 찾을 수 없습니다" },
        { status: 404 }
      );
    }

    return NextResponse.json(log);
  } catch (error) {
    console.error(`[GET /api/daily-logs/${params.date}] Error:`, error);
    return NextResponse.json(
      { error: "일간 로그 조회 실패" },
      { status: 500 }
    );
  }
}

// PUT /api/daily-logs/[date]
export async function PUT(
  request: NextRequest,
  { params }: { params: { date: string } }
) {
  try {
    const { date } = params;
    const body: UpdateDailyLogInput = await request.json();

    const log = await prisma.dailyLog.update({
      where: {
        logDate: new Date(date),
      },
      data: {
        conceptsCreated: body.conceptsCreated,
        conceptsReviewed: body.conceptsReviewed,
        relationsCreated: body.relationsCreated,
        notes: body.notes,
      },
    });

    return NextResponse.json(log);
  } catch (error) {
    console.error(`[PUT /api/daily-logs/${params.date}] Error:`, error);
    return NextResponse.json(
      { error: "일간 로그 업데이트 실패" },
      { status: 500 }
    );
  }
}

// DELETE /api/daily-logs/[date]
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { date: string } }
) {
  try {
    const { date } = params;

    await prisma.dailyLog.delete({
      where: {
        logDate: new Date(date),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(`[DELETE /api/daily-logs/${params.date}] Error:`, error);
    return NextResponse.json(
      { error: "일간 로그 삭제 실패" },
      { status: 500 }
    );
  }
}
