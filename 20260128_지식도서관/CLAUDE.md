# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

**복리 성장 시스템 (Compound Growth System)** - 개인 지식 관리 OS.
개념(Concept) 간 관계를 그래프로 시각화하고, 일간 노트로 학습 플라이휠을 추적하는 Next.js 애플리케이션.

## 개발 명령어

```bash
# 개발 서버 실행
npm run dev

# 빌드 & 린트
npm run build
npm run lint

# 데이터베이스
npm run db:push      # schema.prisma를 DB에 반영
npm run db:generate  # Prisma Client 재생성
npm run db:studio    # Prisma Studio GUI 실행
npm run db:fts       # FTS5 인덱스 설정

# E2E 테스트 (Playwright)
npm run test:e2e        # 테스트 실행
npm run test:e2e:ui     # UI 모드로 실행
npm run test:e2e:debug  # 디버그 모드
```

## 기술 스택

- **프론트엔드**: Next.js 14 (App Router), React 18, TypeScript
- **상태 관리**: TanStack Query (React Query)
- **그래프 시각화**: @xyflow/react (React Flow)
- **스타일링**: TailwindCSS + class-variance-authority
- **데이터베이스**: SQLite + Prisma ORM
- **명령 팔레트**: cmdk
- **마크다운**: @uiw/react-md-editor

## 핵심 도메인 모델

**Concept** (지식 개념)
- `zettelId`: Zettelkasten ID (YYYYMMDDHHmm + suffix, 예: 202602021234a)
- `status`: `seedling` → `growing` → `evergreen` (성장 단계)
- `type`: `concept` | `pattern`
- `definitionL5`: 5살에게 설명하듯 한 문장 정의

**Block** (블록 레벨 링킹 - Roam/Logseq 스타일)
- 개념 내 개별 블록 단위로 참조 가능
- `BlockRef`로 블록 간 양방향 링크

**Relation** (개념 간 관계)
- `relationType`: `is-a` | `has-part` | `causes` | `analogous-to`

**DailyNote** (일간 학습 노트)
- `flywheelProgress`: 플라이휠 6단계 (호기심→학습→구축→공유→피드백→복리)

**CalendarEvent** (학습 일정)
- 개념과 연결 가능한 일정 관리

## 데이터 흐름 패턴

1. **페이지** → `hooks/use-*.ts` 훅 호출
2. **훅** → TanStack Query로 `app/api/*/route.ts` 호출
3. **Route Handler** → Prisma로 DB 조작
4. 캐시 무효화 → UI 자동 업데이트

## 주요 API 엔드포인트

| 경로 | 설명 |
|------|------|
| `/api/concepts/*` | 개념 CRUD, 핀, 히스토리, 취약점 분석 |
| `/api/relations/*` | 개념 간 관계 |
| `/api/blocks/*` | 블록 레벨 링킹 |
| `/api/daily/*` | 일간 노트 |
| `/api/calendar/*` | 캘린더 이벤트 |
| `/api/ai/*` | AI 기능 (채팅, 요약, 퀴즈, 자동 태깅) |
| `/api/review/*` | SM2/FSRS 복습 시스템 |
| `/api/search` | FTS5 전체 텍스트 검색 |
| `/api/analytics/*` | 취약점 분석, 주간 플랜 |

## 주요 페이지

| 경로 | 설명 |
|------|------|
| `/` | 대시보드 |
| `/concepts` | 개념 목록/상세 |
| `/graph` | 지식 그래프 (React Flow) |
| `/daily` | 일간 노트 |
| `/review` | 복습 세션 |
| `/calendar` | 학습 캘린더 |
| `/assistant` | AI 학습 도우미 |
| `/whiteboard` | 화이트보드 (React Flow 캔버스) |
| `/analytics/weakness` | 취약점 분석 |

## 키보드 단축키

| 단축키 | 동작 |
|--------|------|
| `Cmd/Ctrl + K` | 명령 팔레트 |
| `Cmd/Ctrl + N` | 새 개념 |
| `G H` | 대시보드 |
| `G C` | 개념 목록 |
| `G G` | 지식 그래프 |
| `G D` | 일간 노트 |

## React Flow 통합

`components/graph/knowledge-graph.tsx`:
- 커스텀 노드: `ConceptNode`
- 드래그로 노드 간 연결 → `useCreateRelation` 훅으로 관계 생성
- `generateGraphLayout()` 함수로 초기 노드 위치 계산

`components/whiteboard/whiteboard-canvas.tsx`:
- 텍스트 노드, 스티키 노트 추가
- 노드 간 연결 및 내보내기

## PWA 지원

- `public/manifest.json`: PWA 매니페스트
- `public/sw.js`: Service Worker (캐시 전략)
- 오프라인 지원 활성화

## 환경 변수

```env
DATABASE_URL="file:./dev.db"         # 필수: SQLite 경로
OPENAI_API_KEY=sk-...                # AI 기능용
ANKI_CONNECT_URL=http://localhost:8765  # Anki 연동
```
