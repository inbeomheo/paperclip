---
description: Agent lifecycle rules for creation, maintenance, and termination. Reference document for orchestrator.
---

## 에이전트 생성 조건

- 작업이 5개 이상의 파일을 포함할 때
- 병렬 작업이 가능할 때
- 전문화가 필요할 때

## 에이전트 종료 조건

- 3회 연속 잘못된 제안
- 컨텍스트 윈도우 > 85%
- 순환 편집 감지됨

## ClaudeFlow 에이전트 팀 구성

| 에이전트 | 역할 | 전문 영역 |
|---------|------|----------|
| `backend-specialist` | 서버 사이드 | FastAPI, Supabase, API |
| `frontend-specialist` | 클라이언트 사이드 | React, React Flow, Zustand |
| `database-specialist` | 데이터베이스 | Supabase 스키마, RLS, 마이그레이션 |
| `test-specialist` | 품질 보증 | pytest, Vitest, Playwright |

## 에이전트 호출 규칙

1. **Phase 0**: main 브랜치에서 직접 작업
2. **Phase 1+**: Git Worktree 필수 생성
3. **병렬 작업**: 의존성 없는 태스크는 동시 호출 가능
4. **완료 후**: 사용자 승인 없이 병합 금지

## 에이전트 간 통신

- 에이전트는 서로 직접 통신하지 않음
- 모든 조율은 오케스트레이터(`/orchestrate`)를 통해 진행
- 통합 검증은 `/integration-validator` 커맨드 사용
