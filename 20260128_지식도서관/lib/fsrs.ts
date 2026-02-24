/**
 * FSRS (Free Spaced Repetition Scheduler) 알고리즘 구현
 * 참조: https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm
 *
 * FSRS는 SM2보다 더 정확한 기억 유지율 예측을 제공하는 최신 간격 반복 알고리즘입니다.
 */

// FSRS 기본 파라미터 (최적화된 기본값)
export const DEFAULT_W: number[] = [
  0.4, 0.6, 2.4, 5.8, 4.93, 0.94, 0.86, 0.01, 1.49, 0.14, 0.94, 2.18, 0.05,
  0.34, 1.26, 0.29, 2.61, 0.0, 0.0,
]

// 카드 상태
export enum CardState {
  New = 0, // 새 카드
  Learning = 1, // 학습 중
  Review = 2, // 복습
  Relearning = 3, // 재학습
}

// 평가 등급 (1-4)
export enum Rating {
  Again = 1, // 다시 (망각)
  Hard = 2, // 어려움
  Good = 3, // 좋음
  Easy = 4, // 쉬움
}

// 카드 인터페이스
export interface FSRSCard {
  stability: number // 안정성 (기억 유지 시간, 일 단위)
  difficulty: number // 난이도 (0-10)
  elapsedDays: number // 마지막 복습 이후 경과일
  scheduledDays: number // 예정 간격
  reps: number // 복습 횟수
  lapses: number // 망각 횟수
  state: CardState // 카드 상태
  lastReview?: Date // 마지막 복습일
}

// 복습 로그
export interface ReviewLog {
  rating: Rating
  scheduledDays: number
  elapsedDays: number
  review: Date
  state: CardState
}

// 스케줄링 결과
export interface SchedulingResult {
  card: FSRSCard
  nextReviewAt: Date
  interval: number
  retrievability: number // 기억 유지율 (0-1)
}

/**
 * FSRS 클래스 - 간격 반복 스케줄링
 */
export class FSRS {
  private w: number[]
  private requestRetention: number // 목표 기억 유지율 (기본: 0.9 = 90%)

  constructor(
    weights: number[] = DEFAULT_W,
    requestRetention: number = 0.9
  ) {
    this.w = weights
    this.requestRetention = requestRetention
  }

  /**
   * 새 카드 생성
   */
  createCard(): FSRSCard {
    return {
      stability: 0,
      difficulty: 0,
      elapsedDays: 0,
      scheduledDays: 0,
      reps: 0,
      lapses: 0,
      state: CardState.New,
      lastReview: undefined,
    }
  }

  /**
   * 초기 안정성 계산 (첫 복습)
   */
  private initStability(rating: Rating): number {
    return Math.max(this.w[rating - 1], 0.1)
  }

  /**
   * 초기 난이도 계산 (첫 복습)
   */
  private initDifficulty(rating: Rating): number {
    return this.clampDifficulty(this.w[4] - (rating - 3) * this.w[5])
  }

  /**
   * 난이도 범위 제한 (0-10)
   */
  private clampDifficulty(d: number): number {
    return Math.min(Math.max(d, 0), 10)
  }

  /**
   * 망각 곡선 - 기억 유지율 계산
   * R(t) = (1 + t/(9*S))^(-1)
   */
  retrievability(elapsedDays: number, stability: number): number {
    if (stability <= 0) return 0
    return Math.pow(1 + elapsedDays / (9 * stability), -1)
  }

  /**
   * 다음 간격 계산
   * I = S * (R^(-1/w17) - 1) * 9
   */
  private nextInterval(stability: number): number {
    const interval =
      stability *
      (Math.pow(this.requestRetention, -1 / (this.w[17] || 1)) - 1) *
      9

    return Math.max(Math.round(interval), 1)
  }

  /**
   * 안정성 업데이트 (성공적인 복습)
   * S' = S * (1 + e^w8 * (11-D) * S^(-w9) * (e^((1-R)*w10) - 1))
   */
  private nextStabilityAfterSuccess(
    stability: number,
    difficulty: number,
    retrievability: number,
    rating: Rating
  ): number {
    const hardPenalty = rating === Rating.Hard ? this.w[15] : 1
    const easyBonus = rating === Rating.Easy ? this.w[16] : 1

    return (
      stability *
      (1 +
        Math.exp(this.w[8]) *
          (11 - difficulty) *
          Math.pow(stability, -this.w[9]) *
          (Math.exp((1 - retrievability) * this.w[10]) - 1) *
          hardPenalty *
          easyBonus)
    )
  }

  /**
   * 안정성 업데이트 (망각 후)
   */
  private nextStabilityAfterFailure(
    stability: number,
    difficulty: number,
    retrievability: number
  ): number {
    return (
      this.w[11] *
      Math.pow(difficulty, -this.w[12]) *
      (Math.pow(stability + 1, this.w[13]) - 1) *
      Math.exp((1 - retrievability) * this.w[14])
    )
  }

  /**
   * 난이도 업데이트
   */
  private nextDifficulty(difficulty: number, rating: Rating): number {
    const delta = rating - 3
    const newDifficulty = difficulty - this.w[6] * delta
    // Mean reversion
    return this.clampDifficulty(
      this.w[7] * this.w[4] + (1 - this.w[7]) * newDifficulty
    )
  }

  /**
   * 복습 처리 - 카드 상태 업데이트 및 다음 복습일 계산
   */
  review(card: FSRSCard, rating: Rating, now: Date = new Date()): SchedulingResult {
    const newCard = { ...card }

    // 경과일 계산
    if (card.lastReview) {
      const elapsedMs = now.getTime() - card.lastReview.getTime()
      newCard.elapsedDays = Math.max(Math.floor(elapsedMs / (1000 * 60 * 60 * 24)), 0)
    } else {
      newCard.elapsedDays = 0
    }

    // 현재 기억 유지율
    const currentRetrievability =
      card.state === CardState.New
        ? 0
        : this.retrievability(newCard.elapsedDays, card.stability)

    // 새 카드인 경우
    if (card.state === CardState.New) {
      newCard.stability = this.initStability(rating)
      newCard.difficulty = this.initDifficulty(rating)
      newCard.reps = 1

      if (rating === Rating.Again) {
        newCard.state = CardState.Learning
        newCard.scheduledDays = 0 // 즉시 다시
        newCard.lapses = 1
      } else {
        newCard.state = CardState.Review
        newCard.scheduledDays = this.nextInterval(newCard.stability)
      }
    }
    // 학습/재학습 중인 경우
    else if (
      card.state === CardState.Learning ||
      card.state === CardState.Relearning
    ) {
      if (rating === Rating.Again) {
        newCard.scheduledDays = 0
        if (card.state === CardState.Relearning) {
          newCard.lapses += 1
        }
      } else {
        newCard.stability = this.nextStabilityAfterSuccess(
          card.stability,
          card.difficulty,
          currentRetrievability,
          rating
        )
        newCard.difficulty = this.nextDifficulty(card.difficulty, rating)
        newCard.state = CardState.Review
        newCard.scheduledDays = this.nextInterval(newCard.stability)
        newCard.reps += 1
      }
    }
    // 복습 중인 경우
    else {
      newCard.difficulty = this.nextDifficulty(card.difficulty, rating)

      if (rating === Rating.Again) {
        // 망각
        newCard.stability = this.nextStabilityAfterFailure(
          card.stability,
          card.difficulty,
          currentRetrievability
        )
        newCard.state = CardState.Relearning
        newCard.scheduledDays = 0
        newCard.lapses += 1
      } else {
        // 성공
        newCard.stability = this.nextStabilityAfterSuccess(
          card.stability,
          card.difficulty,
          currentRetrievability,
          rating
        )
        newCard.scheduledDays = this.nextInterval(newCard.stability)
        newCard.reps += 1
      }
    }

    newCard.lastReview = now

    // 다음 복습일 계산
    const nextReviewAt = new Date(now)
    nextReviewAt.setDate(nextReviewAt.getDate() + newCard.scheduledDays)
    nextReviewAt.setHours(0, 0, 0, 0)

    return {
      card: newCard,
      nextReviewAt,
      interval: newCard.scheduledDays,
      retrievability: this.retrievability(0, newCard.stability),
    }
  }

  /**
   * 다음 복습일 조회 (상태 변경 없이)
   */
  getNextReviewDate(card: FSRSCard): Date | null {
    if (!card.lastReview) return null

    const nextDate = new Date(card.lastReview)
    nextDate.setDate(nextDate.getDate() + card.scheduledDays)
    nextDate.setHours(0, 0, 0, 0)

    return nextDate
  }

  /**
   * 현재 기억 유지율 조회
   */
  getCurrentRetrievability(card: FSRSCard, now: Date = new Date()): number {
    if (card.state === CardState.New || !card.lastReview) return 0

    const elapsedMs = now.getTime() - card.lastReview.getTime()
    const elapsedDays = Math.max(Math.floor(elapsedMs / (1000 * 60 * 60 * 24)), 0)

    return this.retrievability(elapsedDays, card.stability)
  }
}

/**
 * SM2 quality(0-5) → FSRS rating(1-4) 변환
 *
 * SM2:
 *   0: 완전히 모름 (blackout)
 *   1: 틀림, 힌트 후에도 어려움
 *   2: 틀림, 힌트 후 기억남
 *   3: 맞음, 많이 고민함
 *   4: 맞음, 약간 고민함
 *   5: 완벽히 기억 (perfect)
 *
 * FSRS:
 *   1: Again (다시)
 *   2: Hard (어려움)
 *   3: Good (좋음)
 *   4: Easy (쉬움)
 */
export function sm2QualityToFSRSRating(quality: number): Rating {
  if (quality <= 1) return Rating.Again
  if (quality === 2) return Rating.Hard
  if (quality === 3 || quality === 4) return Rating.Good
  return Rating.Easy // quality === 5
}

/**
 * FSRS rating(1-4) → SM2 quality(0-5) 변환 (역변환)
 */
export function fsrsRatingToSM2Quality(rating: Rating): number {
  switch (rating) {
    case Rating.Again:
      return 1
    case Rating.Hard:
      return 2
    case Rating.Good:
      return 4
    case Rating.Easy:
      return 5
    default:
      return 3
  }
}

/**
 * 평가 등급 라벨
 */
export const RATING_LABELS: Record<
  Rating,
  { label: string; description: string; color: string }
> = {
  [Rating.Again]: {
    label: "다시",
    description: "기억나지 않음, 처음부터",
    color: "#ef4444",
  },
  [Rating.Hard]: {
    label: "어려움",
    description: "힘들게 기억해냄",
    color: "#f97316",
  },
  [Rating.Good]: {
    label: "좋음",
    description: "약간의 노력으로 기억",
    color: "#22c55e",
  },
  [Rating.Easy]: {
    label: "쉬움",
    description: "즉시 기억해냄",
    color: "#10b981",
  },
}

/**
 * 간략화된 평가 등급 (UI용)
 */
export const SIMPLE_RATING: { rating: Rating; label: string; emoji: string }[] =
  [
    { rating: Rating.Again, label: "다시", emoji: "🔄" },
    { rating: Rating.Hard, label: "어려움", emoji: "😰" },
    { rating: Rating.Good, label: "좋음", emoji: "👍" },
    { rating: Rating.Easy, label: "쉬움", emoji: "😊" },
  ]

/**
 * SM2 ReviewHistory 데이터를 FSRS 카드로 변환
 */
export function sm2ToFSRSCard(
  easeFactor: number,
  interval: number,
  repetition: number,
  lastReview?: Date
): FSRSCard {
  // SM2 easeFactor (1.3-2.5+) → FSRS difficulty (0-10)
  // easeFactor 2.5 → difficulty 5 (중간)
  // easeFactor 1.3 → difficulty 10 (어려움)
  const difficulty = Math.min(10, Math.max(0, (2.5 - easeFactor) * 8.33 + 5))

  // SM2 interval → FSRS stability (근사치)
  // 안정성은 대략 다음 간격과 비슷하게 설정
  const stability = interval

  return {
    stability,
    difficulty,
    elapsedDays: 0,
    scheduledDays: interval,
    reps: repetition,
    lapses: 0,
    state: repetition === 0 ? CardState.New : CardState.Review,
    lastReview,
  }
}

// 기본 FSRS 인스턴스 (싱글톤)
export const fsrs = new FSRS()
