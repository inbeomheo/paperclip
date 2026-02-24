import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/share/[token] - 공유된 개념 조회
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    const sharedLink = await prisma.sharedLink.findUnique({
      where: { token },
    });

    if (!sharedLink) {
      return NextResponse.json(
        { error: "공유 링크를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 만료 확인
    if (sharedLink.expiresAt && sharedLink.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "공유 링크가 만료되었습니다." },
        { status: 410 }
      );
    }

    // 비공개 확인
    if (!sharedLink.isPublic) {
      return NextResponse.json(
        { error: "이 링크는 비공개입니다." },
        { status: 403 }
      );
    }

    // 조회수 증가
    await prisma.sharedLink.update({
      where: { id: sharedLink.id },
      data: { viewCount: { increment: 1 } },
    });

    // 개념 정보 조회
    if (sharedLink.conceptId) {
      const concept = await prisma.concept.findUnique({
        where: { id: sharedLink.conceptId },
      });

      if (!concept) {
        return NextResponse.json(
          { error: "공유된 개념을 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      // 관계 조회
      const relations = await prisma.relation.findMany({
        where: {
          OR: [{ fromId: concept.id }, { toId: concept.id }],
        },
      });

      // 관련 개념 제목 조회
      const relatedIds = [
        ...new Set([
          ...relations.map((r) => r.fromId),
          ...relations.map((r) => r.toId),
        ]),
      ].filter((id) => id !== concept.id);

      const relatedConcepts = await prisma.concept.findMany({
        where: { id: { in: relatedIds } },
        select: { id: true, title: true },
      });

      return NextResponse.json({
        type: "concept",
        concept,
        relations: relations.map((r) => {
          const related = relatedConcepts.find(
            (c) => c.id === (r.fromId === concept.id ? r.toId : r.fromId)
          );
          return {
            ...r,
            relatedTitle: related?.title,
          };
        }),
        viewCount: sharedLink.viewCount + 1,
      });
    }

    return NextResponse.json({
      type: "link",
      viewCount: sharedLink.viewCount + 1,
    });
  } catch (error) {
    console.error("Failed to fetch shared content:", error);
    return NextResponse.json(
      { error: "공유 콘텐츠 조회에 실패했습니다." },
      { status: 500 }
    );
  }
}

// DELETE /api/share/[token] - 공유 링크 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    await prisma.sharedLink.delete({
      where: { token },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete share link:", error);
    return NextResponse.json(
      { error: "공유 링크 삭제에 실패했습니다." },
      { status: 500 }
    );
  }
}
