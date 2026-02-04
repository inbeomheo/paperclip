"use server";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ReviewQuality } from "@/types";

interface SubmitRequest {
  flashcardId: string;
  quality: ReviewQuality;
  responseTimeMs: number; // 응답 시간 (밀리초)
  combo: number; // 현재 콤보
}

// POST /api/quiz/submit - 퀴즈 답변 제출
export async function POST(request: Request) {
  try {
    const body: SubmitRequest = await request.json();
    const { flashcardId, quality, responseTimeMs, combo } = body;

    // 플래시카드 조회
    const flashcard = await prisma.flashcard.findUnique({
      where: { id: flashcardId },
    });

    if (!flashcard) {
      return NextResponse.json(
        { error: "플래시카드를 찾을 수 없습니다" },
        { status: 404 }
      );
    }

    // SM-2 알고리즘 계산
    const result = calculateSM2(
      flashcard.easeFactor,
      flashcard.interval,
      flashcard.repetitions,
      quality
    );

    // 플래시카드 업데이트
    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + result.interval);

    await prisma.flashcard.update({
      where: { id: flashcardId },
      data: {
        easeFactor: result.easeFactor,
        interval: result.interval,
        repetitions: result.repetitions,
        nextReview,
        lastReview: new Date(),
      },
    });

    // XP 계산
    const xp = calculateXP(quality, responseTimeMs, combo);
    const isCorrect = quality >= 3;

    return NextResponse.json({
      success: true,
      isCorrect,
      xpEarned: xp,
      newCombo: isCorrect ? combo + 1 : 0,
      nextReviewDays: result.interval,
      feedback: getFeedback(quality, responseTimeMs, combo),
    });
  } catch (error) {
    console.error("Failed to submit quiz answer:", error);
    return NextResponse.json(
      { error: "답변 제출에 실패했습니다" },
      { status: 500 }
    );
  }
}

// SM-2 알고리즘
function calculateSM2(
  easeFactor: number,
  interval: number,
  repetitions: number,
  quality: ReviewQuality
): {
  easeFactor: number;
  interval: number;
  repetitions: number;
} {
  let newEF = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  newEF = Math.max(1.3, newEF); // 최소값 제한

  let newInterval: number;
  let newReps: number;

  if (quality < 3) {
    // 오답: 처음부터 다시
    newInterval = 1;
    newReps = 0;
  } else {
    // 정답
    if (repetitions === 0) {
      newInterval = 1;
    } else if (repetitions === 1) {
      newInterval = 6;
    } else {
      newInterval = Math.round(interval * newEF);
    }
    newReps = repetitions + 1;
  }

  return {
    easeFactor: newEF,
    interval: newInterval,
    repetitions: newReps,
  };
}

// XP 계산
function calculateXP(
  quality: ReviewQuality,
  responseTimeMs: number,
  combo: number
): number {
  let baseXP = 0;

  // 품질별 기본 XP
  switch (quality) {
    case 5:
      baseXP = 15;
      break;
    case 4:
      baseXP = 12;
      break;
    case 3:
      baseXP = 10;
      break;
    case 2:
      baseXP = 3;
      break;
    case 1:
      baseXP = 2;
      break;
    case 0:
      baseXP = 1;
      break;
  }

  // 속도 보너스 (5초 이내)
  if (quality >= 3 && responseTimeMs < 5000) {
    baseXP += 5;
  } else if (quality >= 3 && responseTimeMs < 10000) {
    baseXP += 2;
  }

  // 콤보 보너스
  const comboMultiplier = Math.min(1 + combo * 0.1, 2.0); // 최대 2배

  return Math.round(baseXP * comboMultiplier);
}

// 피드백 메시지
function getFeedback(
  quality: ReviewQuality,
  responseTimeMs: number,
  combo: number
): string {
  const messages: Record<ReviewQuality, string[]> = {
    5: ["완벽해요! 🎯", "대단해요! ⭐", "기억력 최고! 🧠"],
    4: ["잘했어요! 👍", "좋아요! ✨", "훌륭해요! 💪"],
    3: ["괜찮아요! 😊", "조금 더 연습하면 완벽! 📚", "잘 하고 있어요! 🌱"],
    2: ["다음엔 더 잘할 수 있어요 💭", "복습이 필요해요 📖", "천천히 가요 🐢"],
    1: ["다시 한번 살펴봐요 👀", "복습 시간! 📝", "괜찮아요, 배움의 과정이에요 🌟"],
    0: ["완전히 새로 시작! 🔄", "처음부터 다시 💪", "걱정 마세요, 금방 기억날 거예요 🌈"],
  };

  const baseMessage = messages[quality][Math.floor(Math.random() * messages[quality].length)];

  // 콤보 메시지 추가
  if (quality >= 3 && combo >= 3) {
    return `${baseMessage} ${combo + 1}콤보! 🔥`;
  }

  // 속도 메시지 추가
  if (quality >= 4 && responseTimeMs < 3000) {
    return `${baseMessage} 번개 속도! ⚡`;
  }

  return baseMessage;
}
