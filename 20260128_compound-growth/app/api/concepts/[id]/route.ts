import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { UpdateConceptInput } from "@/types";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/concepts/[id] - 개념 상세 조회
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const concept = await prisma.concept.findUnique({
      where: { id },
      include: {
        relationsFrom: {
          include: { to: true },
        },
        relationsTo: {
          include: { from: true },
        },
        socratesLogs: {
          orderBy: { createdAt: "desc" },
        },
        tags: {
          include: { tag: true },
        },
      },
    });

    if (!concept) {
      return NextResponse.json(
        { error: "개념을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json(concept);
  } catch (error) {
    console.error("Failed to fetch concept:", error);
    return NextResponse.json(
      { error: "개념을 불러오는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// PUT /api/concepts/[id] - 개념 수정
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body: UpdateConceptInput = await request.json();

    const existing = await prisma.concept.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "개념을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 설명에서 #태그 자동 추출
    const description = body.description?.trim() || "";
    const tagPattern = /#([가-힣a-zA-Z0-9_-]+)/g;
    const extractedTags: string[] = [];

    let match;
    while ((match = tagPattern.exec(description)) !== null) {
      extractedTags.push(match[1]);
    }

    // 명시적으로 전달된 태그와 추출된 태그 합치기
    const allTags = [...new Set([...(body.tags || []), ...extractedTags])];

    await prisma.$transaction(async (tx) => {
      // 개념 수정
      const updatedConcept = await tx.concept.update({
        where: { id },
        data: {
          ...(body.title !== undefined && { title: body.title.trim() }),
          ...(body.description !== undefined && {
            description: body.description?.trim() || null,
          }),
          ...(body.definitionL5 !== undefined && {
            definitionL5: body.definitionL5?.trim() || null,
          }),
          ...(body.type !== undefined && { type: body.type }),
          ...(body.status !== undefined && { status: body.status }),
          ...(body.domain !== undefined && { domain: body.domain || null }),
        },
      });

      // 태그가 명시적으로 전달된 경우에만 태그 업데이트
      if (body.tags !== undefined || extractedTags.length > 0) {
        // 기존 태그 연결 삭제
        await tx.conceptTag.deleteMany({
          where: { conceptId: id },
        });

        // 새 태그 연결
        for (const tagName of allTags) {
          const tag = await tx.tag.upsert({
            where: { name: tagName.toLowerCase() },
            update: {},
            create: { name: tagName.toLowerCase() },
          });

          await tx.conceptTag.create({
            data: {
              conceptId: id,
              tagId: tag.id,
            },
          });
        }
      }

      return updatedConcept;
    });

    // 태그 포함해서 반환
    const conceptWithTags = await prisma.concept.findUnique({
      where: { id },
      include: {
        tags: {
          include: { tag: true },
        },
      },
    });

    return NextResponse.json(conceptWithTags);
  } catch (error) {
    console.error("Failed to update concept:", error);
    return NextResponse.json(
      { error: "개념을 수정하는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// DELETE /api/concepts/[id] - 개념 삭제
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const existing = await prisma.concept.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "개념을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    await prisma.concept.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete concept:", error);
    return NextResponse.json(
      { error: "개념을 삭제하는데 실패했습니다." },
      { status: 500 }
    );
  }
}
