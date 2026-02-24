# TASKS: ClaudeFlow - AI 개발 파트너용 태스크 목록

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

## 기술 스택 요약

| 영역 | 선택 |
|------|------|
| 백엔드 | FastAPI (Python 3.11+) |
| 프론트엔드 | React 18 + Vite + TypeScript |
| 데이터베이스 | Supabase (PostgreSQL) |
| 노드 UI | React Flow |
| 상태관리 | Zustand |
| 스타일링 | TailwindCSS |

---

## 마일스톤 개요

| 마일스톤 | 설명 | Phase | 주요 산출물 |
|----------|------|-------|------------|
| **M0** | 프로젝트 셋업 | Phase 0 | 프로젝트 구조, 환경 설정 |
| **M0.5** | 계약 & 테스트 설계 | Phase 0 | API 계약, 테스트 스켈레톤, Mock 설정 |
| **M1** | FEAT-0 공통 흐름 | Phase 1 | 소셜 로그인, 온보딩 튜토리얼 |
| **M2** | FEAT-1 워크플로우 에디터 | Phase 2 | 캔버스, 노드, 연결선, Export |
| **M3** | 템플릿 갤러리 | Phase 3 | 템플릿 CRUD, 갤러리 UI |
| **M4** | 통합 & 배포 | Phase 4 | E2E 테스트, 배포 설정 |

---

## M0: 프로젝트 셋업

### [] Phase 0, T0.1: 프로젝트 구조 초기화

**담당**: frontend-specialist

**작업 내용**:
- 모노레포 구조 생성 (claudeflow/)
- contracts/, backend/, frontend/, docs/ 디렉토리 구성
- .gitignore, README.md 생성

**산출물**:
```
claudeflow/
├── contracts/
├── backend/
├── frontend/
├── docs/planning/
├── .gitignore
├── README.md
└── docker-compose.yml
```

**완료 조건**:
- [ ] 디렉토리 구조 생성 완료
- [ ] README.md에 프로젝트 개요 작성

---

### [] Phase 0, T0.2: 백엔드 프로젝트 초기화

**담당**: backend-specialist

**작업 내용**:
- FastAPI 프로젝트 구조 생성
- pyproject.toml 설정 (dependencies, ruff, pytest)
- 기본 main.py 작성 (헬스체크 엔드포인트)
- Docker 설정

**산출물**:
- `backend/app/main.py`
- `backend/pyproject.toml`
- `backend/Dockerfile`

**완료 조건**:
- [ ] `uvicorn app.main:app --reload` 실행 성공
- [ ] `/health` 엔드포인트 응답 확인
- [ ] `ruff check .` 통과

---

### [] Phase 0, T0.3: 프론트엔드 프로젝트 초기화

**담당**: frontend-specialist

**작업 내용**:
- Vite + React + TypeScript 프로젝트 생성
- TailwindCSS 설정
- ESLint, Prettier 설정
- 기본 App.tsx 작성

**산출물**:
- `frontend/src/App.tsx`
- `frontend/vite.config.ts`
- `frontend/tailwind.config.js`
- `frontend/package.json`

**완료 조건**:
- [ ] `npm run dev` 실행 성공
- [ ] `npm run lint` 통과
- [ ] 브라우저에서 기본 페이지 확인

---

### [] Phase 0, T0.4: Supabase 프로젝트 설정

**담당**: database-specialist

**작업 내용**:
- Supabase 프로젝트 생성 (또는 로컬 Docker)
- 환경 변수 설정 (.env.example)
- OAuth 설정 (Google, GitHub)
- RLS 정책 기본 구조

**산출물**:
- `.env.example`
- `backend/app/database.py`
- Supabase Auth 설정

**완료 조건**:
- [ ] Supabase 연결 성공
- [ ] OAuth 리다이렉트 URL 설정 완료
- [ ] 환경 변수 문서화

---

## M0.5: 계약 & 테스트 설계 (RED 상태)

### [] Phase 0, T0.5.1: API 계약 정의

**담당**: backend-specialist

**작업 내용**:
- TypeScript 공통 타입 정의 (contracts/types.ts)
- 인증 API 계약 (contracts/auth.contract.ts)
- 워크플로우 API 계약 (contracts/workflow.contract.ts)
- 템플릿 API 계약 (contracts/template.contract.ts)
- Pydantic 스키마 동기화

**산출물**:
- `contracts/types.ts`
- `contracts/auth.contract.ts`
- `contracts/workflow.contract.ts`
- `contracts/template.contract.ts`
- `backend/app/schemas/*.py`

**완료 조건**:
- [ ] 모든 API 엔드포인트 계약 정의
- [ ] TypeScript ↔ Pydantic 타입 일치

---

### [] Phase 0, T0.5.2: 백엔드 테스트 스켈레톤 (RED)

**담당**: test-specialist

**작업 내용**:
- pytest 설정 (conftest.py)
- Factory Boy 테스트 데이터 팩토리
- 인증 API 테스트 스켈레톤
- 워크플로우 API 테스트 스켈레톤
- 템플릿 API 테스트 스켈레톤

**테스트 파일**:
- `backend/tests/conftest.py`
- `backend/tests/factories/`
- `backend/tests/api/test_auth.py`
- `backend/tests/api/test_workflow.py`
- `backend/tests/api/test_template.py`

**RED 확인**:
```bash
cd backend
pytest tests/ -v  # Expected: ALL TESTS FAILED (구현 없음)
```

**완료 조건**:
- [ ] 모든 테스트 파일 생성
- [ ] 테스트 실행 시 FAILED (RED 상태 확인)

---

### [] Phase 0, T0.5.3: 프론트엔드 테스트 & Mock 설정 (RED)

**담당**: test-specialist

**작업 내용**:
- Vitest 설정
- MSW (Mock Service Worker) 설정
- Mock 핸들러 작성
- 컴포넌트 테스트 스켈레톤

**산출물**:
- `frontend/src/mocks/handlers/*.ts`
- `frontend/src/mocks/data/*.ts`
- `frontend/__tests__/*.test.tsx`
- `frontend/vitest.config.ts`

**RED 확인**:
```bash
cd frontend
npm run test  # Expected: ALL TESTS FAILED
```

**완료 조건**:
- [ ] MSW 핸들러 설정 완료
- [ ] 모든 테스트 FAILED (RED 상태)

---

## M1: FEAT-0 공통 흐름

### [] Phase 1, T1.1: 소셜 로그인 백엔드 RED→GREEN

**담당**: backend-specialist

**Git Worktree 설정**:
```bash
# 1. Worktree 생성
git worktree add ../claudeflow-phase1-auth-be -b phase/1-auth-be
cd ../claudeflow-phase1-auth-be

# 2. 작업 완료 후 병합 (사용자 승인 필요)
# git checkout main
# git merge phase/1-auth-be
# git worktree remove ../claudeflow-phase1-auth-be
```

**TDD 사이클**:

1. **RED**: 테스트 작성 (실패 확인)
   ```bash
   # 테스트 파일: backend/tests/api/test_auth.py
   pytest tests/api/test_auth.py -v  # Expected: FAILED
   ```

2. **GREEN**: 최소 구현 (테스트 통과)
   ```bash
   # 구현 파일: backend/app/routers/auth.py, backend/app/services/auth_service.py
   pytest tests/api/test_auth.py -v  # Expected: PASSED
   ```

3. **REFACTOR**: 리팩토링 (테스트 유지)

**산출물**:
- `backend/tests/api/test_auth.py` (테스트)
- `backend/app/routers/auth.py` (구현)
- `backend/app/services/auth_service.py` (구현)

**인수 조건**:
- [ ] 테스트 먼저 작성됨 (RED 확인)
- [ ] 모든 테스트 통과 (GREEN)
- [ ] Google OAuth 콜백 처리
- [ ] GitHub OAuth 콜백 처리
- [ ] JWT 토큰 발급
- [ ] 커버리지 >= 80%

**완료 시**:
- [ ] 사용자 승인 후 main 브랜치에 병합
- [ ] worktree 정리

---

### [] Phase 1, T1.2: 소셜 로그인 프론트엔드 RED→GREEN

**담당**: frontend-specialist

**Git Worktree 설정**:
```bash
git worktree add ../claudeflow-phase1-auth-fe -b phase/1-auth-fe
cd ../claudeflow-phase1-auth-fe
```

**의존성**: T1.1 (백엔드 인증 API) - **Mock 사용으로 독립 개발 가능**

**Mock 설정**:
```typescript
// src/mocks/handlers/auth.ts
export const authHandlers = [
  http.post('/api/v1/auth/login', () => {
    return HttpResponse.json({ access_token: 'mock-token', user: mockUser });
  }),
];
```

**TDD 사이클**:

1. **RED**: 테스트 작성
   ```bash
   # 테스트 파일: frontend/__tests__/auth/Login.test.tsx
   npm run test -- __tests__/auth/  # Expected: FAILED
   ```

2. **GREEN**: 최소 구현
   ```bash
   # 구현 파일: frontend/src/pages/Login.tsx, frontend/src/stores/authStore.ts
   npm run test -- __tests__/auth/  # Expected: PASSED
   ```

**산출물**:
- `frontend/__tests__/auth/*.test.tsx` (테스트)
- `frontend/src/pages/Login.tsx` (구현)
- `frontend/src/stores/authStore.ts` (구현)
- `frontend/src/services/authService.ts` (구현)

**인수 조건**:
- [ ] Google 로그인 버튼 동작
- [ ] GitHub 로그인 버튼 동작
- [ ] 로그인 후 대시보드 리다이렉트
- [ ] 에러 처리 UI
- [ ] 커버리지 >= 80%

---

### [] Phase 1, T1.3: 사용자 테이블 & RLS RED→GREEN

**담당**: database-specialist

**Git Worktree 설정**:
```bash
git worktree add ../claudeflow-phase1-db -b phase/1-db
cd ../claudeflow-phase1-db
```

**TDD 사이클**:

1. **RED**: 테스트 작성
   ```bash
   # 테스트 파일: backend/tests/api/test_user.py
   pytest tests/api/test_user.py -v  # Expected: FAILED
   ```

2. **GREEN**: 구현
   - SQLAlchemy User 모델
   - Alembic 마이그레이션
   - Supabase RLS 정책

**산출물**:
- `backend/tests/api/test_user.py` (테스트)
- `backend/app/models/user.py` (구현)
- `backend/alembic/versions/xxxx_create_users.py` (마이그레이션)
- Supabase RLS 정책

**인수 조건**:
- [ ] users 테이블 생성
- [ ] OAuth trigger 동작
- [ ] RLS 정책 적용 (본인 데이터만 접근)

---

### [] Phase 1, T1.4: 온보딩 튜토리얼 RED→GREEN

**담당**: frontend-specialist

**Git Worktree 설정**:
```bash
git worktree add ../claudeflow-phase1-onboarding -b phase/1-onboarding
cd ../claudeflow-phase1-onboarding
```

**TDD 사이클**:

1. **RED**: 테스트 작성
   ```bash
   npm run test -- __tests__/onboarding/  # Expected: FAILED
   ```

2. **GREEN**: 구현
   - 온보딩 단계별 UI
   - 노드 드래그 실습
   - 연결선 긋기 실습
   - Export 버튼 실습

**산출물**:
- `frontend/__tests__/onboarding/*.test.tsx`
- `frontend/src/components/onboarding/OnboardingTutorial.tsx`
- `frontend/src/components/onboarding/OnboardingStep.tsx`

**인수 조건**:
- [ ] 3단계 튜토리얼 완료
- [ ] 스킵 기능
- [ ] 완료 시 onboarding_completed 플래그 업데이트

---

## M2: FEAT-1 워크플로우 에디터

### [] Phase 2, T2.1: 워크플로우 백엔드 CRUD RED→GREEN

**담당**: backend-specialist

**Git Worktree 설정**:
```bash
git worktree add ../claudeflow-phase2-workflow-be -b phase/2-workflow-be
cd ../claudeflow-phase2-workflow-be
```

**TDD 사이클**:

1. **RED**: 테스트 작성
   ```bash
   pytest tests/api/test_workflow.py -v  # Expected: FAILED
   ```

2. **GREEN**: 구현
   - WorkflowService CRUD
   - Workflow 라우터
   - Pydantic 스키마

**산출물**:
- `backend/tests/api/test_workflow.py`
- `backend/app/models/workflow.py`
- `backend/app/schemas/workflow.py`
- `backend/app/routers/workflow.py`
- `backend/app/services/workflow_service.py`

**인수 조건**:
- [ ] POST /api/v1/workflows 생성
- [ ] GET /api/v1/workflows 목록
- [ ] GET /api/v1/workflows/{id} 상세
- [ ] PUT /api/v1/workflows/{id} 수정
- [ ] DELETE /api/v1/workflows/{id} 삭제
- [ ] 커버리지 >= 80%

---

### [] Phase 2, T2.2: 에이전트 노드 백엔드 CRUD RED→GREEN

**담당**: backend-specialist

**Git Worktree 설정**:
```bash
git worktree add ../claudeflow-phase2-agent-be -b phase/2-agent-be
cd ../claudeflow-phase2-agent-be
```

**의존성**: T2.1 (Workflow 모델) - **Mock 사용으로 독립 개발 가능**

**TDD 사이클**:

1. **RED**: 테스트 작성
2. **GREEN**: AgentNode 모델 및 서비스 구현

**산출물**:
- `backend/tests/api/test_agent_node.py`
- `backend/app/models/agent_node.py`
- `backend/app/schemas/agent_node.py`
- `backend/app/services/agent_node_service.py`

**인수 조건**:
- [ ] 에이전트 노드 CRUD
- [ ] 워크플로우와 연결
- [ ] 프롬프트, 도구 목록 저장

---

### [] Phase 2, T2.3: React Flow 캔버스 RED→GREEN

**담당**: frontend-specialist

**Git Worktree 설정**:
```bash
git worktree add ../claudeflow-phase2-canvas -b phase/2-canvas
cd ../claudeflow-phase2-canvas
```

**의존성**: T2.1 (워크플로우 API) - **Mock 사용으로 독립 개발 가능**

**Mock 설정**:
```typescript
// src/mocks/handlers/workflow.ts
export const workflowHandlers = [
  http.get('/api/v1/workflows/:id', () => {
    return HttpResponse.json({ data: mockWorkflow });
  }),
];
```

**TDD 사이클**:

1. **RED**: 테스트 작성
   ```bash
   npm run test -- __tests__/workflow/Canvas.test.tsx
   ```

2. **GREEN**: 구현
   - React Flow 설정
   - 커스텀 AgentNode 컴포넌트
   - 캔버스 드래그/줌

**산출물**:
- `frontend/__tests__/workflow/*.test.tsx`
- `frontend/src/components/workflow/Canvas.tsx`
- `frontend/src/components/workflow/AgentNode.tsx`
- `frontend/src/stores/workflowStore.ts`

**인수 조건**:
- [ ] React Flow 캔버스 렌더링
- [ ] 노드 드래그 동작
- [ ] 줌 인/아웃
- [ ] 노드 선택 상태 관리

---

### [] Phase 2, T2.4: 노드 팔레트 & 드래그앤드롭 RED→GREEN

**담당**: frontend-specialist

**Git Worktree 설정**:
```bash
git worktree add ../claudeflow-phase2-palette -b phase/2-palette
cd ../claudeflow-phase2-palette
```

**의존성**: T2.3 (Canvas) - **병렬 개발 가능 (Canvas Mock 사용)**

**TDD 사이클**:

1. **RED**: 테스트 작성
2. **GREEN**: 구현
   - NodePalette 컴포넌트
   - 사이드바 → 캔버스 드래그앤드롭
   - 노드 타입별 아이콘

**산출물**:
- `frontend/__tests__/workflow/NodePalette.test.tsx`
- `frontend/src/components/workflow/NodePalette.tsx`
- `frontend/src/components/layout/Sidebar.tsx`

**인수 조건**:
- [ ] 노드 팔레트 UI
- [ ] 드래그앤드롭으로 노드 추가
- [ ] 노드 타입 구분 (Agent, Input, Output)

---

### [] Phase 2, T2.5: 노드 연결선 & 엣지 RED→GREEN

**담당**: frontend-specialist

**Git Worktree 설정**:
```bash
git worktree add ../claudeflow-phase2-edges -b phase/2-edges
cd ../claudeflow-phase2-edges
```

**의존성**: T2.3 (Canvas)

**TDD 사이클**:

1. **RED**: 테스트 작성
2. **GREEN**: 구현
   - 커스텀 Edge 컴포넌트
   - 연결선 그리기 인터랙션
   - 엣지 삭제

**산출물**:
- `frontend/__tests__/workflow/Edge.test.tsx`
- `frontend/src/components/workflow/CustomEdge.tsx`

**인수 조건**:
- [ ] 노드 간 연결선 생성
- [ ] 연결선 클릭으로 삭제
- [ ] 애니메이션 엣지 스타일

---

### [] Phase 2, T2.6: 노드 편집 패널 RED→GREEN

**담당**: frontend-specialist

**Git Worktree 설정**:
```bash
git worktree add ../claudeflow-phase2-panel -b phase/2-panel
cd ../claudeflow-phase2-panel
```

**TDD 사이클**:

1. **RED**: 테스트 작성
2. **GREEN**: 구현
   - PropertiesPanel 컴포넌트
   - 에이전트 이름, 설명 편집
   - 프롬프트 에디터
   - 도구 선택 UI

**산출물**:
- `frontend/__tests__/workflow/PropertiesPanel.test.tsx`
- `frontend/src/components/layout/PropertiesPanel.tsx`
- `frontend/src/components/workflow/PromptEditor.tsx`
- `frontend/src/components/workflow/ToolSelector.tsx`

**인수 조건**:
- [ ] 노드 선택 시 패널 열림
- [ ] 실시간 편집 & 저장
- [ ] 프롬프트 변수 지원 ({{variable}})

---

### [] Phase 2, T2.7: 마크다운 Export 백엔드 RED→GREEN

**담당**: backend-specialist

**Git Worktree 설정**:
```bash
git worktree add ../claudeflow-phase2-export-be -b phase/2-export-be
cd ../claudeflow-phase2-export-be
```

**TDD 사이클**:

1. **RED**: 테스트 작성
   ```bash
   pytest tests/api/test_export.py -v
   ```

2. **GREEN**: 구현
   - ExportService 마크다운 생성 로직
   - agents/ 폴더 구조 생성
   - ZIP 압축

**산출물**:
- `backend/tests/api/test_export.py`
- `backend/app/services/export_service.py`
- `backend/app/utils/markdown_generator.py`

**인수 조건**:
- [ ] GET /api/v1/workflows/{id}/export
- [ ] Claude Code 서브에이전트 MD 형식 생성
- [ ] ZIP 파일 다운로드

---

### [] Phase 2, T2.8: 마크다운 Export 프론트엔드 RED→GREEN

**담당**: frontend-specialist

**Git Worktree 설정**:
```bash
git worktree add ../claudeflow-phase2-export-fe -b phase/2-export-fe
cd ../claudeflow-phase2-export-fe
```

**의존성**: T2.7 (Export API) - **Mock 사용**

**TDD 사이클**:

1. **RED**: 테스트 작성
2. **GREEN**: 구현
   - Export 버튼
   - 다운로드 처리
   - 성공/에러 토스트
   - 사용 가이드 모달

**산출물**:
- `frontend/__tests__/workflow/Export.test.tsx`
- `frontend/src/components/workflow/ExportButton.tsx`
- `frontend/src/components/workflow/ExportGuideModal.tsx`

**인수 조건**:
- [ ] Export 버튼 클릭 → ZIP 다운로드
- [ ] Claude Code 사용 안내 모달
- [ ] 에러 처리

---

## M3: 템플릿 갤러리

### [] Phase 3, T3.1: 템플릿 백엔드 CRUD RED→GREEN

**담당**: backend-specialist

**Git Worktree 설정**:
```bash
git worktree add ../claudeflow-phase3-template-be -b phase/3-template-be
cd ../claudeflow-phase3-template-be
```

**TDD 사이클**:

1. **RED**: 테스트 작성
2. **GREEN**: 구현
   - Template 모델
   - TemplateService CRUD
   - 카테고리, 태그 필터

**산출물**:
- `backend/tests/api/test_template.py`
- `backend/app/models/template.py`
- `backend/app/schemas/template.py`
- `backend/app/routers/template.py`
- `backend/app/services/template_service.py`

**인수 조건**:
- [ ] GET /api/v1/templates 목록 (필터링)
- [ ] GET /api/v1/templates/{id} 상세
- [ ] POST /api/v1/templates/{id}/use 사용 카운트 증가

---

### [] Phase 3, T3.2: 템플릿 갤러리 UI RED→GREEN

**담당**: frontend-specialist

**Git Worktree 설정**:
```bash
git worktree add ../claudeflow-phase3-gallery -b phase/3-gallery
cd ../claudeflow-phase3-gallery
```

**의존성**: T3.1 (템플릿 API) - **Mock 사용**

**TDD 사이클**:

1. **RED**: 테스트 작성
2. **GREEN**: 구현
   - TemplateGallery 페이지
   - 카테고리 필터
   - 템플릿 카드
   - 미리보기 모달

**산출물**:
- `frontend/__tests__/pages/TemplateGallery.test.tsx`
- `frontend/src/pages/TemplateGallery.tsx`
- `frontend/src/components/template/TemplateCard.tsx`
- `frontend/src/components/template/TemplatePreview.tsx`

**인수 조건**:
- [ ] 템플릿 목록 표시
- [ ] 카테고리별 필터
- [ ] 미리보기 (노드 구조)
- [ ] "이 템플릿으로 시작" 버튼

---

### [] Phase 3, T3.3: 공식 템플릿 시드 데이터

**담당**: database-specialist

**Git Worktree 설정**:
```bash
git worktree add ../claudeflow-phase3-seed -b phase/3-seed
cd ../claudeflow-phase3-seed
```

**작업 내용**:
- 공식 템플릿 5-10개 생성
  - Code Reviewer
  - Test Writer
  - Documentation Writer
  - Bug Fixer
  - Refactoring Assistant

**산출물**:
- `backend/app/seeds/templates.json`
- `backend/app/seeds/seed_templates.py`

**인수 조건**:
- [ ] 최소 5개 공식 템플릿
- [ ] 각 템플릿 3-5개 노드 포함
- [ ] 시드 스크립트 실행 가능

---

## M4: 통합 & 배포

### [] Phase 4, T4.1: E2E 테스트 작성

**담당**: test-specialist

**Git Worktree 설정**:
```bash
git worktree add ../claudeflow-phase4-e2e -b phase/4-e2e
cd ../claudeflow-phase4-e2e
```

**작업 내용**:
- Playwright 설정
- 핵심 사용자 흐름 E2E 테스트
  - 로그인 → 대시보드
  - 템플릿 선택 → 에디터
  - 노드 추가 → 연결 → Export

**산출물**:
- `frontend/e2e/auth.spec.ts`
- `frontend/e2e/workflow-editor.spec.ts`
- `frontend/e2e/export.spec.ts`
- `frontend/playwright.config.ts`

**인수 조건**:
- [ ] 3개 핵심 플로우 E2E 테스트
- [ ] CI에서 자동 실행 가능

---

### [] Phase 4, T4.2: CI/CD 파이프라인

**담당**: backend-specialist

**작업 내용**:
- GitHub Actions 워크플로우
  - 린트 & 타입 체크
  - 단위 테스트
  - E2E 테스트
  - Docker 빌드

**산출물**:
- `.github/workflows/ci.yml`
- `.github/workflows/deploy.yml`

**인수 조건**:
- [ ] PR 시 자동 테스트
- [ ] main 병합 시 자동 배포

---

### [] Phase 4, T4.3: 배포 설정

**담당**: backend-specialist

**작업 내용**:
- 프론트엔드: Vercel 배포
- 백엔드: Railway/Fly.io 배포
- 환경 변수 설정
- 도메인 연결

**산출물**:
- `vercel.json`
- `fly.toml` 또는 Railway 설정
- 배포 문서

**인수 조건**:
- [ ] 프론트엔드 배포 URL 동작
- [ ] 백엔드 API URL 동작
- [ ] CORS 설정 완료
- [ ] 환경 변수 프로덕션 설정

---

## 의존성 그래프

```mermaid
flowchart TD
    subgraph M0["M0: 프로젝트 셋업"]
        T01[T0.1: 프로젝트 구조]
        T02[T0.2: 백엔드 초기화]
        T03[T0.3: 프론트엔드 초기화]
        T04[T0.4: Supabase 설정]
    end

    subgraph M05["M0.5: 계약 & 테스트"]
        T051[T0.5.1: API 계약]
        T052[T0.5.2: BE 테스트 RED]
        T053[T0.5.3: FE 테스트 RED]
    end

    subgraph M1["M1: FEAT-0 공통흐름"]
        T11[T1.1: 로그인 BE]
        T12[T1.2: 로그인 FE]
        T13[T1.3: User DB]
        T14[T1.4: 온보딩]
    end

    subgraph M2["M2: FEAT-1 에디터"]
        T21[T2.1: Workflow BE]
        T22[T2.2: AgentNode BE]
        T23[T2.3: Canvas]
        T24[T2.4: 노드 팔레트]
        T25[T2.5: 연결선]
        T26[T2.6: 편집 패널]
        T27[T2.7: Export BE]
        T28[T2.8: Export FE]
    end

    subgraph M3["M3: 템플릿"]
        T31[T3.1: Template BE]
        T32[T3.2: 갤러리 UI]
        T33[T3.3: 시드 데이터]
    end

    subgraph M4["M4: 통합 & 배포"]
        T41[T4.1: E2E 테스트]
        T42[T4.2: CI/CD]
        T43[T4.3: 배포]
    end

    T01 --> T02 & T03 & T04
    T02 & T03 & T04 --> T051
    T051 --> T052 & T053

    T052 --> T11
    T053 --> T12
    T052 --> T13
    T053 --> T14

    T11 -.->|Mock| T12
    T13 --> T11

    T052 --> T21 & T22
    T053 --> T23 & T24 & T25 & T26

    T21 -.->|Mock| T23
    T21 --> T22
    T23 --> T24 & T25 & T26
    T21 --> T27
    T27 -.->|Mock| T28

    T052 --> T31
    T31 -.->|Mock| T32
    T31 --> T33

    T28 & T32 --> T41
    T41 --> T42 --> T43
```

---

## 병렬 실행 가능 태스크

| Phase | 병렬 실행 가능 | 설명 |
|-------|---------------|------|
| Phase 0 | T0.2, T0.3, T0.4 | 프로젝트 초기화 후 동시 진행 |
| Phase 0 | T0.5.2, T0.5.3 | API 계약 정의 후 동시 진행 |
| Phase 1 | T1.1, T1.3 | 백엔드 인증 + DB 동시 |
| Phase 1 | T1.2, T1.4 | 프론트엔드 로그인 + 온보딩 동시 (Mock 사용) |
| Phase 2 | T2.1, T2.2 | 백엔드 Workflow + AgentNode 동시 |
| Phase 2 | T2.3, T2.4, T2.5, T2.6 | 프론트엔드 컴포넌트 동시 (Mock 사용) |
| Phase 2 | T2.7, T2.8 | Export BE/FE 동시 (Mock 사용) |
| Phase 3 | T3.1, T3.3 | 템플릿 BE + 시드 데이터 동시 |

---

## 검증 명령어 요약

```bash
# 백엔드 테스트
cd backend
pytest --cov=app --cov-report=term-missing
ruff check .
mypy app/

# 프론트엔드 테스트
cd frontend
npm run test -- --coverage
npm run lint
npm run type-check

# E2E 테스트
cd frontend
npx playwright test

# 전체 빌드 확인
docker-compose up --build
```
