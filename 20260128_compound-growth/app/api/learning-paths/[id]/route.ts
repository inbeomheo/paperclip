import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/learning-paths/[id] - 단일 학습 경로 조회
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const path = await prisma.learningPath.findUnique({
      where: { id },
    });

    if (!path) {
      return NextResponse.json(
        { error: "학습 경로를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 개념 정보 조회
    const conceptIds = path.conceptIds as string[];
    const concepts = await prisma.concept.findMany({
      where: { id: { in: conceptIds } },
      include: {
        flashcards: {
          select: { id: true },
        },
        socratesLogs: {
          select: { id: true },
        },
      },
    });

    // 원래 순서대로 정렬
    const orderedConcepts = conceptIds
      .map((id) => concepts.find((c) => c.id === id))
      .filter(Boolean);

    return NextResponse.json({
      ...path,
      concepts: orderedConcepts,
      progress: conceptIds.length > 0
        ? Math.round((path.currentIdx / conceptIds.length) * 100)
        : 0,
    });
  } catch (error) {
    console.error("Failed to fetch learning path:", error);
    return NextResponse.json(
      { error: "학습 경로를 가져오는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// PUT /api/learning-paths/[id] - 학습 경로 수정
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const path = await prisma.learningPath.update({
      where: { id },
      data: {
        title: body.title,
        description: body.description,
        currentIdx: body.currentIdx,
        completed: body.completed,
        conceptIds: body.conceptIds,
      },
    });

    return NextResponse.json(path);
  } catch (error) {
    console.error("Failed to update learning path:", error);

    if ((error as { code?: string }).code === "P2025") {
      return NextResponse.json(
        { error: "학습 경로를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: "학습 경로를 수정하는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// DELETE /api/learning-paths/[id] - 학습 경로 삭제
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    await prisma.learningPath.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete learning path:", error);

    if ((error as { code?: string }).code === "P2025") {
      return NextResponse.json(
        { error: "학습 경로를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: "학습 경로를 삭제하는데 실패했습니다." },
      { status: 500 }
    );
  }
}
