import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/tags/[id] - 태그 상세 조회
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const tag = await prisma.tag.findUnique({
      where: { id },
      include: {
        concepts: {
          include: {
            concept: {
              select: {
                id: true,
                title: true,
                status: true,
                domain: true,
                updatedAt: true,
              },
            },
          },
        },
        _count: {
          select: { concepts: true },
        },
      },
    });

    if (!tag) {
      return NextResponse.json({ error: "태그를 찾을 수 없습니다" }, { status: 404 });
    }

    return NextResponse.json(tag);
  } catch (error) {
    console.error("Failed to fetch tag:", error);
    return NextResponse.json({ error: "태그 조회 실패" }, { status: 500 });
  }
}

// PUT /api/tags/[id] - 태그 수정
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, color } = body;

    // 태그 존재 확인
    const existing = await prisma.tag.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json({ error: "태그를 찾을 수 없습니다" }, { status: 404 });
    }

    // 이름 중복 확인 (자기 자신 제외)
    if (name && name !== existing.name) {
      const duplicate = await prisma.tag.findFirst({
        where: {
          name: {
            equals: name.trim(),
            mode: "insensitive",
          },
          NOT: { id },
        },
      });

      if (duplicate) {
        return NextResponse.json({ error: "이미 존재하는 태그 이름입니다" }, { status: 400 });
      }
    }

    const tag = await prisma.tag.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(color !== undefined && { color }),
      },
      include: {
        _count: {
          select: { concepts: true },
        },
      },
    });

    return NextResponse.json(tag);
  } catch (error) {
    console.error("Failed to update tag:", error);
    return NextResponse.json({ error: "태그 수정 실패" }, { status: 500 });
  }
}

// DELETE /api/tags/[id] - 태그 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await prisma.tag.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete tag:", error);
    return NextResponse.json({ error: "태그 삭제 실패" }, { status: 500 });
  }
}
