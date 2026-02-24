import { NextRequest, NextResponse } from "next/server";
import { suggestTags } from "@/lib/openai";
import { prisma } from "@/lib/prisma";

// POST /api/ai/suggest-tags - 태그 및 분류 자동 제안
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, description } = body as {
      title: string;
      description?: string;
    };

    if (!title) {
      return NextResponse.json(
        { error: "제목이 필요합니다." },
        { status: 400 }
      );
    }

    // 기존 태그 목록 조회 (빈번하게 사용되는 태그 참고용)
    const existingTags = await prisma.tag.findMany({
      select: { name: true },
      take: 50,
    });

    const existingTagNames = existingTags.map((t) => t.name);

    // AI로 태그 제안
    const suggestion = await suggestTags(
      title,
      description || null,
      existingTagNames
    );

    return NextResponse.json(suggestion);
  } catch (error) {
    console.error("Failed to suggest tags:", error);
    return NextResponse.json(
      { error: "태그 제안에 실패했습니다." },
      { status: 500 }
    );
  }
}
