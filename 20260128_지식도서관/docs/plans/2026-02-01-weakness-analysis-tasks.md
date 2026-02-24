# 취약 영역 분석 시스템 - 세부 태스크

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**총 태스크: 42개** | **예상 소요: 약 3-4시간**

---

## Phase 1: 핵심 로직 (8 태스크)

### Task 1.1: 타입 정의
**파일:** `types/index.ts`

**Step 1:** WeaknessGrade 타입 추가
```typescript
export type WeaknessGrade = 'danger' | 'warning' | 'good'
```

**Step 2:** WeaknessBreakdown 인터페이스 추가
```typescript
export interface WeaknessBreakdown {
  lapses: { value: number; score: number }
  lowRatings: { count: number; total: number; rate: number; score: number }
  intervalShrinks: { count: number; total: number; rate: number; score: number }
}
```

**Step 3:** WeaknessResult 인터페이스 추가
```typescript
export interface WeaknessResult {
  score: number
  grade: WeaknessGrade
  breakdown: WeaknessBreakdown
}
```

**Step 4:** ConceptWeakness 인터페이스 추가
```typescript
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
```

**Step 5:** 커밋
```bash
git add types/index.ts
git commit -m "feat(types): add weakness analysis type definitions"
```

---

### Task 1.2: 상수 정의
**파일:** `lib/constants.ts`

**Step 1:** 취약도 가중치 상수 추가
```typescript
export const WEAKNESS_WEIGHTS = {
  lapses: 0.4,
  lowRatings: 0.35,
  intervalShrinks: 0.25,
} as const
```

**Step 2:** 취약도 등급 임계값 추가
```typescript
export const WEAKNESS_THRESHOLDS = {
  danger: 70,
  warning: 40,
} as const
```

**Step 3:** 취약도 등급 정보 추가
```typescript
export const WEAKNESS_GRADES = {
  danger: { label: '위험', color: '#ef4444', emoji: '🔴' },
  warning: { label: '주의', color: '#f97316', emoji: '🟠' },
  good: { label: '양호', color: '#22c55e', emoji: '🟢' },
} as const
```

**Step 4:** 커밋
```bash
git add lib/constants.ts
git commit -m "feat(constants): add weakness grade constants and thresholds"
```

---

### Task 1.3: Lapses Score 계산 함수
**파일:** `lib/weakness-calculator.ts`

**Step 1:** 파일 생성 및 import
```typescript
import type { WeaknessResult, WeaknessBreakdown, WeaknessGrade } from '@/types'
import { WEAKNESS_WEIGHTS, WEAKNESS_THRESHOLDS } from './constants'
```

**Step 2:** calculateLapsesScore 함수 구현
```typescript
export function calculateLapsesScore(lapses: number): number {
  return Math.min(lapses * 20, 100)
}
```

**Step 3:** 커밋
```bash
git add lib/weakness-calculator.ts
git commit -m "feat(weakness): add lapses score calculation"
```

---

### Task 1.4: Low Rating Score 계산 함수
**파일:** `lib/weakness-calculator.ts`

**Step 1:** ReviewForWeakness 타입 정의
```typescript
interface ReviewForWeakness {
  rating?: number | null
  quality?: number | null
  interval: number
}
```

**Step 2:** calculateLowRatingScore 함수 구현
```typescript
export function calculateLowRatingScore(
  reviews: ReviewForWeakness[]
): { count: number; total: number; rate: number; score: number } {
  const total = reviews.length
  if (total === 0) return { count: 0, total: 0, rate: 0, score: 0 }

  const lowCount = reviews.filter(r =>
    (r.rating != null && r.rating <= 2) ||
    (r.quality != null && r.quality <= 2)
  ).length

  const rate = lowCount / total
  const score = rate * 100

  return { count: lowCount, total, rate, score }
}
```

**Step 3:** 커밋
```bash
git add lib/weakness-calculator.ts
git commit -m "feat(weakness): add low rating score calculation"
```

---

### Task 1.5: Interval Shrink Score 계산 함수
**파일:** `lib/weakness-calculator.ts`

**Step 1:** calculateIntervalShrinkScore 함수 구현
```typescript
export function calculateIntervalShrinkScore(
  reviews: ReviewForWeakness[]
): { count: number; total: number; rate: number; score: number } {
  if (reviews.length <= 1) return { count: 0, total: 0, rate: 0, score: 0 }

  // 시간순 정렬 (오래된 것부터)
  const sorted = [...reviews].sort((a, b) =>
    new Date(a.reviewedAt).getTime() - new Date(b.reviewedAt).getTime()
  )

  let shrinkCount = 0
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].interval < sorted[i - 1].interval) {
      shrinkCount++
    }
  }

  const total = sorted.length - 1
  const rate = shrinkCount / total
  const score = rate * 100

  return { count: shrinkCount, total, rate, score }
}
```

**Step 2:** 커밋
```bash
git add lib/weakness-calculator.ts
git commit -m "feat(weakness): add interval shrink score calculation"
```

---

### Task 1.6: 등급 결정 함수
**파일:** `lib/weakness-calculator.ts`

**Step 1:** determineWeaknessGrade 함수 구현
```typescript
export function determineWeaknessGrade(score: number): WeaknessGrade {
  if (score >= WEAKNESS_THRESHOLDS.danger) return 'danger'
  if (score >= WEAKNESS_THRESHOLDS.warning) return 'warning'
  return 'good'
}
```

**Step 2:** 커밋
```bash
git add lib/weakness-calculator.ts
git commit -m "feat(weakness): add grade determination function"
```

---

### Task 1.7: 통합 취약도 계산 함수
**파일:** `lib/weakness-calculator.ts`

**Step 1:** calculateWeakness 메인 함수 구현
```typescript
export function calculateWeakness(
  reviews: ReviewForWeakness[],
  lapses: number = 0
): WeaknessResult {
  const lapsesScore = calculateLapsesScore(lapses)
  const lowRatings = calculateLowRatingScore(reviews)
  const intervalShrinks = calculateIntervalShrinkScore(reviews)

  const weightedScore =
    WEAKNESS_WEIGHTS.lapses * lapsesScore +
    WEAKNESS_WEIGHTS.lowRatings * lowRatings.score +
    WEAKNESS_WEIGHTS.intervalShrinks * intervalShrinks.score

  const score = Math.round(weightedScore * 10) / 10
  const grade = determineWeaknessGrade(score)

  return {
    score,
    grade,
    breakdown: {
      lapses: { value: lapses, score: lapsesScore },
      lowRatings,
      intervalShrinks,
    },
  }
}
```

**Step 2:** 커밋
```bash
git add lib/weakness-calculator.ts
git commit -m "feat(weakness): add main weakness calculation function"
```

---

### Task 1.8: 주간 플랜 생성 함수
**파일:** `lib/weakness-calculator.ts`

**Step 1:** generateWeeklyPlanConcepts 함수 구현
```typescript
export function generateWeeklyPlanConcepts(
  conceptsWithWeakness: ConceptWeakness[],
  limit: number = 5
): string[] {
  return conceptsWithWeakness
    .filter(c => c.weakness.grade !== 'good')
    .sort((a, b) => b.weakness.score - a.weakness.score)
    .slice(0, limit)
    .map(c => c.conceptId)
}
```

**Step 2:** getWeekStart 유틸 함수 구현
```typescript
export function getWeekStart(date: Date = new Date()): Date {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) // 월요일 기준
  d.setDate(diff)
  d.setHours(0, 0, 0, 0)
  return d
}
```

**Step 3:** 커밋
```bash
git add lib/weakness-calculator.ts
git commit -m "feat(weakness): add weekly plan generation functions"
```

---

## Phase 2: 데이터 모델 (4 태스크)

### Task 2.1: WeeklyPlan 모델 추가
**파일:** `prisma/schema.prisma`

**Step 1:** WeeklyPlan 모델 정의
```prisma
model WeeklyPlan {
  id          String   @id @default(cuid())
  weekStart   DateTime
  conceptIds  String   // JSON array
  completedIds String  @default("[]") // JSON array
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@unique([weekStart])
  @@index([weekStart])
}
```

**Step 2:** 커밋
```bash
git add prisma/schema.prisma
git commit -m "feat(schema): add WeeklyPlan model"
```

---

### Task 2.2: DB 마이그레이션
**파일:** 터미널

**Step 1:** Prisma DB push
```bash
npm run db:push
```

**Step 2:** Prisma Client 재생성
```bash
npm run db:generate
```

**Step 3:** 커밋
```bash
git add prisma/
git commit -m "chore(db): apply WeeklyPlan migration"
```

---

### Task 2.3: 주간 플랜 타입 정의
**파일:** `types/index.ts`

**Step 1:** WeeklyPlan 인터페이스 추가
```typescript
export interface WeeklyPlan {
  id: string
  weekStart: Date
  concepts: ConceptWeakness[]
  completedIds: string[]
  progress: {
    total: number
    completed: number
    rate: number
  }
}
```

**Step 2:** WeaknessSummary 인터페이스 추가
```typescript
export interface WeaknessSummary {
  totalConcepts: number
  dangerCount: number
  warningCount: number
  goodCount: number
  avgWeaknessScore: number
}
```

**Step 3:** 커밋
```bash
git add types/index.ts
git commit -m "feat(types): add WeeklyPlan and WeaknessSummary types"
```

---

### Task 2.4: 도메인/태그 취약도 타입
**파일:** `types/index.ts`

**Step 1:** DomainWeakness 인터페이스 추가
```typescript
export interface DomainWeakness {
  domain: string
  avgScore: number
  conceptCount: number
  grade: WeaknessGrade
}
```

**Step 2:** TagWeakness 인터페이스 추가
```typescript
export interface TagWeakness {
  tag: { id: string; name: string; color: string }
  avgScore: number
  conceptCount: number
  grade: WeaknessGrade
}
```

**Step 3:** 커밋
```bash
git add types/index.ts
git commit -m "feat(types): add domain and tag weakness types"
```

---

## Phase 3: API 구현 (8 태스크)

### Task 3.1: 취약도 분석 API - 기본 구조
**파일:** `app/api/analytics/weakness/route.ts`

**Step 1:** 파일 생성 및 기본 import
```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { calculateWeakness, determineWeaknessGrade } from '@/lib/weakness-calculator'
import type { ConceptWeakness, WeaknessSummary } from '@/types'

export const dynamic = 'force-dynamic'
```

**Step 2:** GET 함수 시그니처 작성
```typescript
export async function GET(request: NextRequest) {
  try {
    // TODO: 구현
    return NextResponse.json({})
  } catch (error) {
    console.error('Weakness analysis failed:', error)
    return NextResponse.json(
      { error: '취약도 분석에 실패했습니다.' },
      { status: 500 }
    )
  }
}
```

**Step 3:** 커밋
```bash
git add app/api/analytics/weakness/route.ts
git commit -m "feat(api): add weakness analysis route skeleton"
```

---

### Task 3.2: 개념별 취약도 계산 로직
**파일:** `app/api/analytics/weakness/route.ts`

**Step 1:** 모든 개념과 복습 기록 조회
```typescript
const concepts = await prisma.concept.findMany({
  include: {
    reviewHistory: {
      orderBy: { reviewedAt: 'desc' },
    },
    tags: { include: { tag: true } },
  },
})
```

**Step 2:** 각 개념의 취약도 계산
```typescript
const conceptsWithWeakness: ConceptWeakness[] = concepts.map(concept => {
  const reviews = concept.reviewHistory.map(r => ({
    rating: r.rating,
    quality: r.quality,
    interval: r.interval,
    reviewedAt: r.reviewedAt,
  }))

  const latestReview = concept.reviewHistory[0]
  const lapses = latestReview?.lapses || 0

  return {
    conceptId: concept.id,
    concept: {
      id: concept.id,
      title: concept.title,
      domain: concept.domain,
      status: concept.status,
    },
    weakness: calculateWeakness(reviews, lapses),
    lastReviewAt: latestReview?.reviewedAt || null,
    totalReviews: reviews.length,
  }
})
```

**Step 3:** 커밋
```bash
git add app/api/analytics/weakness/route.ts
git commit -m "feat(api): implement per-concept weakness calculation"
```

---

### Task 3.3: 요약 통계 계산 로직
**파일:** `app/api/analytics/weakness/route.ts`

**Step 1:** 등급별 카운트 및 평균 계산
```typescript
const summary: WeaknessSummary = {
  totalConcepts: conceptsWithWeakness.length,
  dangerCount: conceptsWithWeakness.filter(c => c.weakness.grade === 'danger').length,
  warningCount: conceptsWithWeakness.filter(c => c.weakness.grade === 'warning').length,
  goodCount: conceptsWithWeakness.filter(c => c.weakness.grade === 'good').length,
  avgWeaknessScore: conceptsWithWeakness.length > 0
    ? Math.round(
        conceptsWithWeakness.reduce((sum, c) => sum + c.weakness.score, 0) /
        conceptsWithWeakness.length * 10
      ) / 10
    : 0,
}
```

**Step 2:** 커밋
```bash
git add app/api/analytics/weakness/route.ts
git commit -m "feat(api): add weakness summary statistics"
```

---

### Task 3.4: 도메인/태그별 집계 로직
**파일:** `app/api/analytics/weakness/route.ts`

**Step 1:** 도메인별 집계
```typescript
const domainMap = new Map<string, number[]>()
conceptsWithWeakness.forEach(c => {
  const domain = c.concept.domain || '미분류'
  if (!domainMap.has(domain)) domainMap.set(domain, [])
  domainMap.get(domain)!.push(c.weakness.score)
})

const byDomain = Array.from(domainMap.entries()).map(([domain, scores]) => ({
  domain,
  avgScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length * 10) / 10,
  conceptCount: scores.length,
  grade: determineWeaknessGrade(scores.reduce((a, b) => a + b, 0) / scores.length),
}))
```

**Step 2:** 태그별 집계 (유사한 로직)

**Step 3:** 커밋
```bash
git add app/api/analytics/weakness/route.ts
git commit -m "feat(api): add domain and tag weakness aggregation"
```

---

### Task 3.5: 최종 응답 구성
**파일:** `app/api/analytics/weakness/route.ts`

**Step 1:** 상위 취약 개념 추출 및 응답
```typescript
const topWeakConcepts = conceptsWithWeakness
  .filter(c => c.weakness.grade !== 'good')
  .sort((a, b) => b.weakness.score - a.weakness.score)
  .slice(0, 10)

return NextResponse.json({
  summary,
  topWeakConcepts,
  byDomain: byDomain.sort((a, b) => b.avgScore - a.avgScore),
  byTag: byTag.sort((a, b) => b.avgScore - a.avgScore),
  allConcepts: conceptsWithWeakness,
})
```

**Step 2:** 커밋
```bash
git add app/api/analytics/weakness/route.ts
git commit -m "feat(api): complete weakness analysis endpoint"
```

---

### Task 3.6: 개념별 취약도 API
**파일:** `app/api/concepts/[id]/weakness/route.ts`

**Step 1:** 파일 생성 및 기본 구조
```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { calculateWeakness } from '@/lib/weakness-calculator'

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // 구현
}
```

**Step 2:** 개념 조회 및 취약도 계산
```typescript
const concept = await prisma.concept.findUnique({
  where: { id: params.id },
  include: {
    reviewHistory: { orderBy: { reviewedAt: 'desc' } },
  },
})

if (!concept) {
  return NextResponse.json({ error: '개념을 찾을 수 없습니다.' }, { status: 404 })
}

const reviews = concept.reviewHistory.map(r => ({
  rating: r.rating,
  quality: r.quality,
  interval: r.interval,
  reviewedAt: r.reviewedAt,
}))

const lapses = concept.reviewHistory[0]?.lapses || 0
const weakness = calculateWeakness(reviews, lapses)

return NextResponse.json({
  conceptId: params.id,
  ...weakness,
})
```

**Step 3:** 커밋
```bash
git add app/api/concepts/[id]/weakness/route.ts
git commit -m "feat(api): add per-concept weakness endpoint"
```

---

### Task 3.7: 주간 플랜 조회 API
**파일:** `app/api/analytics/weekly-plan/route.ts`

**Step 1:** 파일 생성 및 GET 구현
```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getWeekStart, generateWeeklyPlanConcepts, calculateWeakness } from '@/lib/weakness-calculator'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const weekStart = getWeekStart()

    // 기존 플랜 조회
    let plan = await prisma.weeklyPlan.findUnique({
      where: { weekStart },
    })

    // 없으면 새로 생성
    if (!plan) {
      // 취약 개념 계산 후 플랜 생성
      const concepts = await prisma.concept.findMany({
        include: { reviewHistory: { orderBy: { reviewedAt: 'desc' } } },
      })

      const conceptsWithWeakness = concepts.map(c => {
        const reviews = c.reviewHistory.map(r => ({
          rating: r.rating,
          quality: r.quality,
          interval: r.interval,
          reviewedAt: r.reviewedAt,
        }))
        const lapses = c.reviewHistory[0]?.lapses || 0
        return {
          conceptId: c.id,
          concept: { id: c.id, title: c.title, domain: c.domain, status: c.status },
          weakness: calculateWeakness(reviews, lapses),
          lastReviewAt: c.reviewHistory[0]?.reviewedAt || null,
          totalReviews: reviews.length,
        }
      })

      const conceptIds = generateWeeklyPlanConcepts(conceptsWithWeakness)

      plan = await prisma.weeklyPlan.create({
        data: {
          weekStart,
          conceptIds: JSON.stringify(conceptIds),
          completedIds: '[]',
        },
      })
    }

    // 개념 상세 조회
    const conceptIds = JSON.parse(plan.conceptIds) as string[]
    const completedIds = JSON.parse(plan.completedIds) as string[]

    const planConcepts = await prisma.concept.findMany({
      where: { id: { in: conceptIds } },
    })

    return NextResponse.json({
      id: plan.id,
      weekStart: plan.weekStart,
      concepts: planConcepts,
      completedIds,
      progress: {
        total: conceptIds.length,
        completed: completedIds.length,
        rate: conceptIds.length > 0 ? completedIds.length / conceptIds.length : 0,
      },
    })
  } catch (error) {
    console.error('Weekly plan failed:', error)
    return NextResponse.json({ error: '주간 플랜 조회에 실패했습니다.' }, { status: 500 })
  }
}
```

**Step 2:** 커밋
```bash
git add app/api/analytics/weekly-plan/route.ts
git commit -m "feat(api): add weekly plan GET endpoint"
```

---

### Task 3.8: 주간 플랜 완료 API
**파일:** `app/api/analytics/weekly-plan/complete/route.ts`

**Step 1:** 파일 생성 및 POST 구현
```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getWeekStart } from '@/lib/weakness-calculator'

export async function POST(request: NextRequest) {
  try {
    const { conceptId } = await request.json()
    const weekStart = getWeekStart()

    const plan = await prisma.weeklyPlan.findUnique({
      where: { weekStart },
    })

    if (!plan) {
      return NextResponse.json({ error: '플랜을 찾을 수 없습니다.' }, { status: 404 })
    }

    const completedIds = JSON.parse(plan.completedIds) as string[]
    if (!completedIds.includes(conceptId)) {
      completedIds.push(conceptId)
    }

    await prisma.weeklyPlan.update({
      where: { weekStart },
      data: { completedIds: JSON.stringify(completedIds) },
    })

    const conceptIds = JSON.parse(plan.conceptIds) as string[]

    return NextResponse.json({
      success: true,
      progress: {
        total: conceptIds.length,
        completed: completedIds.length,
        rate: conceptIds.length > 0 ? completedIds.length / conceptIds.length : 0,
      },
    })
  } catch (error) {
    console.error('Complete failed:', error)
    return NextResponse.json({ error: '완료 처리에 실패했습니다.' }, { status: 500 })
  }
}
```

**Step 2:** 커밋
```bash
git add app/api/analytics/weekly-plan/complete/route.ts
git commit -m "feat(api): add weekly plan completion endpoint"
```

---

## Phase 4: 훅 구현 (4 태스크)

### Task 4.1: useWeaknessAnalysis 훅
**파일:** `hooks/use-weakness.ts`

**Step 1:** 파일 생성 및 기본 훅
```typescript
"use client"

import { useQuery } from '@tanstack/react-query'
import type { ConceptWeakness, WeaknessSummary, DomainWeakness, TagWeakness } from '@/types'

interface WeaknessAnalysisResponse {
  summary: WeaknessSummary
  topWeakConcepts: ConceptWeakness[]
  byDomain: DomainWeakness[]
  byTag: TagWeakness[]
  allConcepts: ConceptWeakness[]
}

export function useWeaknessAnalysis() {
  return useQuery<WeaknessAnalysisResponse>({
    queryKey: ['weakness-analysis'],
    queryFn: async () => {
      const res = await fetch('/api/analytics/weakness')
      if (!res.ok) throw new Error('취약도 분석에 실패했습니다.')
      return res.json()
    },
  })
}
```

**Step 2:** 커밋
```bash
git add hooks/use-weakness.ts
git commit -m "feat(hooks): add useWeaknessAnalysis hook"
```

---

### Task 4.2: useConceptWeakness 훅
**파일:** `hooks/use-weakness.ts`

**Step 1:** 개별 개념 취약도 훅 추가
```typescript
export function useConceptWeakness(conceptId: string) {
  return useQuery({
    queryKey: ['concept-weakness', conceptId],
    queryFn: async () => {
      const res = await fetch(`/api/concepts/${conceptId}/weakness`)
      if (!res.ok) throw new Error('취약도 조회에 실패했습니다.')
      return res.json()
    },
    enabled: !!conceptId,
  })
}
```

**Step 2:** 커밋
```bash
git add hooks/use-weakness.ts
git commit -m "feat(hooks): add useConceptWeakness hook"
```

---

### Task 4.3: useWeeklyPlan 훅
**파일:** `hooks/use-weakness.ts`

**Step 1:** 주간 플랜 조회 훅 추가
```typescript
export function useWeeklyPlan() {
  return useQuery({
    queryKey: ['weekly-plan'],
    queryFn: async () => {
      const res = await fetch('/api/analytics/weekly-plan')
      if (!res.ok) throw new Error('주간 플랜 조회에 실패했습니다.')
      return res.json()
    },
  })
}
```

**Step 2:** 커밋
```bash
git add hooks/use-weakness.ts
git commit -m "feat(hooks): add useWeeklyPlan hook"
```

---

### Task 4.4: useCompleteWeeklyPlan 훅
**파일:** `hooks/use-weakness.ts`

**Step 1:** 완료 처리 뮤테이션 훅 추가
```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query'

export function useCompleteWeeklyPlan() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (conceptId: string) => {
      const res = await fetch('/api/analytics/weekly-plan/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conceptId }),
      })
      if (!res.ok) throw new Error('완료 처리에 실패했습니다.')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['weekly-plan'] })
    },
  })
}
```

**Step 2:** 커밋
```bash
git add hooks/use-weakness.ts
git commit -m "feat(hooks): add useCompleteWeeklyPlan mutation hook"
```

---

## Phase 5: UI 컴포넌트 (14 태스크)

### Task 5.1: 취약도 배지 컴포넌트
**파일:** `components/analytics/weakness-badge.tsx`

**Step 1:** 파일 생성 및 기본 구조
```typescript
"use client"

import { cn } from '@/lib/utils'
import { WEAKNESS_GRADES } from '@/lib/constants'
import type { WeaknessGrade } from '@/types'

interface WeaknessBadgeProps {
  score: number
  grade: WeaknessGrade
  showScore?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function WeaknessBadge({ score, grade, showScore = true, size = 'md' }: WeaknessBadgeProps) {
  const gradeInfo = WEAKNESS_GRADES[grade]

  const sizeClasses = {
    sm: 'text-xs px-1.5 py-0.5',
    md: 'text-sm px-2 py-1',
    lg: 'text-base px-3 py-1.5',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full font-medium',
        sizeClasses[size]
      )}
      style={{ backgroundColor: gradeInfo.color + '20', color: gradeInfo.color }}
    >
      <span>{gradeInfo.emoji}</span>
      {showScore && <span>{score}점</span>}
    </span>
  )
}
```

**Step 2:** 커밋
```bash
git add components/analytics/weakness-badge.tsx
git commit -m "feat(ui): add WeaknessBadge component"
```

---

### Task 5.2: 취약도 breakdown 카드
**파일:** `components/analytics/weakness-breakdown.tsx`

**Step 1:** 상세 breakdown 표시 컴포넌트
```typescript
"use client"

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import type { WeaknessBreakdown } from '@/types'

interface WeaknessBreakdownCardProps {
  breakdown: WeaknessBreakdown
}

export function WeaknessBreakdownCard({ breakdown }: WeaknessBreakdownCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">취약도 상세</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span>망각 횟수 ({breakdown.lapses.value}회)</span>
            <span>{breakdown.lapses.score.toFixed(0)}점</span>
          </div>
          <Progress value={breakdown.lapses.score} className="h-2" />
        </div>
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span>낮은 평가 ({breakdown.lowRatings.count}/{breakdown.lowRatings.total})</span>
            <span>{breakdown.lowRatings.score.toFixed(0)}점</span>
          </div>
          <Progress value={breakdown.lowRatings.score} className="h-2" />
        </div>
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span>간격 단축 ({breakdown.intervalShrinks.count}/{breakdown.intervalShrinks.total})</span>
            <span>{breakdown.intervalShrinks.score.toFixed(0)}점</span>
          </div>
          <Progress value={breakdown.intervalShrinks.score} className="h-2" />
        </div>
      </CardContent>
    </Card>
  )
}
```

**Step 2:** 커밋
```bash
git add components/analytics/weakness-breakdown.tsx
git commit -m "feat(ui): add WeaknessBreakdownCard component"
```

---

### Task 5.3: 대시보드 요약 카드
**파일:** `components/dashboard/weakness-summary-card.tsx`

**Step 1:** 요약 카드 컴포넌트
```typescript
"use client"

import Link from 'next/link'
import { ArrowRight, AlertTriangle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { WeaknessBadge } from '@/components/analytics/weakness-badge'
import { useWeaknessAnalysis } from '@/hooks/use-weakness'
import { WEAKNESS_GRADES } from '@/lib/constants'

export function WeaknessSummaryCard() {
  const { data, isLoading } = useWeaknessAnalysis()

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            취약 영역
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-muted rounded w-3/4" />
            <div className="h-4 bg-muted rounded w-1/2" />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!data) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5" />
          취약 영역
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 등급별 카운트 */}
        <div className="flex gap-4">
          <div className="flex items-center gap-1">
            <span>{WEAKNESS_GRADES.danger.emoji}</span>
            <span className="font-semibold">{data.summary.dangerCount}</span>
          </div>
          <div className="flex items-center gap-1">
            <span>{WEAKNESS_GRADES.warning.emoji}</span>
            <span className="font-semibold">{data.summary.warningCount}</span>
          </div>
          <div className="flex items-center gap-1">
            <span>{WEAKNESS_GRADES.good.emoji}</span>
            <span className="font-semibold">{data.summary.goodCount}</span>
          </div>
        </div>

        {/* 상위 취약 개념 */}
        {data.topWeakConcepts.length > 0 && (
          <div>
            <p className="text-sm text-muted-foreground mb-2">이번 주 집중 공략:</p>
            <ul className="space-y-1">
              {data.topWeakConcepts.slice(0, 3).map(c => (
                <li key={c.conceptId} className="flex items-center justify-between text-sm">
                  <span>{c.concept.title}</span>
                  <WeaknessBadge score={c.weakness.score} grade={c.weakness.grade} size="sm" />
                </li>
              ))}
            </ul>
          </div>
        )}

        <Link href="/analytics/weakness">
          <Button variant="ghost" size="sm" className="w-full">
            상세 분석 보기 <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  )
}
```

**Step 2:** 커밋
```bash
git add components/dashboard/weakness-summary-card.tsx
git commit -m "feat(ui): add WeaknessSummaryCard for dashboard"
```

---

### Task 5.4: 주간 플랜 카드
**파일:** `components/dashboard/weekly-plan-card.tsx`

**Step 1:** 주간 플랜 카드 컴포넌트
```typescript
"use client"

import Link from 'next/link'
import { Calendar, CheckCircle2, Circle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useWeeklyPlan, useCompleteWeeklyPlan } from '@/hooks/use-weakness'

export function WeeklyPlanCard() {
  const { data: plan, isLoading } = useWeeklyPlan()
  const completeMutation = useCompleteWeeklyPlan()

  if (isLoading || !plan) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            이번 주 학습 플랜
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-muted rounded w-full" />
            <div className="h-4 bg-muted rounded w-3/4" />
          </div>
        </CardContent>
      </Card>
    )
  }

  const handleComplete = (conceptId: string) => {
    completeMutation.mutate(conceptId)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          이번 주 학습 플랜
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 진행률 */}
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span>{plan.progress.completed}/{plan.progress.total} 완료</span>
            <span>{Math.round(plan.progress.rate * 100)}%</span>
          </div>
          <Progress value={plan.progress.rate * 100} />
        </div>

        {/* 개념 목록 */}
        <ul className="space-y-2">
          {plan.concepts.map((concept: any) => {
            const isCompleted = plan.completedIds.includes(concept.id)
            return (
              <li key={concept.id} className="flex items-center gap-2">
                <button
                  onClick={() => !isCompleted && handleComplete(concept.id)}
                  disabled={isCompleted || completeMutation.isPending}
                  className="flex-shrink-0"
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                  ) : (
                    <Circle className="h-5 w-5 text-muted-foreground hover:text-primary" />
                  )}
                </button>
                <Link
                  href={`/concepts/${concept.id}`}
                  className={`text-sm hover:underline ${isCompleted ? 'line-through text-muted-foreground' : ''}`}
                >
                  {concept.title}
                </Link>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
```

**Step 2:** 커밋
```bash
git add components/dashboard/weekly-plan-card.tsx
git commit -m "feat(ui): add WeeklyPlanCard component"
```

---

### Task 5.5: 취약 개념 테이블 컴포넌트
**파일:** `components/analytics/weakness-table.tsx`

**Step 1:** 테이블 컴포넌트 생성
```typescript
"use client"

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpDown } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { WeaknessBadge } from './weakness-badge'
import { CONCEPT_STATUS } from '@/lib/constants'
import type { ConceptWeakness, WeaknessGrade } from '@/types'

interface WeaknessTableProps {
  concepts: ConceptWeakness[]
  filterGrade?: WeaknessGrade | 'all'
}

export function WeaknessTable({ concepts, filterGrade = 'all' }: WeaknessTableProps) {
  const [sortField, setSortField] = useState<'score' | 'title'>('score')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const filtered = filterGrade === 'all'
    ? concepts
    : concepts.filter(c => c.weakness.grade === filterGrade)

  const sorted = [...filtered].sort((a, b) => {
    if (sortField === 'score') {
      return sortDir === 'desc'
        ? b.weakness.score - a.weakness.score
        : a.weakness.score - b.weakness.score
    }
    return sortDir === 'desc'
      ? b.concept.title.localeCompare(a.concept.title)
      : a.concept.title.localeCompare(b.concept.title)
  })

  const toggleSort = (field: 'score' | 'title') => {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>
            <Button variant="ghost" size="sm" onClick={() => toggleSort('title')}>
              제목 <ArrowUpDown className="ml-1 h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>
            <Button variant="ghost" size="sm" onClick={() => toggleSort('score')}>
              취약도 <ArrowUpDown className="ml-1 h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>상태</TableHead>
          <TableHead>도메인</TableHead>
          <TableHead>복습 횟수</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.map(c => (
          <TableRow key={c.conceptId}>
            <TableCell>
              <Link href={`/concepts/${c.conceptId}`} className="hover:underline font-medium">
                {c.concept.title}
              </Link>
            </TableCell>
            <TableCell>
              <WeaknessBadge score={c.weakness.score} grade={c.weakness.grade} />
            </TableCell>
            <TableCell>
              {CONCEPT_STATUS[c.concept.status as keyof typeof CONCEPT_STATUS]?.emoji}
            </TableCell>
            <TableCell>{c.concept.domain || '-'}</TableCell>
            <TableCell>{c.totalReviews}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
```

**Step 2:** 커밋
```bash
git add components/analytics/weakness-table.tsx
git commit -m "feat(ui): add WeaknessTable component"
```

---

### Task 5.6: 등급 필터 버튼
**파일:** `components/analytics/grade-filter.tsx`

**Step 1:** 필터 버튼 컴포넌트
```typescript
"use client"

import { Button } from '@/components/ui/button'
import { WEAKNESS_GRADES } from '@/lib/constants'
import type { WeaknessGrade } from '@/types'

interface GradeFilterProps {
  value: WeaknessGrade | 'all'
  onChange: (grade: WeaknessGrade | 'all') => void
  counts: { danger: number; warning: number; good: number }
}

export function GradeFilter({ value, onChange, counts }: GradeFilterProps) {
  return (
    <div className="flex gap-2">
      <Button
        variant={value === 'all' ? 'default' : 'outline'}
        size="sm"
        onClick={() => onChange('all')}
      >
        전체
      </Button>
      {(Object.keys(WEAKNESS_GRADES) as WeaknessGrade[]).map(grade => (
        <Button
          key={grade}
          variant={value === grade ? 'default' : 'outline'}
          size="sm"
          onClick={() => onChange(grade)}
        >
          {WEAKNESS_GRADES[grade].emoji} {counts[grade]}
        </Button>
      ))}
    </div>
  )
}
```

**Step 2:** 커밋
```bash
git add components/analytics/grade-filter.tsx
git commit -m "feat(ui): add GradeFilter component"
```

---

### Task 5.7: 도메인 차트 컴포넌트
**파일:** `components/analytics/domain-chart.tsx`

**Step 1:** 차트 패키지 설치 확인
```bash
npm install recharts
```

**Step 2:** 도메인별 막대 차트
```typescript
"use client"

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { WEAKNESS_GRADES } from '@/lib/constants'
import type { DomainWeakness } from '@/types'

interface DomainChartProps {
  data: DomainWeakness[]
}

export function DomainChart({ data }: DomainChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">도메인별 취약도</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data} layout="vertical">
            <XAxis type="number" domain={[0, 100]} />
            <YAxis type="category" dataKey="domain" width={100} />
            <Tooltip
              formatter={(value: number) => [`${value.toFixed(1)}점`, '평균 취약도']}
            />
            <Bar dataKey="avgScore">
              {data.map((entry, index) => (
                <Cell key={index} fill={WEAKNESS_GRADES[entry.grade].color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
```

**Step 3:** 커밋
```bash
git add components/analytics/domain-chart.tsx
git commit -m "feat(ui): add DomainChart component"
```

---

### Task 5.8: 태그 차트 컴포넌트
**파일:** `components/analytics/tag-chart.tsx`

**Step 1:** 태그별 막대 차트 (도메인 차트와 유사)
```typescript
"use client"

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { WEAKNESS_GRADES } from '@/lib/constants'
import type { TagWeakness } from '@/types'

interface TagChartProps {
  data: TagWeakness[]
}

export function TagChart({ data }: TagChartProps) {
  const chartData = data.map(t => ({
    name: t.tag.name,
    avgScore: t.avgScore,
    grade: t.grade,
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">태그별 취약도</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData} layout="vertical">
            <XAxis type="number" domain={[0, 100]} />
            <YAxis type="category" dataKey="name" width={80} />
            <Tooltip
              formatter={(value: number) => [`${value.toFixed(1)}점`, '평균 취약도']}
            />
            <Bar dataKey="avgScore">
              {chartData.map((entry, index) => (
                <Cell key={index} fill={WEAKNESS_GRADES[entry.grade].color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
```

**Step 2:** 커밋
```bash
git add components/analytics/tag-chart.tsx
git commit -m "feat(ui): add TagChart component"
```

---

### Task 5.9: 요약 통계 카드
**파일:** `components/analytics/summary-stats.tsx`

**Step 1:** 전체 통계 카드
```typescript
"use client"

import { Card, CardContent } from '@/components/ui/card'
import { WEAKNESS_GRADES } from '@/lib/constants'
import type { WeaknessSummary } from '@/types'

interface SummaryStatsProps {
  summary: WeaknessSummary
}

export function SummaryStats({ summary }: SummaryStatsProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      <Card>
        <CardContent className="pt-6">
          <div className="text-2xl font-bold">{summary.totalConcepts}</div>
          <p className="text-sm text-muted-foreground">전체 개념</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <div className="text-2xl font-bold" style={{ color: WEAKNESS_GRADES.danger.color }}>
            {summary.dangerCount}
          </div>
          <p className="text-sm text-muted-foreground">{WEAKNESS_GRADES.danger.emoji} 위험</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <div className="text-2xl font-bold" style={{ color: WEAKNESS_GRADES.warning.color }}>
            {summary.warningCount}
          </div>
          <p className="text-sm text-muted-foreground">{WEAKNESS_GRADES.warning.emoji} 주의</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <div className="text-2xl font-bold" style={{ color: WEAKNESS_GRADES.good.color }}>
            {summary.goodCount}
          </div>
          <p className="text-sm text-muted-foreground">{WEAKNESS_GRADES.good.emoji} 양호</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <div className="text-2xl font-bold">{summary.avgWeaknessScore}</div>
          <p className="text-sm text-muted-foreground">평균 취약도</p>
        </CardContent>
      </Card>
    </div>
  )
}
```

**Step 2:** 커밋
```bash
git add components/analytics/summary-stats.tsx
git commit -m "feat(ui): add SummaryStats component"
```

---

### Task 5.10: 분석 페이지 레이아웃
**파일:** `app/analytics/weakness/page.tsx`

**Step 1:** 페이지 기본 구조
```typescript
"use client"

import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { SummaryStats } from '@/components/analytics/summary-stats'
import { GradeFilter } from '@/components/analytics/grade-filter'
import { WeaknessTable } from '@/components/analytics/weakness-table'
import { DomainChart } from '@/components/analytics/domain-chart'
import { TagChart } from '@/components/analytics/tag-chart'
import { WeeklyPlanCard } from '@/components/dashboard/weekly-plan-card'
import { useWeaknessAnalysis } from '@/hooks/use-weakness'
import type { WeaknessGrade } from '@/types'

export default function WeaknessAnalysisPage() {
  const { data, isLoading, error } = useWeaknessAnalysis()
  const [filterGrade, setFilterGrade] = useState<WeaknessGrade | 'all'>('all')

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <AlertTriangle className="h-8 w-8" />
          취약 영역 분석
        </h1>
        <div className="animate-pulse space-y-4">
          <div className="h-24 bg-muted rounded" />
          <div className="h-64 bg-muted rounded" />
        </div>
      </div>
    )
  }

  if (error || !data) {
    return <div className="text-red-500">데이터를 불러오는데 실패했습니다.</div>
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <AlertTriangle className="h-8 w-8" />
        취약 영역 분석
      </h1>

      {/* 요약 통계 */}
      <SummaryStats summary={data.summary} />

      {/* 주간 플랜 */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <WeeklyPlanCard />
        </div>
      </div>

      {/* 차트 */}
      <div className="grid md:grid-cols-2 gap-6">
        <DomainChart data={data.byDomain} />
        <TagChart data={data.byTag} />
      </div>

      {/* 필터 */}
      <GradeFilter
        value={filterGrade}
        onChange={setFilterGrade}
        counts={{
          danger: data.summary.dangerCount,
          warning: data.summary.warningCount,
          good: data.summary.goodCount,
        }}
      />

      {/* 테이블 */}
      <WeaknessTable concepts={data.allConcepts} filterGrade={filterGrade} />
    </div>
  )
}
```

**Step 2:** 커밋
```bash
git add app/analytics/weakness/page.tsx
git commit -m "feat(page): add weakness analysis page"
```

---

### Task 5.11: 개념 상세 페이지에 배지 추가
**파일:** `app/concepts/[id]/page.tsx`

**Step 1:** useConceptWeakness 훅 import 및 사용
```typescript
import { useConceptWeakness } from '@/hooks/use-weakness'
import { WeaknessBadge } from '@/components/analytics/weakness-badge'

// 컴포넌트 내부
const { data: weakness } = useConceptWeakness(id)
```

**Step 2:** 헤더에 배지 표시
```typescript
{weakness && (
  <WeaknessBadge score={weakness.score} grade={weakness.grade} />
)}
```

**Step 3:** 커밋
```bash
git add app/concepts/[id]/page.tsx
git commit -m "feat(page): add weakness badge to concept detail"
```

---

### Task 5.12: 대시보드에 카드 추가
**파일:** `app/page.tsx` (또는 대시보드 페이지)

**Step 1:** WeaknessSummaryCard import 및 추가
```typescript
import { WeaknessSummaryCard } from '@/components/dashboard/weakness-summary-card'
import { WeeklyPlanCard } from '@/components/dashboard/weekly-plan-card'

// 적절한 위치에 추가
<WeaknessSummaryCard />
<WeeklyPlanCard />
```

**Step 2:** 커밋
```bash
git add app/page.tsx
git commit -m "feat(dashboard): add weakness summary and weekly plan cards"
```

---

### Task 5.13: 사이드바 네비게이션 추가
**파일:** `components/layout/sidebar.tsx`

**Step 1:** 취약 영역 분석 링크 추가
```typescript
{ href: '/analytics/weakness', label: '취약 영역', icon: AlertTriangle }
```

**Step 2:** 커밋
```bash
git add components/layout/sidebar.tsx
git commit -m "feat(nav): add weakness analysis to sidebar"
```

---

### Task 5.14: 명령 팔레트에 단축키 추가
**파일:** `components/command/command-palette.tsx`

**Step 1:** G + A 단축키 추가 (취약 영역 분석)
```typescript
// NAVIGATION_COMMANDS에 추가
{ id: 'analytics', label: '취약 영역 분석', icon: AlertTriangle, href: '/analytics/weakness' }

// 전역 단축키에 추가
// G + A: 취약 영역 분석
```

**Step 2:** 커밋
```bash
git add components/command/command-palette.tsx
git commit -m "feat(command): add weakness analysis shortcut G+A"
```

---

## Phase 6: 마무리 (4 태스크)

### Task 6.1: 컴포넌트 index 파일
**파일:** `components/analytics/index.ts`

**Step 1:** 모든 컴포넌트 export
```typescript
export { WeaknessBadge } from './weakness-badge'
export { WeaknessBreakdownCard } from './weakness-breakdown'
export { WeaknessTable } from './weakness-table'
export { GradeFilter } from './grade-filter'
export { DomainChart } from './domain-chart'
export { TagChart } from './tag-chart'
export { SummaryStats } from './summary-stats'
```

**Step 2:** 커밋
```bash
git add components/analytics/index.ts
git commit -m "chore: add analytics components barrel export"
```

---

### Task 6.2: 린트 검사
**파일:** 터미널

**Step 1:** ESLint 실행
```bash
npm run lint
```

**Step 2:** 에러 수정 (있으면)

**Step 3:** 커밋 (수정 사항 있으면)
```bash
git add .
git commit -m "fix: resolve lint errors"
```

---

### Task 6.3: 빌드 테스트
**파일:** 터미널

**Step 1:** 빌드 실행
```bash
npm run build
```

**Step 2:** 빌드 에러 수정 (있으면)

**Step 3:** 커밋 (수정 사항 있으면)
```bash
git add .
git commit -m "fix: resolve build errors"
```

---

### Task 6.4: 문서 업데이트
**파일:** `docs/features.md`

**Step 1:** 취약 영역 분석 기능 추가
```markdown
### 25. 취약 영역 분석
- 망각 횟수, 낮은 평가, 간격 단축 기반 취약도 점수
- 도메인/태그별 집계 차트
- 이번 주 학습 플랜 자동 생성
- 개념별 취약도 배지
```

**Step 2:** 단축키 표에 추가
```markdown
| `G A` | 취약 영역 분석으로 이동 |
```

**Step 3:** 커밋
```bash
git add docs/features.md
git commit -m "docs: add weakness analysis feature documentation"
```

---

## 총 태스크 요약

| Phase | 태스크 수 | 설명 |
|-------|----------|------|
| Phase 1 | 8 | 핵심 로직 (계산 함수) |
| Phase 2 | 4 | 데이터 모델 |
| Phase 3 | 8 | API 구현 |
| Phase 4 | 4 | 훅 구현 |
| Phase 5 | 14 | UI 컴포넌트 |
| Phase 6 | 4 | 마무리 |
| **합계** | **42** | |

---

**구현 준비 완료!**
