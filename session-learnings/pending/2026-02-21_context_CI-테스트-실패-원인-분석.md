---
category: context
severity: moderate
tools_involved: [playwright, github-actions]
target: CLAUDE.md
date: 2026-02-21
---

## 상황
GitHub Actions CI에서 Playwright E2E 테스트 9건이 지속 실패. 72/82 통과, 9 실패.

## 실패 원인 3가지

### 1. UI 변경 후 테스트 미동기화
- 발주 관리 탭바를 제거하고 상태 카드로 교체했는데, 테스트는 여전히 `getByRole('button', { name: '진행 중 (0)' })` (탭바 버튼)을 클릭하려 함
- 입출고 이력에 유형 필터 탭을 추가했는데, 기존 테스트는 테이블 헤더만 확인 → 빈 데이터에서 테이블이 숨겨져 실패

### 2. strict mode violation (텍스트 중복)
- `getByText('자재 현황')`이 사이드바 버튼 + 상단 브레드크럼 2곳에서 매칭
- 브레드크럼(`홈 / 탭명`)이 추가된 후 모든 탭명이 2곳에 존재하게 됨
- 해결: `page.locator('main').getByText()` 또는 `page.locator('aside nav').getByRole()` 스코핑 필수

### 3. data-testid 누락
- smoke.spec.ts가 `getByTestId('nav-dashboard')`, `getByTestId('top-import-button')` 등을 사용
- 실제 컴포넌트에는 이 testid가 없었음 (테스트 작성 시 가정한 것)
- 해결: testid 의존 대신 `getByRole`, `getByPlaceholder`, `aside nav` 스코핑 사용

## 교훈
1. **UI 변경 시 관련 E2E 테스트를 반드시 함께 수정해야 함** — 컴포넌트 수정 후 `npx playwright test` 로컬 실행 필수
2. **`getByText('탭명')` 패턴 금지** — 사이드바+브레드크럼 중복 매칭. 항상 `locator('main')` 또는 `locator('aside nav')` 스코핑
3. **존재하지 않는 data-testid를 테스트에 쓰면 안 됨** — 실제 컴포넌트에 testid가 있는지 확인 후 사용
4. **CI 실패를 방치하면 신뢰도 0이 됨** — 실패하는 테스트는 즉시 수정하거나 skip 처리

## 반영 제안
CLAUDE.md "Playwright E2E 작성 시 주의사항"에 추가:
> - UI 변경(탭/버튼 추가·제거) 후 반드시 관련 E2E 테스트 동기화
> - getByText('탭명') 금지 → locator('main') 또는 locator('aside nav') 스코핑 필수
> - data-testid 사용 시 실제 컴포넌트에 존재하는지 확인
