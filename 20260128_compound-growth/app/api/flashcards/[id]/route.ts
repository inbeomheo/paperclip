import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/flashcards/[id] - 플래시카드 상세 조회
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const flashcard = await prisma.flashcard.findUnique({
      where: { id },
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

    if (!flashcard) {
      return NextResponse.json(
        { error: "플래시카드를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json(flashcard);
  } catch (error) {
    console.error("Failed to fetch flashcard:", error);
    return NextResponse.json(
      { error: "플래시카드를 가져오는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// PUT /api/flashcards/[id] - 플래시카드 수정
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { front, back } = body;

    const flashcard = await prisma.flashcard.update({
      where: { id },
      data: {
        ...(front !== undefined && { front }),
        ...(back !== undefined && { back }),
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

    return NextResponse.json(flashcard);
  } catch (error) {
    console.error("Failed to update flashcard:", error);
    return NextResponse.json(
      { error: "플래시카드 수정에 실패했습니다." },
      { status: 500 }
    );
  }
}

// DELETE /api/flashcards/[id] - 플래시카드 삭제
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    await prisma.flashcard.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete flashcard:", error);
    return NextResponse.json(
      { error: "플래시카드 삭제에 실패했습니다." },
      { status: 500 }
    );
  }
}
