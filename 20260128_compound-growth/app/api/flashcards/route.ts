import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/flashcards - 플래시카드 목록 조회
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const due = searchParams.get("due"); // "true"면 복습 예정 카드만
    const conceptId = searchParams.get("conceptId");

    const where: {
      conceptId?: string;
      nextReview?: { lte: Date };
    } = {};

    if (conceptId) {
      where.conceptId = conceptId;
    }

    if (due === "true") {
      where.nextReview = { lte: new Date() };
    }

    const flashcards = await prisma.flashcard.findMany({
      where,
      include: {
        concept: {
          select: {
            id: true,
            title: true,
            status: true,
          },
        },
      },
      orderBy: { nextReview: "asc" },
    });

    return NextResponse.json(flashcards);
  } catch (error) {
    console.error("Failed to fetch flashcards:", error);
    return NextResponse.json(
      { error: "플래시카드를 가져오는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// POST /api/flashcards - 플래시카드 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { conceptId, front, back } = body;

    if (!front || !back) {
      return NextResponse.json(
        { error: "앞면과 뒷면 내용이 필요합니다." },
        { status: 400 }
      );
    }

    const flashcard = await prisma.flashcard.create({
      data: {
        conceptId: conceptId || null,
        front,
        back,
        nextReview: new Date(), // 즉시 복습 가능
      },
      include: {
        concept: {
          select: {
            id: true,
            title: true,
            status: true,
          },
        },
      },
    });

    return NextResponse.json(flashcard, { status: 201 });
  } catch (error) {
    console.error("Failed to create flashcard:", error);
    return NextResponse.json(
      { error: "플래시카드 생성에 실패했습니다." },
      { status: 500 }
    );
  }
}
