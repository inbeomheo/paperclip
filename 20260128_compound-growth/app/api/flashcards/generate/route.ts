import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateFlashcardsFromContent } from "@/lib/openai";

// POST /api/flashcards/generate - AI로 플래시카드 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { conceptId, count = 5 } = body;

    if (!conceptId) {
      return NextResponse.json(
        { error: "conceptId is required" },
        { status: 400 }
      );
    }

    // 개념 조회
    const concept = await prisma.concept.findUnique({
      where: { id: conceptId },
    });

    if (!concept) {
      return NextResponse.json(
        { error: "Concept not found" },
        { status: 404 }
      );
    }

    // OpenAI API 키 확인
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === "your-openai-api-key-here") {
      return NextResponse.json(
        { error: "OpenAI API key not configured" },
        { status: 500 }
      );
    }

    // AI로 플래시카드 생성 (description + definitionL5 활용)
    const contentText = [
      concept.description,
      concept.definitionL5 ? `파인만 설명: ${concept.definitionL5}` : null,
    ]
      .filter(Boolean)
      .join("\n\n");

    const generatedCards = await generateFlashcardsFromContent(
      concept.title,
      contentText,
      Math.min(count, 10) // 최대 10개 제한
    );

    if (generatedCards.length === 0) {
      return NextResponse.json(
        { error: "Failed to generate flashcards" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      conceptId,
      conceptTitle: concept.title,
      cards: generatedCards,
    });
  } catch (error) {
    console.error("Failed to generate flashcards:", error);
    return NextResponse.json(
      { error: "Failed to generate flashcards" },
      { status: 500 }
    );
  }
}
