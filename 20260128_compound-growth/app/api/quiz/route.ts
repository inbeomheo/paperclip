"use server";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/quiz - 오늘의 퀴즈 세션 생성
export async function GET() {
  try {
    const now = new Date();

    // SM-2: 복습 예정인 플래시카드 조회
    const dueFlashcards = await prisma.flashcard.findMany({
      where: {
        nextReview: { lte: now },
      },
      include: {
        concept: {
          select: {
            id: true,
            title: true,
            domain: true,
          },
        },
      },
      orderBy: [
        { nextReview: "asc" }, // 오래된 것 먼저
        { easeFactor: "asc" }, // 어려운 것 먼저
      ],
      take: 20, // 최대 20문제
    });

    // 퀴즈 문제로 변환 (셔플)
    const questions = shuffleArray(
      dueFlashcards.map((fc, index) => ({
        id: fc.id,
        index: index + 1,
        question: fc.front,
        answer: fc.back,
        conceptId: fc.conceptId,
        conceptTitle: fc.concept?.title || null,
        domain: fc.concept?.domain || null,
        difficulty: getDifficulty(fc.easeFactor),
        streak: fc.repetitions,
      }))
    );

    // 퀴즈 세션 정보
    const session = {
      totalQuestions: questions.length,
      estimatedMinutes: Math.ceil(questions.length * 0.5), // 문제당 30초 예상
      questions,
      bonusXp: calculateBonusXp(questions.length),
    };

    return NextResponse.json(session);
  } catch (error) {
    console.error("Failed to create quiz session:", error);
    return NextResponse.json(
      { error: "퀴즈 세션 생성에 실패했습니다" },
      { status: 500 }
    );
  }
}

// Fisher-Yates 셔플
function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// easeFactor → 난이도 레이블
function getDifficulty(easeFactor: number): "easy" | "medium" | "hard" {
  if (easeFactor >= 2.3) return "easy";
  if (easeFactor >= 1.8) return "medium";
  return "hard";
}

// 보너스 XP 계산
function calculateBonusXp(questionCount: number): {
  completion: number;
  perfectScore: number;
  speedBonus: number;
} {
  return {
    completion: questionCount * 10, // 완료 보너스
    perfectScore: questionCount * 5, // 전문제 정답 보너스
    speedBonus: questionCount * 3, // 빠른 응답 보너스
  };
}
