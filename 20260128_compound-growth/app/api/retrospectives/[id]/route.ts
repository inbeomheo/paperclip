import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/retrospectives/[id] - 단일 회고 조회
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const retrospective = await prisma.retrospective.findUnique({
      where: { id },
    });

    if (!retrospective) {
      return NextResponse.json(
        { error: "회고를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json(retrospective);
  } catch (error) {
    console.error("Failed to fetch retrospective:", error);
    return NextResponse.json(
      { error: "회고를 가져오는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// PUT /api/retrospectives/[id] - 회고 수정
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const retrospective = await prisma.retrospective.update({
      where: { id },
      data: {
        wins: body.wins,
        challenges: body.challenges,
        learnings: body.learnings,
        improvements: body.improvements,
        nextGoals: body.nextGoals,
        gratitude: body.gratitude,
        mood: body.mood,
        energy: body.energy,
      },
    });

    return NextResponse.json(retrospective);
  } catch (error) {
    console.error("Failed to update retrospective:", error);

    if ((error as { code?: string }).code === "P2025") {
      return NextResponse.json(
        { error: "회고를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: "회고를 수정하는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// DELETE /api/retrospectives/[id] - 회고 삭제
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    await prisma.retrospective.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete retrospective:", error);

    if ((error as { code?: string }).code === "P2025") {
      return NextResponse.json(
        { error: "회고를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: "회고를 삭제하는데 실패했습니다." },
      { status: 500 }
    );
  }
}
