import type { ConceptStatus, RelationType } from "@/types"

// 개념 상태 정의
export const CONCEPT_STATUS: Record<ConceptStatus, { label: string; color: string; description: string; emoji: string }> = {
  seedling: {
    label: "씨앗",
    color: "#10b981", // green
    description: "초기 아이디어, 아직 탐구 중",
    emoji: "🌱",
  },
  growing: {
    label: "성장 중",
    color: "#f59e0b", // amber
    description: "이해가 깊어지는 중",
    emoji: "🌿",
  },
  evergreen: {
    label: "상록수",
    color: "#3b82f6", // blue
    description: "완전히 이해하고 체화됨",
    emoji: "🌲",
  },
}

// 관계 타입 정의
export const RELATION_TYPES: Record<RelationType, { label: string; description: string }> = {
  "is-a": {
    label: "~이다",
    description: "상위 개념/카테고리",
  },
  "has-part": {
    label: "포함한다",
    description: "하위 구성 요소",
  },
  causes: {
    label: "~를 야기한다",
    description: "인과 관계",
  },
  "analogous-to": {
    label: "~와 유사하다",
    description: "유추/비유 관계",
  },
}

// 플라이휠 단계 정의
export const FLYWHEEL_STEPS = [
  {
    key: "curiosity",
    label: "호기심",
    description: "무언가에 궁금증을 느꼈나요?",
    emoji: "🔍",
  },
  {
    key: "learning",
    label: "학습",
    description: "새로운 것을 배웠나요?",
    emoji: "📚",
  },
  {
    key: "building",
    label: "구축",
    description: "무언가를 만들었나요?",
    emoji: "🔨",
  },
  {
    key: "sharing",
    label: "공유",
    description: "배운 것을 공유했나요?",
    emoji: "📢",
  },
  {
    key: "feedback",
    label: "피드백",
    description: "피드백을 받았나요?",
    emoji: "💬",
  },
  {
    key: "compounding",
    label: "복리",
    description: "기존 지식과 연결했나요?",
    emoji: "🔗",
  },
] as const

// 도메인 목록 (자주 사용하는)
export const COMMON_DOMAINS = [
  "프로그래밍",
  "디자인",
  "비즈니스",
  "심리학",
  "철학",
  "과학",
  "수학",
  "언어",
  "예술",
  "기타",
]

// 취약도 가중치
export const WEAKNESS_WEIGHTS = {
  lapses: 0.4,
  lowRatings: 0.35,
  intervalShrinks: 0.25,
} as const

// 취약도 등급 임계값
export const WEAKNESS_THRESHOLDS = {
  danger: 70,
  warning: 40,
} as const

// 취약도 등급 정보
export const WEAKNESS_GRADES = {
  danger: { label: "위험", color: "#ef4444", emoji: "🔴" },
  warning: { label: "주의", color: "#f97316", emoji: "🟠" },
  good: { label: "양호", color: "#22c55e", emoji: "🟢" },
} as const
