import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { calculateSM2 } from "@/lib/sm2"
import {
  FSRS,
  CardState,
  sm2QualityToFSRSRating,
  sm2ToFSRSCard,
  fsrsRatingToSM2Quality,
  type FSRSCard,
  type Rating,
} from "@/lib/fsrs"
import { checkMaturityUpgrade, calculateMaturityProgress } from "@/lib/concept-maturity"
import type { ConceptStatus } from "@/types"

interface RouteParams {
  params: Promise<{ id: string }>
}

// FSRS 인스턴스
const fsrs = new FSRS()

// POST /api/review/[id] - 복습 완료 기록
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const { quality, algorithm = "sm2", rating: fsrsRating } = body

    // 알고리즘에 따른 입력 검증
    if (algorithm === "fsrs") {
      // FSRS 모드: rating (1-4) 또는 quality (0-5) 사용
      const inputRating = fsrsRating ?? (quality !== undefined ? sm2QualityToFSRSRating(quality) : undefined)
      if (typeof inputRating !== "number" || inputRating < 1 || inputRating > 4) {
        return NextResponse.json(
          { error: "FSRS rating은 1-4 사이의 숫자여야 합니다." },
          { status: 400 }
        )
      }
    } else {
      // SM2 모드: quality (0-5) 사용
      if (typeof quality !== "number" || quality < 0 || quality > 5) {
        return NextResponse.json(
          { error: "quality는 0-5 사이의 숫자여야 합니다." },
          { status: 400 }
        )
      }
    }

    // 개념 존재 확인
    const concept = await prisma.concept.findUnique({
      where: { id },
      include: {
        reviewHistory: {
          orderBy: { reviewedAt: "desc" },
          take: 1,
        },
      },
    })

    if (!concept) {
      return NextResponse.json(
        { error: "개념을 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    const lastReview = concept.reviewHistory[0]
    const now = new Date()

    let reviewData: {
      conceptId: string
      quality: number
      easeFactor: number
      interval: number
      repetition: number
      nextReviewAt: Date
      stability?: number
      difficulty?: number
      state?: number
      lapses?: number
      rating?: number
    }

    let nextReviewResult: {
      date: Date
      interval: number
      easeFactor?: number
      stability?: number
      difficulty?: number
      retrievability?: number
    }

    if (algorithm === "fsrs") {
      // FSRS 알고리즘 사용
      const inputRating: Rating = fsrsRating ?? sm2QualityToFSRSRating(quality)

      // 이전 복습 기록에서 FSRS 카드 상태 복원
      let card: FSRSCard
      if (lastReview && lastReview.stability !== null) {
        // 기존 FSRS 데이터가 있는 경우
        card = {
          stability: lastReview.stability ?? 0,
          difficulty: lastReview.difficulty ?? 5,
          elapsedDays: 0,
          scheduledDays: lastReview.interval,
          reps: lastReview.repetition,
          lapses: lastReview.lapses ?? 0,
          state: (lastReview.state ?? CardState.Review) as CardState,
          lastReview: lastReview.reviewedAt,
        }
      } else if (lastReview) {
        // SM2 데이터만 있는 경우 변환
        card = sm2ToFSRSCard(
          lastReview.easeFactor,
          lastReview.interval,
          lastReview.repetition,
          lastReview.reviewedAt
        )
      } else {
        // 새 카드
        card = fsrs.createCard()
      }

      // FSRS 복습 처리
      const result = fsrs.review(card, inputRating, now)

      // SM2 호환 quality 값 생성
      const sm2Quality = fsrsRatingToSM2Quality(inputRating)

      reviewData = {
        conceptId: id,
        quality: sm2Quality,
        easeFactor: 2.5, // FSRS는 easeFactor 대신 difficulty 사용
        interval: result.interval,
        repetition: result.card.reps,
        nextReviewAt: result.nextReviewAt,
        // FSRS 전용 필드
        stability: result.card.stability,
        difficulty: result.card.difficulty,
        state: result.card.state,
        lapses: result.card.lapses,
        rating: inputRating,
      }

      nextReviewResult = {
        date: result.nextReviewAt,
        interval: result.interval,
        stability: result.card.stability,
        difficulty: result.card.difficulty,
        retrievability: result.retrievability,
      }
    } else {
      // SM2 알고리즘 사용 (기존 로직)
      const currentRepetition = lastReview?.repetition ?? 0
      const currentEaseFactor = lastReview?.easeFactor ?? 2.5
      const currentInterval = lastReview?.interval ?? 1

      const sm2Result = calculateSM2({
        quality,
        repetition: currentRepetition,
        easeFactor: currentEaseFactor,
        interval: currentInterval,
      })

      reviewData = {
        conceptId: id,
        quality,
        easeFactor: sm2Result.easeFactor,
        interval: sm2Result.interval,
        repetition: sm2Result.repetition,
        nextReviewAt: sm2Result.nextReviewAt,
      }

      nextReviewResult = {
        date: sm2Result.nextReviewAt,
        interval: sm2Result.interval,
        easeFactor: sm2Result.easeFactor,
      }
    }

    // 새 복습 기록 생성
    const reviewHistory = await prisma.reviewHistory.create({
      data: reviewData,
    })

    // 성숙도 자동 승급 체크
    const allReviews = await prisma.reviewHistory.findMany({
      where: { conceptId: id },
      orderBy: { reviewedAt: "desc" },
    })

    const reviewRecords = allReviews.map((r) => ({
      quality: r.quality,
      reviewedAt: r.reviewedAt,
    }))

    const maturityCheck = checkMaturityUpgrade(
      concept.status as ConceptStatus,
      reviewRecords
    )

    let statusUpgraded = false
    if (maturityCheck.shouldUpgrade) {
      await prisma.concept.update({
        where: { id },
        data: { status: maturityCheck.newStatus },
      })
      statusUpgraded = true
    }

    return NextResponse.json({
      success: true,
      algorithm,
      review: reviewHistory,
      nextReview: nextReviewResult,
      maturity: statusUpgraded
        ? {
            upgraded: true,
            newStatus: maturityCheck.newStatus,
            reason: maturityCheck.reason,
          }
        : null,
    })
  } catch (error) {
    console.error("Failed to record review:", error)
    return NextResponse.json(
      { error: "복습 기록에 실패했습니다." },
      { status: 500 }
    )
  }
}

// GET /api/review/[id] - 특정 개념의 복습 기록 조회
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    // 개념 정보 가져오기
    const concept = await prisma.concept.findUnique({
      where: { id },
      select: { status: true },
    })

    const reviews = await prisma.reviewHistory.findMany({
      where: { conceptId: id },
      orderBy: { reviewedAt: "desc" },
      take: 10, // 최근 10개
    })

    // 최신 복습 기록
    const latest = reviews[0]

    // 성숙도 진행도 계산
    const reviewRecords = reviews.map((r) => ({
      quality: r.quality,
      reviewedAt: r.reviewedAt,
    }))
    const maturityProgress = concept
      ? calculateMaturityProgress(concept.status as ConceptStatus, reviewRecords)
      : null

    // FSRS 사용 여부 확인 (stability 필드가 있으면 FSRS)
    const isFSRS = latest?.stability !== null && latest?.stability !== undefined

    // 현재 기억 유지율 계산 (FSRS인 경우)
    let currentRetrievability: number | null = null
    if (isFSRS && latest) {
      const card: FSRSCard = {
        stability: latest.stability ?? 0,
        difficulty: latest.difficulty ?? 5,
        elapsedDays: 0,
        scheduledDays: latest.interval,
        reps: latest.repetition,
        lapses: latest.lapses ?? 0,
        state: (latest.state ?? CardState.Review) as CardState,
        lastReview: latest.reviewedAt,
      }
      currentRetrievability = fsrs.getCurrentRetrievability(card)
    }

    return NextResponse.json({
      reviews,
      latest: latest
        ? {
            nextReviewAt: latest.nextReviewAt,
            interval: latest.interval,
            easeFactor: latest.easeFactor,
            repetition: latest.repetition,
            lastQuality: latest.quality,
            // FSRS 추가 정보
            ...(isFSRS && {
              stability: latest.stability,
              difficulty: latest.difficulty,
              state: latest.state,
              lapses: latest.lapses,
              rating: latest.rating,
              retrievability: currentRetrievability,
            }),
          }
        : null,
      totalReviews: reviews.length,
      algorithm: isFSRS ? "fsrs" : "sm2",
      maturityProgress,
    })
  } catch (error) {
    console.error("Failed to fetch review history:", error)
    return NextResponse.json(
      { error: "복습 기록을 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}
