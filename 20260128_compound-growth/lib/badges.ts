// 배지 정의 및 조건 체크 로직

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  emoji: string;
  category: "streak" | "concepts" | "growth" | "relations" | "review";
  condition: (stats: BadgeCheckStats) => boolean;
}

export interface BadgeCheckStats {
  currentStreak: number;
  longestStreak: number;
  totalConcepts: number;
  evergreenConcepts: number;
  totalRelations: number;
  flashcardReviews: number;
}

// 배지 정의
export const BADGES: BadgeDefinition[] = [
  // 스트릭 배지
  {
    id: "streak-7",
    name: "불꽃 시작",
    description: "7일 연속 학습",
    emoji: "🔥",
    category: "streak",
    condition: (stats) => stats.currentStreak >= 7 || stats.longestStreak >= 7,
  },
  {
    id: "streak-30",
    name: "한 달의 습관",
    description: "30일 연속 학습",
    emoji: "💪",
    category: "streak",
    condition: (stats) => stats.currentStreak >= 30 || stats.longestStreak >= 30,
  },
  {
    id: "streak-100",
    name: "백일장",
    description: "100일 연속 학습",
    emoji: "🏆",
    category: "streak",
    condition: (stats) => stats.currentStreak >= 100 || stats.longestStreak >= 100,
  },

  // 개념 수 배지
  {
    id: "concepts-10",
    name: "씨앗 뿌리기",
    description: "개념 10개 생성",
    emoji: "🌱",
    category: "concepts",
    condition: (stats) => stats.totalConcepts >= 10,
  },
  {
    id: "concepts-50",
    name: "정원 가꾸기",
    description: "개념 50개 생성",
    emoji: "🌿",
    category: "concepts",
    condition: (stats) => stats.totalConcepts >= 50,
  },
  {
    id: "concepts-100",
    name: "지식의 숲",
    description: "개념 100개 생성",
    emoji: "🌳",
    category: "concepts",
    condition: (stats) => stats.totalConcepts >= 100,
  },
  {
    id: "concepts-500",
    name: "지식 도서관",
    description: "개념 500개 생성",
    emoji: "📚",
    category: "concepts",
    condition: (stats) => stats.totalConcepts >= 500,
  },

  // 성장 배지 (Evergreen)
  {
    id: "evergreen-5",
    name: "첫 번째 상록수",
    description: "Evergreen 5개 달성",
    emoji: "⭐",
    category: "growth",
    condition: (stats) => stats.evergreenConcepts >= 5,
  },
  {
    id: "evergreen-20",
    name: "상록수 정원",
    description: "Evergreen 20개 달성",
    emoji: "🌟",
    category: "growth",
    condition: (stats) => stats.evergreenConcepts >= 20,
  },
  {
    id: "evergreen-50",
    name: "상록수 숲",
    description: "Evergreen 50개 달성",
    emoji: "✨",
    category: "growth",
    condition: (stats) => stats.evergreenConcepts >= 50,
  },

  // 연결 배지
  {
    id: "relations-25",
    name: "연결의 시작",
    description: "관계 25개 생성",
    emoji: "🔗",
    category: "relations",
    condition: (stats) => stats.totalRelations >= 25,
  },
  {
    id: "relations-100",
    name: "지식의 거미줄",
    description: "관계 100개 생성",
    emoji: "🕸️",
    category: "relations",
    condition: (stats) => stats.totalRelations >= 100,
  },
  {
    id: "relations-300",
    name: "시냅스 네트워크",
    description: "관계 300개 생성",
    emoji: "🧬",
    category: "relations",
    condition: (stats) => stats.totalRelations >= 300,
  },

  // 복습 배지
  {
    id: "flashcards-100",
    name: "복습의 시작",
    description: "플래시카드 100회 복습",
    emoji: "🧠",
    category: "review",
    condition: (stats) => stats.flashcardReviews >= 100,
  },
  {
    id: "flashcards-500",
    name: "기억의 달인",
    description: "플래시카드 500회 복습",
    emoji: "🎓",
    category: "review",
    condition: (stats) => stats.flashcardReviews >= 500,
  },
  {
    id: "flashcards-1000",
    name: "복습 마스터",
    description: "플래시카드 1000회 복습",
    emoji: "🏅",
    category: "review",
    condition: (stats) => stats.flashcardReviews >= 1000,
  },
];

// 배지 ID로 배지 정의 찾기
export function getBadgeById(id: string): BadgeDefinition | undefined {
  return BADGES.find((badge) => badge.id === id);
}

// 카테고리별 배지 필터
export function getBadgesByCategory(category: BadgeDefinition["category"]): BadgeDefinition[] {
  return BADGES.filter((badge) => badge.category === category);
}

// 획득 가능한 새 배지 체크
export function checkNewBadges(
  stats: BadgeCheckStats,
  earnedBadgeIds: string[]
): BadgeDefinition[] {
  return BADGES.filter(
    (badge) => !earnedBadgeIds.includes(badge.id) && badge.condition(stats)
  );
}

// 스트릭 계산 유틸리티
export function calculateStreak(
  lastActiveDate: Date | null,
  today: Date
): { shouldIncrement: boolean; shouldReset: boolean } {
  if (!lastActiveDate) {
    return { shouldIncrement: true, shouldReset: false };
  }

  const lastActive = new Date(lastActiveDate);
  lastActive.setHours(0, 0, 0, 0);

  const todayStart = new Date(today);
  todayStart.setHours(0, 0, 0, 0);

  const diffDays = Math.floor(
    (todayStart.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays === 0) {
    // 오늘 이미 활동함
    return { shouldIncrement: false, shouldReset: false };
  } else if (diffDays === 1) {
    // 어제 활동함 → 스트릭 증가
    return { shouldIncrement: true, shouldReset: false };
  } else {
    // 1일 이상 건너뜀 → 스트릭 리셋
    return { shouldIncrement: true, shouldReset: true };
  }
}

// 카테고리 라벨
export const BADGE_CATEGORY_LABELS: Record<BadgeDefinition["category"], string> = {
  streak: "연속 학습",
  concepts: "개념 생성",
  growth: "지식 성장",
  relations: "지식 연결",
  review: "복습",
};
