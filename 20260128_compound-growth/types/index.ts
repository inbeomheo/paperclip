// 태그 타입
export interface Tag {
  id: string;
  name: string;
  color: string | null;
  createdAt: Date;
  _count?: {
    concepts: number;
  };
}

export interface ConceptTag {
  conceptId: string;
  tagId: string;
  createdAt: Date;
  tag?: Tag;
  concept?: Concept;
}

// 개념 노트 타입
export interface Concept {
  id: string;
  title: string;
  description: string | null;
  definitionL5: string | null;
  type: string;
  status: ConceptStatus;
  domain: string | null;
  createdAt: Date;
  updatedAt: Date;
  relationsFrom?: Relation[];
  relationsTo?: Relation[];
  socratesLogs?: SocratesLog[];
  tags?: ConceptTag[];
}

export type ConceptStatus = "seedling" | "growing" | "evergreen";

// 관계 타입
export interface Relation {
  id: string;
  fromId: string;
  toId: string;
  relationType: RelationType;
  label: string | null;
  createdAt: Date;
  from?: Concept;
  to?: Concept;
}

export type RelationType = "is-a" | "has-part" | "causes" | "analogous-to";

// 일간 노트 타입
export interface DailyNote {
  id: string;
  date: Date;
  curiosity: string | null;
  execution: string | null;
  feedback: string | null;
  insightL5: string | null;
  flywheelProgress: FlywheelProgress | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface FlywheelProgress {
  [key: string]: boolean;
  curiosity: boolean;
  learning: boolean;
  building: boolean;
  sharing: boolean;
  feedback: boolean;
  compounding: boolean;
}

// 소크라테스 로그 타입
export interface SocratesLog {
  id: string;
  conceptId: string;
  whatAnswer: string | null;
  howAnswer: string | null;
  whyAnswer: string | null;
  whatIfAnswer: string | null;
  soWhatAnswer: string | null;
  createdAt: Date;
  updatedAt: Date;
  concept?: Concept;
}

// API 요청 타입
export interface CreateConceptInput {
  title: string;
  description?: string;
  definitionL5?: string;
  type?: string;
  status?: ConceptStatus;
  domain?: string;
  tags?: string[]; // 태그 이름 배열
}

export interface UpdateConceptInput extends Partial<CreateConceptInput> {}

export interface CreateTagInput {
  name: string;
  color?: string;
}

export interface UpdateTagInput {
  name?: string;
  color?: string;
}

export interface CreateRelationInput {
  fromId: string;
  toId: string;
  relationType: RelationType;
  label?: string;
}

export interface CreateDailyNoteInput {
  date: string; // ISO date string
  curiosity?: string;
  execution?: string;
  feedback?: string;
  insightL5?: string;
  flywheelProgress?: FlywheelProgress;
}

export interface UpdateDailyNoteInput extends Partial<Omit<CreateDailyNoteInput, "date">> {}

export interface CreateSocratesLogInput {
  conceptId: string;
}

export interface UpdateSocratesLogInput {
  whatAnswer?: string;
  howAnswer?: string;
  whyAnswer?: string;
  whatIfAnswer?: string;
  soWhatAnswer?: string;
}

// 플래시카드 타입
export interface Flashcard {
  id: string;
  conceptId: string | null;
  front: string;
  back: string;
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReview: Date;
  lastReview: Date | null;
  createdAt: Date;
  updatedAt: Date;
  concept?: Concept;
}

export interface CreateFlashcardInput {
  conceptId?: string;
  front: string;
  back: string;
}

export interface UpdateFlashcardInput {
  front?: string;
  back?: string;
}

// SM-2 복습 응답 (0-5 점수)
export type ReviewQuality = 0 | 1 | 2 | 3 | 4 | 5;

export interface ReviewFlashcardInput {
  quality: ReviewQuality; // 0: 완전 까먹음, 5: 완벽히 기억
}

// 일간 로그 타입 (학습 통계)
export interface DailyLog {
  id: string;
  logDate: Date;
  conceptsCreated: number;
  conceptsReviewed: number;
  relationsCreated: number;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateDailyLogInput {
  logDate: string; // ISO date string (YYYY-MM-DD)
  conceptsCreated?: number;
  conceptsReviewed?: number;
  relationsCreated?: number;
  notes?: string;
}

export interface UpdateDailyLogInput extends Partial<Omit<CreateDailyLogInput, "logDate">> {}

export type DailyLogField = "conceptsCreated" | "conceptsReviewed" | "relationsCreated";

// 통계 타입
export interface Stats {
  totalConcepts: number;
  conceptsByStatus: Record<ConceptStatus, number>;
  totalRelations: number;
  totalDailyNotes: number;
  currentStreak: number;
  longestStreak: number;
  completedSocrates: number;
  totalFlashcards?: number;
  dueFlashcards?: number;
}

// React Flow 타입
export interface GraphNode {
  id: string;
  type: "concept";
  position: { x: number; y: number };
  data: {
    label: string;
    status: ConceptStatus;
    concept: Concept;
  };
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: "relation";
  data: {
    relationType: RelationType;
    label: string | null;
  };
}

// 회고 타입
export type RetrospectiveType = "weekly" | "monthly";

export interface RetrospectiveStats {
  conceptCount: number;
  noteCount: number;
  flashcardReviews: number;
  avgFlywheelProgress: number;
}

export interface Retrospective {
  id: string;
  type: RetrospectiveType;
  periodStart: Date;
  periodEnd: Date;
  wins: string | null;
  challenges: string | null;
  learnings: string | null;
  improvements: string | null;
  nextGoals: string | null;
  gratitude: string | null;
  stats: RetrospectiveStats | null;
  mood: number | null;
  energy: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateRetrospectiveInput {
  type: RetrospectiveType;
  periodStart: string; // ISO date string
  periodEnd: string;   // ISO date string
  wins?: string;
  challenges?: string;
  learnings?: string;
  improvements?: string;
  nextGoals?: string;
  gratitude?: string;
  mood?: number;
  energy?: number;
}

export interface UpdateRetrospectiveInput {
  wins?: string;
  challenges?: string;
  learnings?: string;
  improvements?: string;
  nextGoals?: string;
  gratitude?: string;
  mood?: number;
  energy?: number;
}

// 학습 경로 타입
export interface LearningPath {
  id: string;
  title: string;
  description: string | null;
  domain: string | null;
  isAutoGen: boolean;
  conceptIds: string[];
  currentIdx: number;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
  // 조회 시 포함될 수 있는 개념 정보
  concepts?: Concept[];
}

export interface CreateLearningPathInput {
  title: string;
  description?: string;
  domain?: string;
  conceptIds: string[];
}

export interface UpdateLearningPathInput {
  title?: string;
  description?: string;
  currentIdx?: number;
  completed?: boolean;
  conceptIds?: string[];
}
