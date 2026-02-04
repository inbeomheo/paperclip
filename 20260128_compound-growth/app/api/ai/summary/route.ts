import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateConceptSummary } from "@/lib/openai";

// POST /api/ai/summary - 개념 요약 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { conceptId } = body;

    if (!conceptId) {
      return NextResponse.json(
        { error: "conceptId is required" },
        { status: 400 }
      );
    }

    // OpenAI API 키 확인
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === "your-openai-api-key-here") {
      return NextResponse.json(
        { error: "OpenAI API key not configured" },
        { status: 500 }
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

    // AI로 요약 생성
    const summary = await generateConceptSummary(
      concept.title,
      concept.description,
      concept.definitionL5
    );

    return NextResponse.json({
      conceptId,
      conceptTitle: concept.title,
      ...summary,
    });
  } catch (error) {
    console.error("Failed to generate summary:", error);
    return NextResponse.json(
      { error: "Failed to generate summary" },
      { status: 500 }
    );
  }
}
