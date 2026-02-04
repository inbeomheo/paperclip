import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// POST /api/tags/[id]/merge - 태그 병합
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sourceId } = await params;
    const body = await request.json();
    const { targetId } = body;

    if (!targetId) {
      return NextResponse.json({ error: "병합할 대상 태그 ID가 필요합니다" }, { status: 400 });
    }

    if (sourceId === targetId) {
      return NextResponse.json({ error: "동일한 태그로 병합할 수 없습니다" }, { status: 400 });
    }

    // 두 태그 확인
    const [source, target] = await Promise.all([
      prisma.tag.findUnique({ where: { id: sourceId } }),
      prisma.tag.findUnique({ where: { id: targetId } }),
    ]);

    if (!source || !target) {
      return NextResponse.json({ error: "태그를 찾을 수 없습니다" }, { status: 404 });
    }

    // 트랜잭션으로 병합 처리
    await prisma.$transaction(async (tx) => {
      // 원본 태그의 모든 개념-태그 연결 조회
      const sourceConceptTags = await tx.conceptTag.findMany({
        where: { tagId: sourceId },
      });

      // 대상 태그에 이미 연결된 개념 조회
      const targetConceptIds = await tx.conceptTag.findMany({
        where: { tagId: targetId },
        select: { conceptId: true },
      });
      const targetConceptIdSet = new Set(targetConceptIds.map((ct) => ct.conceptId));

      // 원본에만 있는 개념들을 대상으로 이동
      for (const ct of sourceConceptTags) {
        if (!targetConceptIdSet.has(ct.conceptId)) {
          await tx.conceptTag.create({
            data: {
              conceptId: ct.conceptId,
              tagId: targetId,
            },
          });
        }
      }

      // 원본 태그 삭제 (cascade로 conceptTag도 삭제됨)
      await tx.tag.delete({
        where: { id: sourceId },
      });
    });

    // 병합된 태그 반환
    const mergedTag = await prisma.tag.findUnique({
      where: { id: targetId },
      include: {
        _count: {
          select: { concepts: true },
        },
      },
    });

    return NextResponse.json(mergedTag);
  } catch (error) {
    console.error("Failed to merge tags:", error);
    return NextResponse.json({ error: "태그 병합 실패" }, { status: 500 });
  }
}
