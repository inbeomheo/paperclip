import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkConceptMaturity } from "@/lib/maturity";
import type { Concept } from "@/types";

// GET /api/concepts/[id]/maturity - 성숙도 체크
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // 개념 조회
    const concept = await prisma.concept.findUnique({
      where: { id },
    });

    if (!concept) {
      return NextResponse.json(
        { error: "개념을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 관계 수 조회
    const relationCount = await prisma.relation.count({
      where: {
        OR: [{ fromId: id }, { toId: id }],
      },
    });

    // 플래시카드 데이터 조회
    const flashcards = await prisma.flashcard.findMany({
      where: { conceptId: id },
      select: {
        repetitions: true,
        easeFactor: true,
      },
    });

    const flashcardData = {
      totalReviews: flashcards.reduce((sum, fc) => sum + fc.repetitions, 0),
      masteredCount: flashcards.filter((fc) => fc.repetitions >= 5 && fc.easeFactor >= 2.5).length,
      totalCount: flashcards.length,
    };

    // 소크라테스 완료 여부 체크
    const socratesLog = await prisma.socratesLog.findFirst({
      where: { conceptId: id },
    });

    const socratesComplete =
      socratesLog !== null &&
      !!socratesLog.whatAnswer &&
      !!socratesLog.howAnswer &&
      !!socratesLog.whyAnswer &&
      !!socratesLog.whatIfAnswer &&
      !!socratesLog.soWhatAnswer;

    // 성숙도 체크
    const result = checkConceptMaturity(
      concept as unknown as Concept,
      relationCount,
      flashcardData,
      socratesComplete
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to check maturity:", error);
    return NextResponse.json(
      { error: "성숙도 체크에 실패했습니다." },
      { status: 500 }
    );
  }
}

// POST /api/concepts/[id]/maturity - 성숙도 승격
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { newStatus } = body as { newStatus: string };

    if (!["seedling", "growing", "evergreen"].includes(newStatus)) {
      return NextResponse.json(
        { error: "유효하지 않은 상태입니다." },
        { status: 400 }
      );
    }

    const concept = await prisma.concept.update({
      where: { id },
      data: { status: newStatus },
    });

    return NextResponse.json(concept);
  } catch (error) {
    console.error("Failed to update maturity:", error);
    return NextResponse.json(
      { error: "성숙도 업데이트에 실패했습니다." },
      { status: 500 }
    );
  }
}
