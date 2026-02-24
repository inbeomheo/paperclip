import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateLearningInsights } from "@/lib/openai";
import { calculateStreak } from "@/lib/utils";

// GET /api/ai/insights - 학습 인사이트 생성
export async function GET() {
  try {
    // OpenAI API 키 확인
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === "your-openai-api-key-here") {
      return NextResponse.json(
        { error: "OpenAI API key not configured" },
        { status: 500 }
      );
    }

    // 통계 데이터 수집
    const [conceptCount, dailyNoteCount, flashcardCount, recentConcepts, dailyNotes, domainGroups] =
      await Promise.all([
        prisma.concept.count(),
        prisma.dailyNote.count(),
        prisma.flashcard.count(),
        prisma.concept.findMany({
          orderBy: { createdAt: "desc" },
          take: 10,
          select: { title: true, domain: true, status: true },
        }),
        prisma.dailyNote.findMany({
          orderBy: { date: "desc" },
          take: 30,
          select: { date: true },
        }),
        prisma.concept.groupBy({
          by: ["domain"],
          _count: { domain: true },
          where: { domain: { not: null } },
        }),
      ]);

    // 스트릭 계산
    const dates = dailyNotes.map((n) => n.date);
    const streakDays = calculateStreak(dates);

    // 도메인 분포
    const domainDistribution = domainGroups
      .filter((g) => g.domain)
      .map((g) => ({
        domain: g.domain as string,
        count: g._count.domain,
      }));

    // AI로 인사이트 생성
    const insights = await generateLearningInsights({
      conceptCount,
      dailyNoteCount,
      flashcardCount,
      recentConcepts,
      streakDays: streakDays.current,
      domainDistribution,
    });

    return NextResponse.json({
      insights,
      stats: {
        conceptCount,
        dailyNoteCount,
        flashcardCount,
        streakDays,
        domainDistribution,
      },
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Failed to generate insights:", error);
    return NextResponse.json(
      { error: "Failed to generate insights" },
      { status: 500 }
    );
  }
}
