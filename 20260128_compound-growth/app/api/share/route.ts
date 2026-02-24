import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createShareToken, calculateExpiry } from "@/lib/share";

// POST /api/share - 공유 링크 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { conceptId, expiryDays } = body as {
      conceptId?: string;
      expiryDays?: number;
    };

    // 개념 존재 확인
    if (conceptId) {
      const concept = await prisma.concept.findUnique({
        where: { id: conceptId },
      });

      if (!concept) {
        return NextResponse.json(
          { error: "개념을 찾을 수 없습니다." },
          { status: 404 }
        );
      }
    }

    // 공유 링크 생성
    const token = createShareToken();
    const expiresAt = expiryDays ? calculateExpiry(expiryDays) : null;

    const sharedLink = await prisma.sharedLink.create({
      data: {
        token,
        conceptId,
        expiresAt,
      },
    });

    return NextResponse.json({
      token: sharedLink.token,
      url: `/share/${sharedLink.token}`,
      expiresAt: sharedLink.expiresAt,
    });
  } catch (error) {
    console.error("Failed to create share link:", error);
    return NextResponse.json(
      { error: "공유 링크 생성에 실패했습니다." },
      { status: 500 }
    );
  }
}

// GET /api/share - 내 공유 링크 목록
export async function GET() {
  try {
    const sharedLinks = await prisma.sharedLink.findMany({
      orderBy: { createdAt: "desc" },
    });

    // 개념 정보 조회
    const conceptIds = sharedLinks
      .filter((l) => l.conceptId)
      .map((l) => l.conceptId as string);

    const concepts = await prisma.concept.findMany({
      where: { id: { in: conceptIds } },
      select: { id: true, title: true },
    });

    const conceptMap = new Map(concepts.map((c) => [c.id, c.title]));

    const result = sharedLinks.map((link) => ({
      ...link,
      conceptTitle: link.conceptId ? conceptMap.get(link.conceptId) : null,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to fetch share links:", error);
    return NextResponse.json(
      { error: "공유 링크 조회에 실패했습니다." },
      { status: 500 }
    );
  }
}
