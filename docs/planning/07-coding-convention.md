# Coding Convention & AI Collaboration Guide

> 고품질/유지보수/보안을 위한 인간-AI 협업 운영 지침서입니다.
> ClaudeFlow 프로젝트 전용 코딩 컨벤션입니다.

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

## 1. 핵심 원칙

### 1.1 신뢰하되, 검증하라 (Trust but Verify)

AI가 생성한 코드는 반드시 검증해야 합니다:

- [ ] **코드 리뷰**: 생성된 코드 직접 확인
- [ ] **테스트 실행**: 자동화 테스트 통과 확인
- [ ] **보안 검토**: 민감 정보 노출 여부 확인
- [ ] **동작 확인**: 실제로 실행하여 기대 동작 확인

### 1.2 최종 책임은 인간에게

- AI는 도구이고, 최종 결정과 책임은 개발자에게 있습니다
- 이해하지 못하는 코드는 사용하지 않습니다
- 의심스러운 부분은 반드시 질문합니다

### 1.3 TDD 우선 (Test-Driven Development)

- 테스트 먼저 작성 (RED)
- 테스트 통과하는 최소 코드 구현 (GREEN)
- 리팩토링 (REFACTOR)

---

## 2. 프로젝트 구조

### 2.1 디렉토리 구조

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
│   │   ├── __init__.py
│   │   ├── main.py              # FastAPI 앱 진입점
│   │   ├── config.py            # 환경 설정
│   │   ├── database.py          # DB 연결
│   │   ├── models/              # SQLAlchemy 모델
│   │   │   ├── __init__.py
│   │   │   ├── user.py
│   │   │   ├── workflow.py
│   │   │   └── template.py
│   │   ├── schemas/             # Pydantic 스키마
│   │   │   ├── __init__.py
│   │   │   ├── auth.py
│   │   │   ├── workflow.py
│   │   │   └── template.py
│   │   ├── routers/             # API 라우터
│   │   │   ├── __init__.py
│   │   │   ├── auth.py
│   │   │   ├── workflow.py
│   │   │   └── template.py
│   │   ├── services/            # 비즈니스 로직
│   │   │   ├── __init__.py
│   │   │   ├── auth_service.py
│   │   │   ├── workflow_service.py
│   │   │   ├── template_service.py
│   │   │   └── export_service.py  # 마크다운 생성
│   │   └── utils/
│   │       └── markdown_generator.py
│   ├── tests/
│   │   ├── conftest.py          # pytest 설정
│   │   ├── factories/           # 테스트 데이터 팩토리
│   │   └── api/
│   │       ├── test_auth.py
│   │       ├── test_workflow.py
│   │       └── test_template.py
│   ├── alembic/                 # DB 마이그레이션
│   ├── pyproject.toml
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   │   ├── main.tsx             # React 진입점
│   │   ├── App.tsx
│   │   ├── components/
│   │   │   ├── common/          # 공통 컴포넌트
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Input.tsx
│   │   │   │   ├── Card.tsx
│   │   │   │   └── index.ts
│   │   │   ├── layout/          # 레이아웃
│   │   │   │   ├── Header.tsx
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   └── PropertiesPanel.tsx
│   │   │   └── workflow/        # 워크플로우 에디터
│   │   │       ├── Canvas.tsx
│   │   │       ├── AgentNode.tsx
│   │   │       ├── NodePalette.tsx
│   │   │       └── index.ts
│   │   ├── pages/
│   │   │   ├── Landing.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Editor.tsx
│   │   │   └── TemplateGallery.tsx
│   │   ├── hooks/
│   │   │   ├── useWorkflow.ts
│   │   │   ├── useAuth.ts
│   │   │   └── useExport.ts
│   │   ├── stores/              # Zustand 스토어
│   │   │   ├── authStore.ts
│   │   │   ├── workflowStore.ts
│   │   │   └── uiStore.ts
│   │   ├── services/            # API 호출
│   │   │   ├── api.ts           # Axios 인스턴스
│   │   │   ├── authService.ts
│   │   │   ├── workflowService.ts
│   │   │   └── templateService.ts
│   │   ├── types/               # TypeScript 타입
│   │   │   └── index.ts
│   │   ├── utils/
│   │   │   └── helpers.ts
│   │   └── mocks/               # MSW 모킹
│   │       ├── handlers/
│   │       └── data/
│   │   └── styles/
│   │       └── globals.css
│   ├── __tests__/
│   ├── e2e/                     # Playwright E2E
│   ├── public/
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   ├── package.json
│   └── Dockerfile
│
├── docs/
│   └── planning/                # 소크라테스 산출물
│       ├── 01-prd.md
│       ├── 02-trd.md
│       ├── 03-user-flow.md
│       ├── 04-database-design.md
│       ├── 05-design-system.md
│       ├── 06-tasks.md          # tasks-generator 생성
│       └── 07-coding-convention.md
│
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

### 2.2 네이밍 규칙

| 대상 | 규칙 | 예시 |
|------|------|------|
| 파일 (React 컴포넌트) | PascalCase | `AgentNode.tsx` |
| 파일 (훅, 유틸) | camelCase | `useWorkflow.ts` |
| 파일 (Python) | snake_case | `workflow_service.py` |
| React 컴포넌트 | PascalCase | `AgentNode` |
| 함수/변수 (JS/TS) | camelCase | `getWorkflowById` |
| 함수/변수 (Python) | snake_case | `get_workflow_by_id` |
| 상수 | UPPER_SNAKE_CASE | `MAX_NODES_COUNT` |
| CSS 클래스 | kebab-case | `agent-node-header` |
| 타입/인터페이스 | PascalCase | `WorkflowNode` |
| 환경 변수 | UPPER_SNAKE_CASE | `SUPABASE_URL` |

---

## 3. 아키텍처 원칙

### 3.1 뼈대 먼저 (Skeleton First)

1. 전체 구조를 먼저 잡고
2. 빈 함수/컴포넌트로 스켈레톤 생성
3. 하나씩 구현 채워나가기

### 3.2 작은 모듈로 분해

| 대상 | 권장 라인 수 | 초과 시 |
|------|-------------|--------|
| 파일 | ≤ 200줄 | 분리 검토 |
| 함수 | ≤ 30줄 | 헬퍼로 분리 |
| React 컴포넌트 | ≤ 150줄 | 서브 컴포넌트로 분리 |

### 3.3 관심사 분리

**프론트엔드:**
| 레이어 | 역할 | 위치 |
|--------|------|------|
| UI | 화면 표시, 사용자 인터랙션 | `components/`, `pages/` |
| 상태 | 클라이언트 상태 관리 | `stores/` (Zustand) |
| 서비스 | API 통신 | `services/` |
| 유틸 | 순수 함수 | `utils/` |

**백엔드:**
| 레이어 | 역할 | 위치 |
|--------|------|------|
| Router | HTTP 요청 처리 | `routers/` |
| Schema | 요청/응답 검증 | `schemas/` (Pydantic) |
| Service | 비즈니스 로직 | `services/` |
| Model | DB 스키마 | `models/` (SQLAlchemy) |

---

## 4. 프론트엔드 규칙

### 4.1 React 컴포넌트

```tsx
// ✅ 좋은 예: 함수형 컴포넌트 + TypeScript
interface AgentNodeProps {
  id: string;
  name: string;
  onSelect: (id: string) => void;
}

export function AgentNode({ id, name, onSelect }: AgentNodeProps) {
  const handleClick = useCallback(() => {
    onSelect(id);
  }, [id, onSelect]);

  return (
    <div className="agent-node" onClick={handleClick}>
      <h3 className="agent-node-header">{name}</h3>
    </div>
  );
}
```

### 4.2 상태 관리 (Zustand)

```typescript
// stores/workflowStore.ts
import { create } from 'zustand';
import type { Node, Edge } from 'reactflow';

interface WorkflowState {
  nodes: Node[];
  edges: Edge[];
  selectedNodeId: string | null;

  // Actions
  setNodes: (nodes: Node[]) => void;
  setEdges: (edges: Edge[]) => void;
  selectNode: (id: string | null) => void;
  addNode: (node: Node) => void;
  removeNode: (id: string) => void;
}

export const useWorkflowStore = create<WorkflowState>((set) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,

  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),
  selectNode: (id) => set({ selectedNodeId: id }),
  addNode: (node) => set((state) => ({ nodes: [...state.nodes, node] })),
  removeNode: (id) => set((state) => ({
    nodes: state.nodes.filter((n) => n.id !== id),
  })),
}));
```

### 4.3 API 호출

```typescript
// services/api.ts
import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 인터셉터: 토큰 자동 첨부
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

---

## 5. 백엔드 규칙

### 5.1 FastAPI 라우터

```python
# routers/workflow.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas.workflow import WorkflowCreate, WorkflowResponse
from app.services.workflow_service import WorkflowService

router = APIRouter(prefix="/api/v1/workflows", tags=["workflows"])

@router.post("/", response_model=WorkflowResponse)
async def create_workflow(
    workflow: WorkflowCreate,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user_id),
) -> WorkflowResponse:
    """워크플로우 생성"""
    service = WorkflowService(db)
    return await service.create(workflow, user_id)
```

### 5.2 Pydantic 스키마

```python
# schemas/workflow.py
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class WorkflowBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None

class WorkflowCreate(WorkflowBase):
    nodes: list[dict] = Field(default_factory=list)
    edges: list[dict] = Field(default_factory=list)

class WorkflowResponse(WorkflowBase):
    id: str
    user_id: str
    nodes: list[dict]
    edges: list[dict]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
```

### 5.3 서비스 레이어

```python
# services/workflow_service.py
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.workflow import Workflow
from app.schemas.workflow import WorkflowCreate

class WorkflowService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, data: WorkflowCreate, user_id: str) -> Workflow:
        workflow = Workflow(
            user_id=user_id,
            name=data.name,
            description=data.description,
            nodes=data.nodes,
            edges=data.edges,
        )
        self.db.add(workflow)
        await self.db.commit()
        await self.db.refresh(workflow)
        return workflow

    async def get_by_id(self, workflow_id: str, user_id: str) -> Workflow | None:
        result = await self.db.execute(
            select(Workflow)
            .where(Workflow.id == workflow_id)
            .where(Workflow.user_id == user_id)
        )
        return result.scalar_one_or_none()
```

---

## 6. AI 소통 원칙

### 6.1 하나의 채팅 = 하나의 작업

- 한 번에 하나의 명확한 작업만 요청
- 작업 완료 후 다음 작업 진행
- 컨텍스트가 길어지면 새 대화 시작

### 6.2 컨텍스트 명시

**좋은 예:**
```
## 작업
TASKS.md의 T1.2 구현: WorkflowService.create() 메서드

## 참조 문서
- 04-database-design.md: WORKFLOW 엔티티
- 02-trd.md: 섹션 7 테스트 전략

## 제약 조건
- SQLAlchemy 2.0 비동기 문법 사용
- Pydantic v2 스키마 사용
- pytest로 테스트 작성

## 예상 결과
- backend/app/services/workflow_service.py
- backend/tests/api/test_workflow.py
```

**나쁜 예:**
```
워크플로우 저장 API 만들어줘
```

### 6.3 오류 로그 공유 양식

```
## 에러
[전체 에러 메시지 복사]

## 관련 코드
[해당 코드 스니펫]

## 재현 단계
1. ...
2. ...

## 시도한 해결책
- ...
```

---

## 7. 보안 체크리스트

### 7.1 절대 금지

- [ ] **하드코딩 금지**: API 키, 비밀번호, 토큰 등 민감 정보
- [ ] **.env 커밋 금지**: .gitignore에 추가
- [ ] **SQL Injection 금지**: ORM 파라미터 바인딩 필수
- [ ] **XSS 금지**: 사용자 입력 그대로 출력 금지

### 7.2 필수 적용

- [ ] 모든 사용자 입력은 서버에서 검증 (Pydantic)
- [ ] HTTPS 사용
- [ ] CORS 설정 (허용 도메인만)
- [ ] 인증된 요청만 민감 API 접근 (Supabase RLS)

### 7.3 환경 변수 관리

```bash
# .env.example (커밋 O)
VITE_API_URL=http://localhost:8000
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

DATABASE_URL=postgresql://user:password@localhost:5432/claudeflow
SUPABASE_JWT_SECRET=your-jwt-secret

# .env (커밋 X)
# 실제 값 입력
```

---

## 8. 테스트 규칙

### 8.1 테스트 실행 명령어

```bash
# 백엔드 단위 테스트
cd backend && pytest -v

# 백엔드 커버리지
cd backend && pytest --cov=app --cov-report=term-missing

# 프론트엔드 단위 테스트
cd frontend && npm run test

# E2E 테스트
cd frontend && npx playwright test

# 전체 테스트 (CI)
docker-compose run backend pytest
docker-compose run frontend npm run test
```

### 8.2 테스트 파일 네이밍

| 대상 | 파일명 | 위치 |
|------|--------|------|
| 백엔드 API | `test_workflow.py` | `backend/tests/api/` |
| 프론트엔드 유닛 | `AgentNode.test.tsx` | `frontend/__tests__/` |
| E2E | `workflow-editor.spec.ts` | `frontend/e2e/` |

---

## 9. Git 워크플로우

### 9.1 브랜치 전략

```
main                    # 프로덕션
├── develop             # 개발 통합
│   ├── feature/feat-0-auth-be
│   ├── feature/feat-0-auth-fe
│   ├── feature/feat-1-workflow-be
│   ├── feature/feat-1-workflow-fe
│   └── fix/edge-connection-bug
```

### 9.2 커밋 메시지 형식

```
<type>(<scope>): <subject>

[body]

[footer]
```

**타입:**
| 타입 | 설명 |
|------|------|
| `feat` | 새 기능 |
| `fix` | 버그 수정 |
| `refactor` | 리팩토링 (기능 변경 없음) |
| `test` | 테스트 추가/수정 |
| `docs` | 문서 변경 |
| `style` | 포맷팅 (세미콜론 등) |
| `chore` | 빌드, 설정 변경 |

**예시:**
```
feat(workflow): 에이전트 노드 드래그앤드롭 구현

- React Flow 커스텀 노드 생성
- 사이드바에서 캔버스로 드래그 지원
- 노드 위치 자동 저장

Closes #12
FEAT-1 T1.3 구현 완료
```

---

## 10. 코드 품질 도구

### 10.1 필수 도구

| 도구 | 프론트엔드 | 백엔드 |
|------|-----------|--------|
| 린터 | ESLint | Ruff |
| 포매터 | Prettier | Ruff (format) |
| 타입 체크 | TypeScript | mypy |

### 10.2 설정 파일

**ESLint (.eslintrc.cjs):**
```javascript
module.exports = {
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
    'prettier',
  ],
  rules: {
    'react/react-in-jsx-scope': 'off',
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
  },
};
```

**Ruff (pyproject.toml):**
```toml
[tool.ruff]
line-length = 100
target-version = "py311"

[tool.ruff.lint]
select = ["E", "F", "I", "UP"]
ignore = ["E501"]
```

### 10.3 Pre-commit 훅

```yaml
# .pre-commit-config.yaml
repos:
  - repo: local
    hooks:
      - id: frontend-lint
        name: Frontend Lint
        entry: bash -c 'cd frontend && npm run lint'
        language: system
        files: ^frontend/

      - id: backend-lint
        name: Backend Lint
        entry: bash -c 'cd backend && ruff check .'
        language: system
        files: ^backend/
```

---

## Decision Log

| ID | 항목 | 선택 | 근거 | 영향 |
|----|------|------|------|------|
| D-24 | 상태관리 | Zustand | 가볍고 보일러플레이트 적음 | 스토어 구조 |
| D-25 | 린터 | ESLint + Ruff | 각 언어 표준 | CI 설정 |
| D-26 | 테스트 | pytest + Vitest | 각 언어 표준, 빠른 실행 | 테스트 구조 |
| D-27 | 커밋 형식 | Conventional Commits | 자동 체인지로그, 가독성 | 커밋 메시지 |
