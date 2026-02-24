import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * SM-2 알고리즘 구현
 * quality: 0-5 (0: 완전 까먹음, 5: 완벽히 기억)
 *
 * 알고리즘:
 * - quality < 3: 복습 실패 → 처음부터 다시 (interval = 0, repetitions = 0)
 * - quality >= 3: 복습 성공 → 간격 증가
 *   - 첫 번째 정답: interval = 1
 *   - 두 번째 정답: interval = 6
 *   - 이후: interval = 이전 interval × easeFactor
 *
 * easeFactor 조정:
 * EF' = EF + (0.1 - (5 - quality) × (0.08 + (5 - quality) × 0.02))
 * 최소 EF = 1.3
 */
function calculateSM2(
  quality: number,
  currentEaseFactor: number,
  currentInterval: number,
  currentRepetitions: number
): { easeFactor: number; interval: number; repetitions: number; nextReview: Date } {
  // quality 범위 검증
  const q = Math.max(0, Math.min(5, Math.round(quality)));

  let easeFactor = currentEaseFactor;
  let interval = currentInterval;
  let repetitions = currentRepetitions;

  if (q < 3) {
    // 복습 실패 - 처음부터 다시
    repetitions = 0;
    interval = 0;
  } else {
    // 복습 성공
    repetitions += 1;

    if (repetitions === 1) {
      interval = 1;
    } else if (repetitions === 2) {
      interval = 6;
    } else {
      interval = Math.round(currentInterval * easeFactor);
    }
  }

  // easeFactor 조정
  easeFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  easeFactor = Math.max(1.3, easeFactor); // 최소값 제한

  // 다음 복습 날짜 계산
  const nextReview = new Date();
  nextReview.setDate(nextReview.getDate() + interval);

  return { easeFactor, interval, repetitions, nextReview };
}

// POST /api/flashcards/[id]/review - 플래시카드 복습
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { quality } = body;

    if (quality === undefined || quality < 0 || quality > 5) {
      return NextResponse.json(
        { error: "quality는 0-5 사이의 값이어야 합니다." },
        { status: 400 }
      );
    }

    // 현재 플래시카드 조회
    const current = await prisma.flashcard.findUnique({
      where: { id },
    });

    if (!current) {
      return NextResponse.json(
        { error: "플래시카드를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // SM-2 계산
    const { easeFactor, interval, repetitions, nextReview } = calculateSM2(
      quality,
      current.easeFactor,
      current.interval,
      current.repetitions
    );

    // 플래시카드 업데이트
    const flashcard = await prisma.flashcard.update({
      where: { id },
      data: {
        easeFactor,
        interval,
        repetitions,
        nextReview,
        lastReview: new Date(),
      },
      include: {
        concept: {
          select: {
            id: true,
            title: true,
            status: true,
          },
        },
      },
    });

    return NextResponse.json({
      flashcard,
      result: {
        quality,
        newInterval: interval,
        nextReview,
        isCorrect: quality >= 3,
      },
    });
  } catch (error) {
    console.error("Failed to review flashcard:", error);
    return NextResponse.json(
      { error: "플래시카드 복습에 실패했습니다." },
      { status: 500 }
    );
  }
}
