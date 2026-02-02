# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

"복리 성장" - 개인 지식 관리(PKM) 애플리케이션. 개념(Concept)을 생성하고 관계(Relation)를 연결하여 지식 그래프를 구축하며, 플래시카드(SM-2 알고리즘), 소크라테스 질문법, 일간 노트를 통해 복리 학습을 지원.

## 개발 명령어

```bash
npm run dev          # 개발 서버 (http://localhost:3000)
npm run build        # 프로덕션 빌드 (타입 체크 포함)
npm run lint         # ESLint 실행
npm run test         # Vitest 테스트 실행
npm run test:ui      # Vitest UI 모드

# Prisma
npx prisma db push      # 스키마를 DB에 반영
npx prisma generate     # Prisma Client 재생성 (스키마 변경 후 필수)
npx prisma studio       # Prisma Studio (DB 브라우저)
```

## 기술 스택

- **프레임워크**: Next.js 14 (App Router)
- **데이터베이스**: PostgreSQL + Prisma ORM
- **상태 관리**: TanStack React Query
- **그래프 시각화**: @xyflow/react
- **스타일링**: Tailwind CSS
- **테스트**: Vitest + React Testing Library
- **애니메이션**: Framer Motion

## 아키텍처

### 핵심 도메인 모델 (prisma/schema.prisma)

| 모델 | 설명 |
|------|------|
| **Concept** | 개념 노트. status (seedling→growing→evergreen)로 성장 단계 관리 |
| **Relation** | 개념 간 관계 (is-a, has-part, causes, analogous-to) |
| **DailyNote** | 일간 기록. 플라이휠 6단계 진행률 (curiosity→learning→building→sharing→feedback→compounding) |
| **SocratesLog** | 소크라테스 5단계 질문 (WHAT→HOW→WHY→WHAT IF→SO WHAT). 각 단계별 Answer 필드 |
| **Flashcard** | SM-2 알고리즘 기반 간격 반복 (easeFactor, interval, repetitions, nextReview) |
| **LearningPath** | 개념들의 순서화된 학습 경로. conceptIds 배열, currentIdx로 진행 추적 |
| **Retrospective** | 주간/월간 회고. periodStart/periodEnd, wins/challenges/learnings 등 |

### 패턴

**API Routes** (`app/api/`):
- `[resource]/route.ts`: GET (목록), POST (생성)
- `[resource]/[id]/route.ts`: GET (상세), PUT (수정), DELETE (삭제)

**React Query 훅** (`hooks/`):
- `use-[resource].ts` 파일에서 CRUD 훅 제공
- 예: `useConcepts()`, `useCreateConcept()`, `useUpdateConcept()`, `useDeleteConcept()`
- mutation 성공 시 `queryClient.invalidateQueries`로 관련 데이터 자동 갱신

**타입 정의** (`types/index.ts`):
- Prisma 모델과 1:1 대응하는 인터페이스
- API 요청용 `Create*Input`, `Update*Input` 타입 분리

**상수** (`lib/constants.ts`):
- `CONCEPT_STATUS`: 개념 상태 (label, color, bgColor, textColor)
- `RELATION_TYPES`: 관계 타입 정의
- `FLYWHEEL_STEPS`: 플라이휠 6단계
- `SOCRATES_QUESTIONS`: 소크라테스 5단계 질문
- `DOMAINS`: 도메인 목록 (배열 형태, value/label)

### 주의사항

- **Prisma 필드명 주의**:
  - Retrospective: `periodStart`/`periodEnd` (구버전 startDate/endDate 아님)
  - LearningPath: `currentIdx` (구버전 currentIndex 아님)
  - SocratesLog: `whatAnswer`/`howAnswer`/... (question/answer 아님)
- **Lucide 아이콘**: `title` prop 미지원. 툴팁 필요시 `<span title="...">`로 래핑
- **DOMAINS 상수**: 배열 형태 `[{ value, label }]`. Object.entries() 사용 불가

## 환경 변수

`.env` 파일 필수:
```
DATABASE_URL=postgresql://...   # Prisma 연결 문자열
DIRECT_URL=postgresql://...     # 마이그레이션용 직접 연결
```

## 경로 별칭

- `@/*`: 프로젝트 루트 기준 import (tsconfig.json)
