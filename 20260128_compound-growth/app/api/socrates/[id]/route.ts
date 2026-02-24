import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { UpdateSocratesLogInput } from "@/types";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/socrates/[id] - 소크라테스 로그 상세 조회
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const socratesLog = await prisma.socratesLog.findUnique({
      where: { id },
      include: { concept: true },
    });

    if (!socratesLog) {
      return NextResponse.json(
        { error: "소크라테스 로그를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json(socratesLog);
  } catch (error) {
    console.error("Failed to fetch socrates log:", error);
    return NextResponse.json(
      { error: "소크라테스 로그를 불러오는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// POST /api/socrates/[id] - 소크라테스 로그 생성 (id는 conceptId로 사용)
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: conceptId } = await params;

    // 개념 존재 확인
    const concept = await prisma.concept.findUnique({
      where: { id: conceptId },
    });

    if (!concept) {
      return NextResponse.json(
        { error: "개념을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const socratesLog = await prisma.socratesLog.create({
      data: {
        conceptId,
      },
      include: { concept: true },
    });

    return NextResponse.json(socratesLog, { status: 201 });
  } catch (error) {
    console.error("Failed to create socrates log:", error);
    return NextResponse.json(
      { error: "소크라테스 로그를 생성하는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// PUT /api/socrates/[id] - 소크라테스 로그 수정
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body: UpdateSocratesLogInput = await request.json();

    const existing = await prisma.socratesLog.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "소크라테스 로그를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const socratesLog = await prisma.socratesLog.update({
      where: { id },
      data: {
        ...(body.whatAnswer !== undefined && {
          whatAnswer: body.whatAnswer?.trim() || null,
        }),
        ...(body.howAnswer !== undefined && {
          howAnswer: body.howAnswer?.trim() || null,
        }),
        ...(body.whyAnswer !== undefined && {
          whyAnswer: body.whyAnswer?.trim() || null,
        }),
        ...(body.whatIfAnswer !== undefined && {
          whatIfAnswer: body.whatIfAnswer?.trim() || null,
        }),
        ...(body.soWhatAnswer !== undefined && {
          soWhatAnswer: body.soWhatAnswer?.trim() || null,
        }),
      },
      include: { concept: true },
    });

    return NextResponse.json(socratesLog);
  } catch (error) {
    console.error("Failed to update socrates log:", error);
    return NextResponse.json(
      { error: "소크라테스 로그를 수정하는데 실패했습니다." },
      { status: 500 }
    );
  }
}
