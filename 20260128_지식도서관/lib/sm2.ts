/**
 * SM2 간격 반복 알고리즘 구현
 * 참조: https://www.supermemo.com/en/archives1990-2015/english/ol/sm2
 */

export interface SM2Input {
  quality: number      // 0-5 품질 등급
  repetition: number   // 현재 반복 횟수
  easeFactor: number   // 현재 난이도 계수
  interval: number     // 현재 간격 (일)
}

export interface SM2Output {
  repetition: number   // 새 반복 횟수
  easeFactor: number   // 새 난이도 계수
  interval: number     // 새 간격 (일)
  nextReviewAt: Date   // 다음 복습 예정일
}

/**
 * SM2 알고리즘으로 다음 복습 일정 계산
 *
 * 품질 등급 (quality):
 * 0: 완전히 모름 (blackout)
 * 1: 틀림, 힌트 후에도 어려움
 * 2: 틀림, 힌트 후 기억남
 * 3: 맞음, 많이 고민함
 * 4: 맞음, 약간 고민함
 * 5: 완벽히 기억 (perfect)
 */
export function calculateSM2(input: SM2Input): SM2Output {
  const { quality, repetition, easeFactor, interval } = input

  let newRepetition: number
  let newInterval: number
  let newEaseFactor: number

  // 품질이 3 미만이면 처음부터 다시
  if (quality < 3) {
    newRepetition = 0
    newInterval = 1
  } else {
    // 성공적인 복습
    newRepetition = repetition + 1

    if (newRepetition === 1) {
      newInterval = 1
    } else if (newRepetition === 2) {
      newInterval = 6
    } else {
      newInterval = Math.round(interval * easeFactor)
    }
  }

  // 난이도 계수 업데이트
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  newEaseFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))

  // 최소 난이도 계수는 1.3
  if (newEaseFactor < 1.3) {
    newEaseFactor = 1.3
  }

  // 다음 복습 예정일 계산
  const nextReviewAt = new Date()
  nextReviewAt.setDate(nextReviewAt.getDate() + newInterval)
  nextReviewAt.setHours(0, 0, 0, 0) // 자정으로 설정

  return {
    repetition: newRepetition,
    easeFactor: Math.round(newEaseFactor * 100) / 100, // 소수점 2자리
    interval: newInterval,
    nextReviewAt,
  }
}

/**
 * 품질 등급 라벨
 */
export const QUALITY_LABELS: Record<number, { label: string; description: string; color: string }> = {
  0: { label: "완전히 모름", description: "전혀 기억나지 않음", color: "#ef4444" },
  1: { label: "거의 모름", description: "힌트 후에도 어려움", color: "#f97316" },
  2: { label: "힌트로 기억", description: "힌트 후 기억남", color: "#eab308" },
  3: { label: "어렵게 기억", description: "많이 고민 후 기억", color: "#84cc16" },
  4: { label: "쉽게 기억", description: "약간 고민 후 기억", color: "#22c55e" },
  5: { label: "완벽히 기억", description: "즉시 기억", color: "#10b981" },
}

/**
 * 간략화된 품질 등급 (UI용)
 */
export const SIMPLE_QUALITY: { quality: number; label: string; emoji: string }[] = [
  { quality: 1, label: "어려움", emoji: "😰" },
  { quality: 3, label: "보통", emoji: "🤔" },
  { quality: 5, label: "쉬움", emoji: "😊" },
]

/**
 * 다음 복습까지 남은 일수를 친화적 문자열로 변환
 */
export function formatNextReview(nextReviewAt: Date | string): string {
  const next = new Date(nextReviewAt)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  next.setHours(0, 0, 0, 0)

  const diffTime = next.getTime() - today.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  if (diffDays < 0) {
    return `${Math.abs(diffDays)}일 지남`
  } else if (diffDays === 0) {
    return "오늘"
  } else if (diffDays === 1) {
    return "내일"
  } else if (diffDays <= 7) {
    return `${diffDays}일 후`
  } else if (diffDays <= 30) {
    const weeks = Math.floor(diffDays / 7)
    return `${weeks}주 후`
  } else {
    const months = Math.floor(diffDays / 30)
    return `${months}개월 후`
  }
}

/**
 * 복습이 필요한지 확인
 */
export function needsReview(nextReviewAt: Date | string): boolean {
  const next = new Date(nextReviewAt)
  const today = new Date()
  today.setHours(23, 59, 59, 999)

  return next <= today
}
