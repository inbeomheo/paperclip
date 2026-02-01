# 취약 영역 분석 시스템 설계

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 학습자의 취약 개념을 자동 식별하고 주간 학습 플랜을 추천하는 분석 시스템 구축

**Architecture:** 복습 기록 기반 취약도 점수 계산 → 대시보드/전용 페이지/개념별 표시 → 주간 학습 플랜 자동 생성

**Tech Stack:** Next.js 14, Prisma, TanStack Query, Recharts (차트), date-fns

---

## 1. 핵심 지표 설계

### 1.1 취약도 점수 (Weakness Score)

학습자가 어려워하는 개념을 수치화하여 0-100점으로 표현합니다.

```
weaknessScore = (0.4 × lapsesScore) + (0.35 × lowRatingScore) + (0.25 × intervalShrinkScore)
```

| 지표 | 설명 | 계산 방법 | 가중치 |
|------|------|-----------|--------|
| **lapsesScore** | 망각 횟수 | `min(lapses × 20, 100)` | 40% |
| **lowRatingScore** | 낮은 평가 비율 | `(Again+Hard 횟수 / 전체 복습) × 100` | 35% |
| **intervalShrinkScore** | 간격 단축 빈도 | `(단축된 복습 / 전체 복습) × 100` | 25% |

### 1.2 취약 등급

| 등급 | 점수 범위 | 색상 | 설명 |
|------|-----------|------|------|
| 위험 | 70-100 | 🔴 빨강 | 즉시 집중 복습 필요 |
| 주의 | 40-69 | 🟠 주황 | 이번 주 복습 권장 |
| 양호 | 0-39 | 🟢 초록 | 정상 복습 일정 유지 |

### 1.3 도메인/태그별 취약도

개별 개념뿐 아니라 도메인과 태그 단위로도 취약도를 집계합니다.

```
domainWeakness = avg(해당 도메인 개념들의 weaknessScore)
tagWeakness = avg(해당 태그 개념들의 weaknessScore)
```

---

## 2. 데이터 모델

### 2.1 계산된 취약도 캐시 (선택적)

실시간 계산도 가능하지만, 성능을 위해 일일 배치로 캐시할 수 있습니다.

```prisma
// prisma/schema.prisma에 추가 (선택적)
model ConceptWeakness {
  id              String   @id @default(cuid())
  conceptId       String   @unique
  weaknessScore   Float    // 0-100
  lapses          Int
  lowRatingCount  Int
  totalReviews    Int
  intervalShrinks Int
  grade           String   // danger, warning, good
  calculatedAt    DateTime @default(now())

  concept         Concept  @relation(fields: [conceptId], references: [id], onDelete: Cascade)

  @@index([weaknessScore])
  @@index([grade])
}
```

### 2.2 주간 학습 플랜

```prisma
model WeeklyPlan {
  id          String   @id @default(cuid())
  weekStart   DateTime // 주 시작일 (월요일)
  conceptIds  String   // JSON array of concept IDs
  completed   String   // JSON array of completed concept IDs
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@unique([weekStart])
  @@index([weekStart])
}
```

---

## 3. API 설계

### 3.1 취약도 분석 API

**GET /api/analytics/weakness**

전체 취약 영역 분석 데이터를 반환합니다.

```typescript
// 응답 예시
{
  summary: {
    totalConcepts: 150,
    dangerCount: 5,
    warningCount: 12,
    goodCount: 133,
    avgWeaknessScore: 28.5
  },
  topWeakConcepts: [
    { id, title, weaknessScore, grade, lapses, lowRatingRate },
    ...
  ],
  byDomain: [
    { domain: "프로그래밍", avgScore: 35.2, conceptCount: 20 },
    ...
  ],
  byTag: [
    { tag: "알고리즘", avgScore: 42.1, conceptCount: 8 },
    ...
  ],
  trend: {
    thisWeek: 32.5,
    lastWeek: 38.2,
    change: -5.7  // 개선됨
  }
}
```

### 3.2 개념별 취약도 API

**GET /api/concepts/[id]/weakness**

특정 개념의 상세 취약도 분석을 반환합니다.

```typescript
{
  conceptId: "...",
  weaknessScore: 65,
  grade: "warning",
  breakdown: {
    lapses: { value: 3, score: 60 },
    lowRatings: { count: 4, total: 10, rate: 0.4, score: 40 },
    intervalShrinks: { count: 2, total: 8, rate: 0.25, score: 25 }
  },
  history: [
    { date: "2026-01-28", score: 70 },
    { date: "2026-01-21", score: 65 },
    ...
  ],
  recommendation: "이번 주 집중 복습 대상입니다. 5살 정의를 다시 작성해보세요."
}
```

### 3.3 주간 학습 플랜 API

**GET /api/analytics/weekly-plan**

이번 주 학습 플랜을 반환합니다 (없으면 자동 생성).

```typescript
{
  weekStart: "2026-01-27",
  concepts: [
    { id, title, weaknessScore, grade, domain, estimatedTime: "5분" },
    ...
  ],
  progress: {
    total: 5,
    completed: 2,
    rate: 0.4
  }
}
```

**POST /api/analytics/weekly-plan/complete**

개념 완료 표시.

```typescript
// 요청
{ conceptId: "..." }

// 응답
{ success: true, progress: { total: 5, completed: 3, rate: 0.6 } }
```

---

## 4. UI 컴포넌트

### 4.1 대시보드 취약 영역 카드

`components/dashboard/weakness-summary-card.tsx`

```
┌─────────────────────────────────────────┐
│ 📊 취약 영역 요약                        │
├─────────────────────────────────────────┤
│                                         │
│  🔴 5개  🟠 12개  🟢 133개              │
│                                         │
│  이번 주 집중 공략:                      │
│  • React Hooks (72점)                   │
│  • TypeScript 제네릭 (68점)             │
│  • 디자인 패턴 (65점)                   │
│                                         │
│  [상세 분석 보기 →]                      │
└─────────────────────────────────────────┘
```

### 4.2 전용 분석 페이지

`app/analytics/weakness/page.tsx`

**섹션 1: 요약 통계**
- 취약 등급별 도넛 차트
- 평균 취약도 점수 트렌드 (최근 4주)

**섹션 2: 취약 개념 테이블**
- 정렬: 취약도 점수 (높은 순)
- 필터: 등급, 도메인, 태그
- 컬럼: 제목, 점수, 등급, 망각횟수, 낮은평가율, 마지막복습

**섹션 3: 도메인/태그 분석**
- 막대 차트: 도메인별 평균 취약도
- 막대 차트: 태그별 평균 취약도

**섹션 4: 주간 학습 플랜**
- 이번 주 집중 공략 개념 5개
- 체크리스트 형태로 완료 표시
- 진행률 표시

### 4.3 개념 상세 취약도 배지

`components/concepts/weakness-badge.tsx`

개념 상세 페이지 헤더에 표시:

```
┌─────────────────────────────────────────┐
│ React Hooks                    🟠 65점  │
│ seedling · 프로그래밍                    │
└─────────────────────────────────────────┘
```

클릭 시 상세 breakdown 팝오버 표시.

---

## 5. 취약도 계산 로직

### 5.1 핵심 계산 함수

`lib/weakness-calculator.ts`

```typescript
interface WeaknessBreakdown {
  lapses: { value: number; score: number }
  lowRatings: { count: number; total: number; rate: number; score: number }
  intervalShrinks: { count: number; total: number; rate: number; score: number }
}

interface WeaknessResult {
  score: number        // 0-100
  grade: 'danger' | 'warning' | 'good'
  breakdown: WeaknessBreakdown
}

function calculateWeakness(reviews: ReviewHistory[]): WeaknessResult {
  // 1. Lapses Score (40%)
  const lapses = reviews[0]?.lapses || 0
  const lapsesScore = Math.min(lapses * 20, 100)

  // 2. Low Rating Score (35%)
  const lowRatingCount = reviews.filter(r =>
    (r.rating && r.rating <= 2) || (r.quality !== null && r.quality <= 2)
  ).length
  const totalReviews = reviews.length
  const lowRatingRate = totalReviews > 0 ? lowRatingCount / totalReviews : 0
  const lowRatingScore = lowRatingRate * 100

  // 3. Interval Shrink Score (25%)
  let shrinkCount = 0
  for (let i = 1; i < reviews.length; i++) {
    if (reviews[i].interval < reviews[i-1].interval) {
      shrinkCount++
    }
  }
  const shrinkRate = totalReviews > 1 ? shrinkCount / (totalReviews - 1) : 0
  const shrinkScore = shrinkRate * 100

  // 가중 평균
  const score = (0.4 * lapsesScore) + (0.35 * lowRatingScore) + (0.25 * shrinkScore)

  // 등급 결정
  const grade = score >= 70 ? 'danger' : score >= 40 ? 'warning' : 'good'

  return {
    score: Math.round(score * 10) / 10,
    grade,
    breakdown: {
      lapses: { value: lapses, score: lapsesScore },
      lowRatings: { count: lowRatingCount, total: totalReviews, rate: lowRatingRate, score: lowRatingScore },
      intervalShrinks: { count: shrinkCount, total: Math.max(totalReviews - 1, 0), rate: shrinkRate, score: shrinkScore }
    }
  }
}
```

### 5.2 주간 플랜 생성 로직

```typescript
function generateWeeklyPlan(concepts: ConceptWithWeakness[], limit: number = 5): string[] {
  return concepts
    .filter(c => c.weakness.grade !== 'good')  // 양호 제외
    .sort((a, b) => b.weakness.score - a.weakness.score)  // 취약도 높은 순
    .slice(0, limit)
    .map(c => c.id)
}
```

---

## 6. 구현 태스크

### Phase 1: 핵심 로직 (1-2)
1. `lib/weakness-calculator.ts` - 취약도 계산 함수
2. `app/api/analytics/weakness/route.ts` - 취약도 분석 API

### Phase 2: 데이터 모델 (3-4)
3. `prisma/schema.prisma` - WeeklyPlan 모델 추가
4. `app/api/analytics/weekly-plan/route.ts` - 주간 플랜 API

### Phase 3: UI 컴포넌트 (5-8)
5. `components/dashboard/weakness-summary-card.tsx` - 대시보드 카드
6. `components/analytics/weakness-table.tsx` - 취약 개념 테이블
7. `components/analytics/weakness-charts.tsx` - 차트 컴포넌트
8. `app/analytics/weakness/page.tsx` - 전용 분석 페이지

### Phase 4: 통합 (9-10)
9. `components/concepts/weakness-badge.tsx` - 개념별 배지
10. 대시보드 및 개념 상세 페이지에 통합

---

## 7. 키보드 단축키 추가

| 단축키 | 동작 |
|--------|------|
| `G A` | 취약 영역 분석 페이지로 이동 |
| `G W` | 이번 주 학습 플랜으로 이동 |

---

## 8. 향후 확장

- **집중 복습 모드**: 취약 개념만 연속으로 복습하는 세션
- **알림 연동**: 취약 개념 쌓이면 브라우저/이메일 알림
- **AI 학습 조언**: 취약 패턴 분석 후 맞춤 학습 전략 추천
- **망각 곡선 시각화**: 각 개념의 기억 유지율 그래프
