# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

배관자재 재고관리 웹 애플리케이션 (PipeMaster)
- React 19 + TypeScript + Vite
- Supabase (클라우드 동기화) + Firebase (이미지 스토리지) + Gemini API (AI 분석)
- 로컬 저장소(localStorage) 우선 모드, 클라우드는 선택적 연결
- `/m` 경로: 모바일 조회 전용 간편 모드

## 명령어

```bash
npm run dev      # 개발 서버 (포트 3000, 0.0.0.0)
npm run build    # 프로덕션 빌드 (dist/)
npm run preview  # 빌드 미리보기
npm test         # Vitest 단위 테스트 (watch 모드)
npm run test:ui  # Vitest UI 대시보드
npm run test:coverage  # 커버리지 리포트
```

**테스트 실행:**
```bash
npm test                              # 전체 테스트 (watch 모드)
npm test -- --run                     # watch 모드 없이 1회 실행
npm test -- src/__tests__/hooks       # 특정 디렉토리만
npm test -- useInventoryData          # 파일명 패턴 매칭
```

**Playwright E2E 테스트:**
```bash
npm run dev &
npx playwright test                         # 전체 테스트
npx playwright test tests/navigation.spec.ts  # 단일 파일
npx playwright test --headed                # 브라우저 표시 모드
npx playwright test --project=chromium      # Desktop만
npx playwright test --project=mobile        # Mobile만
```

## 아키텍처

### 데이터 흐름
```
index.tsx
    ↓ (ModalProvider 래핑)
App.tsx (전역 상태/라우팅)
    ↓
useInventoryData 훅 (materials, transactions, suppliers 상태 관리)
    ↓
services/supabase.ts (클라우드 모드) 또는 localStorage (로컬 모드)
```

### 핵심 파일
| 파일 | 역할 |
|------|------|
| `types/` | 모듈화된 타입 정의 (`Material`, `Transaction`, `Supplier`, `TransactionType` enum) |
| `hooks/useInventoryData.ts` | 핵심 데이터 관리 (CRUD, 재고 계산, 백업, Undo 스택) |
| `contexts/ModalContext.tsx` | 전역 모달 상태 관리 |
| `services/supabase.ts` | Supabase 실시간 구독 및 DB 연동 |
| `services/firebase.ts` | Firebase Storage 이미지 업로드 |
| `services/geminiService.ts` | Google Gemini API (성적서 AI 분석) |
| `App.tsx` | 전역 상태, 라우팅, 키보드 단축키 처리 |
| `components/InventoryList.tsx` | 자재 관리 UI (테이블/그리드 뷰, Split View) |

### 모듈화된 컴포넌트

대형 컴포넌트는 하위 디렉토리로 분해됨:

```
components/
├── inventory/          # InventoryList 분해
│   ├── types.ts, constants.ts
│   ├── hooks/          # useInventoryFilters, Selection, Columns, Editing, Keyboard
│   └── InventoryGrid, InventoryPagination, InventoryFloatingBar
├── import/             # ImportModal 분해
├── orders/             # OrderManagement 분해
└── mobile/             # 모바일 전용 뷰 (/m 경로)
```

### 공통 유틸리티 (`utils/`)

`commonHelpers.ts`, `dateHelpers.ts`, `retryHelpers.ts`, `typeGuards.ts`
- 컴포넌트에서 중복 정의하지 말고 `utils/`에서 import

### 거래 타입
```typescript
TransactionType.ORDER    // 발주 (재고 -0, 대기+)
TransactionType.INBOUND  // 입고 (재고 +, 발주 완료처리 가능)
TransactionType.OUTBOUND // 출고 (재고 -)
TransactionType.TRANSFER // 이동 (위치 변경)
TransactionType.RETURN   // 반납 (재고 +)
```

### 번들 구조 (Code Splitting)

`vite.config.ts`에서 manualChunks로 분리: `vendor-supabase`, `vendor-charts`, `vendor-ui`, `vendor-google`, ExcelJS (동적 import)

## 규칙

### 개발 워크플로우
1. 변경 전 관련 파일 확인
2. 테스트 실행: `npm test`
3. 빌드 검증: `npm run build`

### 키보드 단축키 (데스크톱)
- `1-9`: 탭 전환, `N`: 새 작업, `/`: 검색, `?`: 도움말, `ESC`: 모달 닫기
- 테이블: `↑↓` 이동, `Enter` 상세, `Space` 선택, `Ctrl+A` 전체선택

### 스타일
- Tailwind CSS (Apple-style 디자인 시스템)
- 다크모드: `dark:` 접두사
- 모바일: 터치 영역 44px 이상

## 환경 변수

`.env.local`: `GEMINI_API_KEY=your_api_key_here`

Supabase/Firebase 설정은 앱 내 설정 UI에서 동적 연결

## 테스트 구조

- `src/__tests__/`: Vitest 단위 테스트 (MSW @2.12.7 API 모킹)
- `tests/`: Playwright E2E (Desktop 1920x1080 + Mobile 375x667)
- `specs/`: 테스트 계획 문서
- CI: GitHub Actions 자동 실행 (PR/push to main)

## 패턴

### AI API 호출 시 재시도
```typescript
import { withRetry, getErrorMessage } from '../utils';
const result = await withRetry(() => analyzeTestReport(fileData, 'application/pdf'),
  { maxRetries: 3, initialDelayMs: 2000, maxDelayMs: 15000 });
```

### 모달 상태 관리 (Discriminated Union)
```typescript
type ModalState =
  | { type: 'none' }
  | { type: 'history'; order: Transaction }
  | { type: 'edit'; orderId: string };
```

### useMemo 최적화
여러 통계 계산 시 단일 순회로 통합 (6개 useMemo → 1개)

## 개발 기록

- `WORKLOG.md`: 버그 수정 내역 및 배운 점 기록
