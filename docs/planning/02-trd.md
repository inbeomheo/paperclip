# TRD (기술 요구사항 정의서)

> 개발자/AI 코딩 파트너가 참조하는 기술 문서입니다.
> 기술 표현을 사용하되, "왜 이 선택인지"를 함께 설명합니다.

---

## MVP 캡슐

| # | 항목 | 내용 |
|---|------|------|
| 1 | 목표 | 코딩 지식 없이도 Claude Code 서브에이전트를 시각적으로 설계하고 마크다운 지침을 자동 생성하는 도구 |
| 2 | 페르소나 | 바이브코더 초보자 (Claude Code를 처음 접하거나 막 시작한 입문자) |
| 3 | 핵심 기능 | FEAT-1: 드래그앤드롭 워크플로우 설계 |
| 4 | 성공 지표 (노스스타) | 주간 활성 사용자 수 (WAU) |
| 5 | 입력 지표 | 에이전트 생성 수, 템플릿 저장 수, 온보딩 완료율 |
| 6 | 비기능 요구 | 3초 이내 워크플로우 렌더링 |
| 7 | Out-of-scope | Claude API 직접 연동, 유료 결제 시스템, 팀 협업 기능 |
| 8 | Top 리스크 | 초보자가 노드 기반 UI를 어려워할 수 있음 |
| 9 | 완화/실험 | 온보딩 튜토리얼 + 템플릿 갤러리 제공 |
| 10 | 다음 단계 | Phase 0: API 계약 및 테스트 설계 |

---

## 1. 시스템 아키텍처

### 1.1 고수준 아키텍처

```
┌─────────────────────────────────────────────────────────────────────┐
│                         ClaudeFlow Architecture                      │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│   ┌──────────────┐       ┌──────────────┐       ┌──────────────┐   │
│   │   Frontend   │ ───── │   Backend    │ ───── │   Supabase   │   │
│   │  React+Vite  │ REST  │   FastAPI    │  SQL  │  PostgreSQL  │   │
│   └──────────────┘       └──────────────┘       └──────────────┘   │
│         │                       │                      │            │
│         │                       │                      │            │
│   ┌─────▼──────┐          ┌─────▼──────┐         ┌────▼─────┐     │
│   │ React Flow │          │  Pydantic  │         │Supabase  │     │
│   │ (Node UI)  │          │ (Schema)   │         │  Auth    │     │
│   └────────────┘          └────────────┘         └──────────┘     │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### 1.2 컴포넌트 설명

| 컴포넌트 | 역할 | 왜 이 선택? |
|----------|------|-------------|
| Frontend (React+Vite) | ComfyUI 스타일 노드 기반 워크플로우 에디터 | React Flow 라이브러리로 노드 UI 구현, 가장 큰 커뮤니티 |
| Backend (FastAPI) | API 서버, 마크다운 생성 로직 | Python 기반 AI/LLM 생태계 호환, 자동 API 문서 |
| Database (Supabase) | 사용자, 워크플로우, 템플릿 데이터 저장 | 소셜 로그인 내장, 오픈소스, 무료 티어 |

---

## 2. 권장 기술 스택

### 2.1 프론트엔드

| 항목 | 선택 | 이유 | 벤더 락인 리스크 |
|------|------|------|-----------------|
| 프레임워크 | React 18+ | React Flow 공식 지원, 최대 생태계 | 낮음 |
| 빌드 도구 | Vite | 빠른 HMR, 간단한 설정 | 낮음 |
| 언어 | TypeScript 5+ | 타입 안정성, 자동완성 | - |
| 노드 UI | React Flow | ComfyUI 스타일 구현에 최적, 활발한 개발 | 중간 |
| 스타일링 | TailwindCSS | 유틸리티 클래스, 빠른 개발 | 낮음 |
| 상태관리 | Zustand | 가볍고 직관적, 보일러플레이트 적음 | 낮음 |
| HTTP 클라이언트 | Axios | 인터셉터 지원, 에러 처리 | 낮음 |
| 아이콘 | Lucide React | 가볍고 일관된 디자인 | 낮음 |

### 2.2 백엔드

| 항목 | 선택 | 이유 | 벤더 락인 리스크 |
|------|------|------|-----------------|
| 프레임워크 | FastAPI | Python 기반, 자동 OpenAPI 문서, 비동기 지원 | 낮음 |
| 언어 | Python 3.11+ | AI/LLM 생태계, match문 지원 | - |
| ORM | SQLAlchemy 2.0 | 비동기 지원, 타입 힌트 개선 | 낮음 |
| 검증 | Pydantic v2 | FastAPI 네이티브, 성능 개선 | 낮음 |
| 마이그레이션 | Alembic | SQLAlchemy 공식 마이그레이션 도구 | 낮음 |

### 2.3 데이터베이스

| 항목 | 선택 | 이유 |
|------|------|------|
| 메인 DB | Supabase (PostgreSQL) | 오픈소스, 소셜 로그인 내장, 실시간 구독, 무료 티어 |
| 캐시 | (MVP 제외) | 추후 Redis 고려 |

### 2.4 인프라

| 항목 | 선택 | 이유 |
|------|------|------|
| 컨테이너 | Docker + Docker Compose | 로컬 개발 일관성, CI/CD 파이프라인 |
| 프론트엔드 호스팅 | Vercel | React 최적화, 무료 티어, 글로벌 CDN |
| 백엔드 호스팅 | Railway / Fly.io | Docker 지원, 자동 스케일링, 무료 티어 |
| 모노레포 관리 | (단일 레포) | MVP에서는 단순화 |

---

## 3. 비기능 요구사항

### 3.1 성능

| 항목 | 요구사항 | 측정 방법 |
|------|----------|----------|
| 응답 시간 | < 500ms (P95) | FastAPI 미들웨어 로깅 |
| 초기 로딩 | < 3s (FCP) | Lighthouse |
| 워크플로우 렌더링 | < 3s (50노드 기준) | React Profiler |
| 마크다운 Export | < 1s | API 응답 시간 |

### 3.2 보안

| 항목 | 요구사항 |
|------|----------|
| 인증 | Supabase Auth (Google/GitHub OAuth) |
| 세션 관리 | Supabase JWT |
| HTTPS | 필수 (호스팅 플랫폼 기본 제공) |
| 입력 검증 | Pydantic 서버 측 필수 |
| CORS | 허용 도메인 화이트리스트 |

### 3.3 확장성

| 항목 | 현재 | 목표 |
|------|------|------|
| 동시 사용자 | MVP: 100명 | v2: 1,000명 |
| 워크플로우 저장 | MVP: 사용자당 10개 | v2: 무제한 |
| 노드 수 제한 | MVP: 50개/워크플로우 | v2: 100개 |

---

## 4. 외부 API 연동

### 4.1 인증

| 서비스 | 용도 | 필수/선택 | 연동 방식 |
|--------|------|----------|----------|
| Supabase Auth | 소셜 로그인 (Google/GitHub) | 필수 | Supabase Client SDK |

### 4.2 기타 서비스

| 서비스 | 용도 | 필수/선택 | 비고 |
|--------|------|----------|------|
| (MVP 제외) | Claude API 테스트 | v2 이후 | 사용자 API 키 사용 예정 |
| (MVP 제외) | GitHub 연동 | v2 이후 | 워크플로우 Export to Repo |

---

## 5. 접근제어·권한 모델

### 5.1 역할 정의

| 역할 | 설명 | 권한 |
|------|------|------|
| Guest | 비로그인 | 템플릿 갤러리 조회만 가능 |
| User | 일반 사용자 | CRUD (본인 워크플로우/템플릿) |
| Admin | 관리자 | 전체 접근 + 공식 템플릿 관리 |

### 5.2 권한 매트릭스

| 리소스 | Guest | User | Admin |
|--------|-------|------|-------|
| 템플릿 갤러리 조회 | O | O | O |
| 워크플로우 생성 | - | O | O |
| 워크플로우 조회 | - | O (본인) | O |
| 워크플로우 수정 | - | O (본인) | O |
| 워크플로우 삭제 | - | O (본인) | O |
| 마크다운 Export | - | O | O |
| 공식 템플릿 관리 | - | - | O |

---

## 6. 데이터 생명주기

### 6.1 원칙

- **최소 수집**: 이메일, 이름만 수집 (OAuth 제공 정보)
- **명시적 동의**: 가입 시 개인정보 처리 동의
- **보존 기한**: 탈퇴 시 즉시 삭제

### 6.2 데이터 흐름

```
수집 → 저장 → 사용 → 보관 → 삭제/익명화
```

| 데이터 유형 | 보존 기간 | 삭제/익명화 |
|------------|----------|------------|
| 계정 정보 | 탈퇴 후 즉시 | 완전 삭제 |
| 워크플로우 | 탈퇴 후 즉시 | 완전 삭제 |
| 활동 로그 | 1년 | 익명화 |
| 분석 데이터 | 영구 | 익명화된 상태로 보관 |

---

## 7. 테스트 전략 (Contract-First TDD)

### 7.1 개발 방식: Contract-First Development

본 프로젝트는 **계약 우선 개발(Contract-First Development)** 방식을 채택합니다.
BE/FE가 독립적으로 병렬 개발하면서도 통합 시 호환성을 보장합니다.

```
┌─────────────────────────────────────────────────────────────┐
│                    Contract-First 흐름                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. 계약 정의 (Phase 0)                                     │
│     ├─ API 계약: contracts/*.contract.ts                   │
│     ├─ BE 스키마: backend/app/schemas/*.py                 │
│     └─ 타입 동기화: TypeScript ↔ Pydantic                  │
│                                                             │
│  2. 테스트 선행 작성 (RED)                                  │
│     ├─ BE 테스트: tests/api/*.py                           │
│     ├─ FE 테스트: src/__tests__/**/*.test.ts               │
│     └─ 모든 테스트가 실패하는 상태 (정상!)                  │
│                                                             │
│  3. Mock 생성 (FE 독립 개발용)                              │
│     └─ MSW 핸들러: src/mocks/handlers/*.ts                 │
│                                                             │
│  4. 병렬 구현 (RED→GREEN)                                   │
│     ├─ BE: 테스트 통과 목표로 구현                          │
│     └─ FE: Mock API로 개발 → 나중에 실제 API 연결          │
│                                                             │
│  5. 통합 검증                                               │
│     └─ Mock 제거 → E2E 테스트                              │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 테스트 피라미드

| 레벨 | 도구 | 커버리지 목표 | 위치 |
|------|------|-------------|------|
| Unit | pytest / Vitest | ≥ 80% | tests/unit/, src/__tests__/ |
| Integration | pytest / Vitest + MSW | Critical paths | tests/integration/ |
| E2E | Playwright | Key user flows | e2e/ |

### 7.3 테스트 도구

**백엔드:**
| 도구 | 용도 |
|------|------|
| pytest | 테스트 실행 |
| pytest-asyncio | 비동기 테스트 |
| httpx | API 클라이언트 (TestClient 대체) |
| Factory Boy | 테스트 데이터 생성 |
| pytest-cov | 커버리지 측정 |

**프론트엔드:**
| 도구 | 용도 |
|------|------|
| Vitest | 테스트 실행 |
| React Testing Library | 컴포넌트 테스트 |
| MSW (Mock Service Worker) | API 모킹 |
| Playwright | E2E 테스트 |

### 7.4 계약 파일 구조

```
claudeflow/
├── contracts/                    # API 계약 (BE/FE 공유)
│   ├── types.ts                 # 공통 타입 정의
│   ├── auth.contract.ts         # 인증 API 계약
│   ├── workflow.contract.ts     # 워크플로우 API 계약
│   └── template.contract.ts     # 템플릿 API 계약
│
├── backend/
│   ├── app/
│   │   ├── schemas/             # Pydantic 스키마 (계약과 동기화)
│   │   │   ├── auth.py
│   │   │   ├── workflow.py
│   │   │   └── template.py
│   │   ├── routers/             # API 라우터
│   │   └── services/            # 비즈니스 로직
│   └── tests/
│       └── api/                 # API 테스트 (계약 기반)
│           ├── test_auth.py
│           ├── test_workflow.py
│           └── test_template.py
│
└── frontend/
    ├── src/
    │   ├── components/          # React 컴포넌트
    │   │   └── workflow/        # 워크플로우 에디터 관련
    │   ├── mocks/
    │   │   ├── handlers/        # MSW Mock 핸들러
    │   │   │   ├── auth.ts
    │   │   │   ├── workflow.ts
    │   │   │   └── template.ts
    │   │   └── data/            # Mock 데이터
    │   └── __tests__/
    │       └── api/             # API 테스트 (계약 기반)
    └── e2e/                     # E2E 테스트
```

### 7.5 TDD 사이클

모든 기능 개발은 다음 사이클을 따릅니다:

```
RED    → 실패하는 테스트 먼저 작성 (Phase 0에서 완료)
GREEN  → 테스트를 통과하는 최소한의 코드 구현
REFACTOR → 테스트 통과 유지하며 코드 개선
```

### 7.6 품질 게이트

**병합 전 필수 통과:**
- [ ] 모든 단위 테스트 통과
- [ ] 커버리지 ≥ 80%
- [ ] 린트 통과 (ruff / ESLint)
- [ ] 타입 체크 통과 (mypy / tsc)
- [ ] E2E 테스트 통과 (해당 기능)

**검증 명령어:**
```bash
# 백엔드
pytest --cov=app --cov-report=term-missing
ruff check .
mypy app/

# 프론트엔드
npm run test -- --coverage
npm run lint
npm run type-check

# E2E
npx playwright test
```

---

## 8. API 설계 원칙

### 8.1 RESTful 규칙

| 메서드 | 용도 | 예시 |
|--------|------|------|
| GET | 조회 | GET /api/v1/workflows/{id} |
| POST | 생성 | POST /api/v1/workflows |
| PUT | 전체 수정 | PUT /api/v1/workflows/{id} |
| PATCH | 부분 수정 | PATCH /api/v1/workflows/{id} |
| DELETE | 삭제 | DELETE /api/v1/workflows/{id} |

### 8.2 주요 엔드포인트

| 엔드포인트 | 메서드 | 설명 |
|-----------|--------|------|
| /api/v1/auth/login | POST | 소셜 로그인 |
| /api/v1/auth/logout | POST | 로그아웃 |
| /api/v1/workflows | GET | 내 워크플로우 목록 |
| /api/v1/workflows | POST | 워크플로우 생성 |
| /api/v1/workflows/{id} | GET | 워크플로우 상세 |
| /api/v1/workflows/{id} | PUT | 워크플로우 수정 |
| /api/v1/workflows/{id} | DELETE | 워크플로우 삭제 |
| /api/v1/workflows/{id}/export | GET | 마크다운 Export |
| /api/v1/templates | GET | 템플릿 갤러리 |
| /api/v1/templates/{id} | GET | 템플릿 상세 |

### 8.3 응답 형식

**성공 응답:**
```json
{
  "data": {
    "id": "wf_abc123",
    "name": "Code Reviewer",
    "nodes": [...],
    "edges": [...]
  },
  "meta": {
    "created_at": "2026-01-11T10:00:00Z",
    "updated_at": "2026-01-11T10:00:00Z"
  }
}
```

**에러 응답:**
```json
{
  "error": {
    "code": "WORKFLOW_NOT_FOUND",
    "message": "워크플로우를 찾을 수 없습니다.",
    "details": [
      { "field": "id", "message": "존재하지 않는 워크플로우 ID입니다" }
    ]
  }
}
```

### 8.4 API 버저닝

| 방식 | 예시 | 채택 여부 |
|------|------|----------|
| URL 경로 | /api/v1/workflows | **채택** |

---

## 9. 병렬 개발 지원 (Git Worktree)

### 9.1 개요

BE/FE를 완전히 독립된 환경에서 병렬 개발할 때 Git Worktree를 사용합니다.

### 9.2 Worktree 구조

```
~/projects/
├── claudeflow/                    # 메인 (main 브랜치)
├── claudeflow-auth-be/            # Worktree: feature/auth-be
├── claudeflow-auth-fe/            # Worktree: feature/auth-fe
├── claudeflow-workflow-be/        # Worktree: feature/workflow-be
└── claudeflow-workflow-fe/        # Worktree: feature/workflow-fe
```

### 9.3 명령어

```bash
# Worktree 생성
git worktree add ../claudeflow-auth-be -b feature/auth-be
git worktree add ../claudeflow-auth-fe -b feature/auth-fe

# 각 Worktree에서 독립 작업
cd ../claudeflow-auth-be && pytest tests/api/test_auth.py
cd ../claudeflow-auth-fe && npm run test -- src/__tests__/auth/

# 테스트 통과 후 병합
git checkout main
git merge --no-ff feature/auth-be
git merge --no-ff feature/auth-fe

# Worktree 정리
git worktree remove ../claudeflow-auth-be
git worktree remove ../claudeflow-auth-fe
```

### 9.4 병합 규칙

| 조건 | 병합 가능 |
|------|----------|
| 단위 테스트 통과 (GREEN) | 필수 |
| 커버리지 ≥ 80% | 필수 |
| 린트/타입 체크 통과 | 필수 |
| E2E 테스트 통과 | 권장 |

---

## Decision Log (기술 관련)

| ID | 항목 | 선택 | 근거 | 영향 | 보류안 |
|----|------|------|------|------|--------|
| D-06 | 백엔드 | FastAPI | Python AI/LLM 생태계 호환, 자동 API 문서 | API 서버 구조 | Django, Express |
| D-07 | 프론트엔드 | React + Vite | React Flow 공식 지원, 최대 생태계 | 노드 UI 구현 | Vue, Svelte |
| D-08 | 데이터베이스 | Supabase (PostgreSQL) | 소셜 로그인 내장, 오픈소스, 무료 티어 | 인증/데이터 저장 | PostgreSQL 직접, MongoDB |
| D-09 | 노드 UI | React Flow | ComfyUI 스타일 구현에 최적, 활발한 개발 | 에디터 핵심 라이브러리 | Rete.js, JointJS |
| D-10 | 상태관리 | Zustand | 가볍고 직관적, 보일러플레이트 적음 | 전역 상태 관리 | Redux, Jotai |
