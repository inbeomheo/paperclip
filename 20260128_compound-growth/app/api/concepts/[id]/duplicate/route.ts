import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// POST /api/concepts/[id]/duplicate - 개념 복제
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const original = await prisma.concept.findUnique({
      where: { id },
    });

    if (!original) {
      return NextResponse.json({ error: "개념을 찾을 수 없습니다" }, { status: 404 });
    }

    // 복제본 생성 (상태는 seedling으로 초기화)
    const duplicate = await prisma.concept.create({
      data: {
        title: `${original.title} (복사본)`,
        description: original.description,
        definitionL5: original.definitionL5,
        type: original.type,
        status: "seedling", // 새로 시작
        domain: original.domain,
      },
    });

    return NextResponse.json(duplicate, { status: 201 });
  } catch (error) {
    console.error("Failed to duplicate concept:", error);
    return NextResponse.json({ error: "개념 복제 실패" }, { status: 500 });
  }
}
