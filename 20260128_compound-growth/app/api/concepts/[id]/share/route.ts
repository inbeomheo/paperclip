"use server";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/concepts/[id]/share - 공유 카드용 개념 데이터
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const concept = await prisma.concept.findUnique({
      where: { id },
      include: {
        relationsFrom: {
          include: {
            to: { select: { id: true, title: true } },
          },
        },
        relationsTo: {
          include: {
            from: { select: { id: true, title: true } },
          },
        },
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    if (!concept) {
      return NextResponse.json(
        { error: "개념을 찾을 수 없습니다" },
        { status: 404 }
      );
    }

    // 연결된 개념들
    const connections = [
      ...concept.relationsFrom.map((r) => ({
        id: r.to.id,
        title: r.to.title,
        type: r.relationType,
      })),
      ...concept.relationsTo.map((r) => ({
        id: r.from.id,
        title: r.from.title,
        type: r.relationType,
      })),
    ];

    // 태그
    const tags = concept.tags.map((ct) => ct.tag.name);

    // 상태 레이블
    const statusLabels: Record<string, string> = {
      seedling: "🌱 씨앗",
      growing: "🌿 성장 중",
      evergreen: "🌲 상록수",
    };

    // 카드 데이터
    const cardData = {
      id: concept.id,
      title: concept.title,
      description: concept.description || "",
      definitionL5: concept.definitionL5 || "",
      domain: concept.domain,
      status: concept.status,
      statusLabel: statusLabels[concept.status] || concept.status,
      connectionCount: connections.length,
      topConnections: connections.slice(0, 5),
      tags,
      createdAt: concept.createdAt.toISOString(),
      // 메타 정보
      stats: {
        daysSinceCreated: Math.floor(
          (Date.now() - concept.createdAt.getTime()) / (1000 * 60 * 60 * 24)
        ),
        connectionCount: connections.length,
        tagCount: tags.length,
      },
    };

    return NextResponse.json(cardData);
  } catch (error) {
    console.error("Failed to get share card data:", error);
    return NextResponse.json(
      { error: "공유 카드 데이터 조회에 실패했습니다" },
      { status: 500 }
    );
  }
}
