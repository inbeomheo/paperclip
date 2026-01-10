# ClaudeFlow - 프로젝트 컨텍스트

## 프로젝트 개요

**ClaudeFlow**는 코딩 지식 없이도 Claude Code 서브에이전트를 시각적으로 설계하고 마크다운 지침을 자동 생성하는 도구입니다.

## 기술 스택

| 영역 | 기술 |
|------|------|
| 백엔드 | FastAPI (Python 3.11+) |
| 프론트엔드 | React 18 + Vite + TypeScript |
| 데이터베이스 | Supabase (PostgreSQL) |
| 노드 UI | React Flow |
| 상태 관리 | Zustand |
| 스타일링 | TailwindCSS |
| 테스트 | pytest, Vitest, Playwright |

## 디렉토리 구조

```
claudeflow/
├── .claude/
│   ├── agents/           # 서브에이전트 정의
│   └── commands/         # 커맨드 (오케스트레이터 포함)
├── backend/
│   ├── app/
│   │   ├── api/routes/   # API 엔드포인트
│   │   ├── core/         # 설정, Supabase 클라이언트
│   │   ├── schemas/      # Pydantic 스키마
│   │   └── services/     # 비즈니스 로직
│   └── tests/
├── frontend/
│   ├── src/
│   │   ├── api/          # API 클라이언트
│   │   ├── components/   # React 컴포넌트
│   │   ├── hooks/        # 커스텀 훅
│   │   ├── stores/       # Zustand 스토어
│   │   └── types/        # TypeScript 타입
│   └── public/
├── docs/planning/        # 기획 문서 (7개)
└── supabase/             # Supabase 마이그레이션
```

## 에이전트 팀

| 에이전트 | 역할 |
|---------|------|
| `/orchestrate` | 오케스트레이터 (커맨드) |
| `backend-specialist` | FastAPI, Supabase, API |
| `frontend-specialist` | React, React Flow, Zustand |
| `database-specialist` | Supabase 스키마, RLS |
| `test-specialist` | pytest, Vitest, Playwright |

## 개발 워크플로우

1. **Phase 0**: main 브랜치에서 직접 작업 (설정, 계약 정의)
2. **Phase 1+**: Git Worktree 생성 후 TDD 사이클 적용
3. **병합**: 사용자 승인 후에만 main 병합

## 주요 명령어

```bash
# 백엔드
cd backend
pip install -e ".[dev]"
uvicorn app.main:app --reload
pytest

# 프론트엔드
cd frontend
npm install
npm run dev
npm run test
```

## 기획 문서 위치

- `docs/planning/01-prd.md` - 제품 요구사항
- `docs/planning/02-trd.md` - 기술 요구사항
- `docs/planning/03-user-flow.md` - 사용자 흐름
- `docs/planning/04-database-design.md` - DB 설계
- `docs/planning/05-design-system.md` - 디자인 시스템
- `docs/planning/06-tasks.md` - 태스크 목록
- `docs/planning/07-coding-convention.md` - 코딩 컨벤션

---

## Lessons Learned

<!-- 난관 극복 시 여기에 기록 -->
