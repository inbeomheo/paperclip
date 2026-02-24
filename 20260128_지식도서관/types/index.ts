// 개념 상태
export type ConceptStatus = "seedling" | "growing" | "evergreen"

// 개념 타입
export type ConceptType = "concept" | "pattern"

// 관계 타입
export type RelationType = "is-a" | "has-part" | "causes" | "analogous-to"

// 히스토리 변경 타입
export type HistoryChangeType = "create" | "update"

// 개념
export interface Concept {
  id: string
  title: string
  description: string | null
  definitionL5: string | null
  type: ConceptType
  status: ConceptStatus
  domain: string | null
  isPinned: boolean
  pinnedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

// 관계 (with 개념)
export interface Relation {
  id: string
  fromId: string
  toId: string
  relationType: RelationType
  label: string | null
  createdAt: Date
}

export interface RelationWithConcepts extends Relation {
  from: Concept
  to: Concept
}

// 개념 버전 히스토리
export interface ConceptHistory {
  id: string
  conceptId: string
  version: number
  title: string
  description: string | null
  definitionL5: string | null
  status: string | null
  type: string | null
  domain: string | null
  changedAt: Date
  changeType: HistoryChangeType
}

// 플라이휠 진행 상태
export interface FlywheelProgress {
  curiosity: boolean
  learning: boolean
  building: boolean
  sharing: boolean
  feedback: boolean
  compounding: boolean
}

// 일간 노트
export interface DailyNote {
  id: string
  date: Date
  curiosity: string | null
  execution: string | null
  feedback: string | null
  insightL5: string | null
  flywheelProgress: FlywheelProgress | null
  createdAt: Date
  updatedAt: Date
}

// API 요청/응답 타입
export interface CreateConceptInput {
  title: string
  description?: string
  definitionL5?: string
  type?: ConceptType
  status?: ConceptStatus
  domain?: string
}

export interface UpdateConceptInput {
  title?: string
  description?: string
  definitionL5?: string
  type?: ConceptType
  status?: ConceptStatus
  domain?: string
}

export interface CreateRelationInput {
  fromId: string
  toId: string
  relationType: RelationType
  label?: string
}

export interface CreateDailyNoteInput {
  date: string // YYYY-MM-DD
  curiosity?: string
  execution?: string
  feedback?: string
  insightL5?: string
  flywheelProgress?: FlywheelProgress
}

export interface UpdateDailyNoteInput {
  curiosity?: string
  execution?: string
  feedback?: string
  insightL5?: string
  flywheelProgress?: FlywheelProgress
}

// React Flow 노드/엣지 타입
export interface GraphNode {
  id: string
  type: "concept"
  position: { x: number; y: number }
  data: {
    concept: Concept
  }
}

export interface GraphEdge {
  id: string
  source: string
  target: string
  type: "smoothstep"
  label?: string
  data?: {
    relationType: RelationType
  }
}

// 통계
export interface Stats {
  totalConcepts: number
  totalRelations: number
  totalDailyNotes: number
  streak: number
  conceptsByStatus: {
    seedling: number
    growing: number
    evergreen: number
  }
}

// 복습 알고리즘 타입
export type ReviewAlgorithm = "sm2" | "fsrs"

// FSRS 카드 상태
export enum FSRSCardState {
  New = 0,
  Learning = 1,
  Review = 2,
  Relearning = 3,
}

// FSRS 평가 등급
export enum FSRSRating {
  Again = 1,
  Hard = 2,
  Good = 3,
  Easy = 4,
}

// 복습 기록 입력
export interface ReviewInput {
  quality?: number // SM2: 0-5
  rating?: FSRSRating // FSRS: 1-4
  algorithm?: ReviewAlgorithm
}

// 복습 결과
export interface ReviewResult {
  success: boolean
  algorithm: ReviewAlgorithm
  review: {
    id: string
    conceptId: string
    quality: number
    interval: number
    repetition: number
    nextReviewAt: Date
    // FSRS 필드
    stability?: number
    difficulty?: number
    state?: FSRSCardState
    lapses?: number
    rating?: FSRSRating
  }
  nextReview: {
    date: Date
    interval: number
    easeFactor?: number // SM2
    stability?: number // FSRS
    difficulty?: number // FSRS
    retrievability?: number // FSRS
  }
  maturity: {
    upgraded: boolean
    newStatus: ConceptStatus
    reason: string
  } | null
}

// 취약 영역 분석 타입
export type WeaknessGrade = "danger" | "warning" | "good"

export interface WeaknessBreakdown {
  lapses: { value: number; score: number }
  lowRatings: { count: number; total: number; rate: number; score: number }
  intervalShrinks: { count: number; total: number; rate: number; score: number }
}

export interface WeaknessResult {
  score: number
  grade: WeaknessGrade
  breakdown: WeaknessBreakdown
}

export interface ConceptWeakness {
  conceptId: string
  concept: {
    id: string
    title: string
    domain: string | null
    status: string
  }
  weakness: WeaknessResult
  lastReviewAt: Date | null
  totalReviews: number
}

export interface WeaknessSummary {
  totalConcepts: number
  dangerCount: number
  warningCount: number
  goodCount: number
  avgWeaknessScore: number
}

export interface DomainWeakness {
  domain: string
  avgScore: number
  conceptCount: number
  grade: WeaknessGrade
}

export interface TagWeakness {
  tag: { id: string; name: string; color: string }
  avgScore: number
  conceptCount: number
  grade: WeaknessGrade
}

export interface WeeklyPlanData {
  id: string
  weekStart: Date
  concepts: Array<{
    id: string
    title: string
    domain: string | null
    status: string
  }>
  completedIds: string[]
  progress: {
    total: number
    completed: number
    rate: number
  }
}
