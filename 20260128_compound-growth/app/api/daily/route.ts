import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { CreateDailyNoteInput } from "@/types";

// GET /api/daily - 일간 노트 목록 조회
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const year = searchParams.get("year");
    const month = searchParams.get("month");

    let where = {};
    if (year && month) {
      const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      const endDate = new Date(parseInt(year), parseInt(month), 0);
      where = {
        date: {
          gte: startDate,
          lte: endDate,
        },
      };
    }

    const dailyNotes = await prisma.dailyNote.findMany({
      where,
      orderBy: { date: "desc" },
    });

    return NextResponse.json(dailyNotes);
  } catch (error) {
    console.error("Failed to fetch daily notes:", error);
    return NextResponse.json(
      { error: "일간 노트 목록을 불러오는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// POST /api/daily - 일간 노트 생성
export async function POST(request: NextRequest) {
  try {
    const body: CreateDailyNoteInput = await request.json();

    if (!body.date) {
      return NextResponse.json(
        { error: "날짜는 필수입니다." },
        { status: 400 }
      );
    }

    const date = new Date(body.date);

    // 이미 해당 날짜의 노트가 있는지 확인
    const existing = await prisma.dailyNote.findUnique({
      where: { date },
    });

    if (existing) {
      return NextResponse.json(
        { error: "해당 날짜의 노트가 이미 존재합니다." },
        { status: 409 }
      );
    }

    const dailyNote = await prisma.dailyNote.create({
      data: {
        date,
        curiosity: body.curiosity?.trim() || null,
        execution: body.execution?.trim() || null,
        feedback: body.feedback?.trim() || null,
        insightL5: body.insightL5?.trim() || null,
        flywheelProgress: body.flywheelProgress ?? undefined,
      },
    });

    return NextResponse.json(dailyNote, { status: 201 });
  } catch (error) {
    console.error("Failed to create daily note:", error);
    return NextResponse.json(
      { error: "일간 노트를 생성하는데 실패했습니다." },
      { status: 500 }
    );
  }
}
