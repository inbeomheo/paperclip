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
App.tsx (전역 상태/라우팅/키보드 단축키)
    ↓
useInventoryData 훅 (materials, transactions, suppliers 상태 관리)
    ├→ localStorage (로컬 모드)
    └→ services/supabase.ts (클라우드 모드)
         ├→ Firebase (이미지 저장소)
         └→ Gemini API (AI 분석)
```

### 핵심 파일
| 파일 | 역할 |
|------|------|
| `hooks/useInventoryData.ts` | 핵심 데이터 관리 (CRUD, 재고 계산, Undo 스택) |
| `hooks/inventory/useBackup.ts` | 로컬 + 클라우드 백업 |
| `hooks/inventory/useImportData.ts` | CSV/Excel 임포트 |
| `hooks/app/` | 앱 모달 상태, 탭 네비게이션, 키보드 단축키 |
| `contexts/ModalContext.tsx` | 전역 모달 상태 관리 (12개+ 모달 통합) |
| `selectors/inventorySelectors.ts` | 파생 데이터 계산 중앙화 (발주 필터, 통계) |
| `services/supabase.ts` | Supabase 실시간 구독 및 DB 연동 |
| `services/firebase.ts` | Firebase Storage 이미지 업로드 |
| `services/geminiService.ts` | Google Gemini API (성적서 AI 분석) |
| `services/export/` | Excel/PDF 내보내기 |

### 모듈화된 컴포넌트

대형 컴포넌트는 하위 디렉토리로 분해됨:

```
components/
├── inventory/          # InventoryList 분해
│   ├── hooks/          # 6개 훅 (필터, 선택, 컬럼, 편집, 키보드, 테이블)
│   └── InventoryGrid, InventoryPagination, InventoryFloatingBar
├── history/            # TransactionHistory 분해
│   ├── hooks/          # useAttachmentManager, useTransactionFilters
│   └── TransactionHistoryTable, AttachmentGalleryModal
├── transactions/       # TransactionModal 분해
│   ├── hooks/          # useTransactionFormState, useTransactionAttachments
│   └── TransactionItemEditor, AttachmentPreview
├── orders/             # OrderManagement 분해
│   └── OrderStatsDashboard, OrderHistoryModal
├── manual/             # Manual 분해
│   ├── sections/       # 11개 섹션 컴포넌트 (앱 사이드바 탭 순서 기준)
│   └── ManualPrimitives
├── mobile/             # 모바일 전용 뷰 (/m 경로)
├── import/             # ImportModal 분해
└── ui/                 # 재사용 UI (EmptyState, HighlightText, command, dialog)
```

### 공통 유틸리티 (`utils/`)

```
utils/
├── commonHelpers.ts   # naturalSort, getMaterialName, getSupplierName, getStockStatus
├── dateHelpers.ts     # getSevenDaysAgo, getDaysDiff, formatDateKorean, isDateDelayed
├── retryHelpers.ts    # withRetry (지수 백오프), getErrorMessage (사용자 친화적 에러)
├── typeGuards.ts      # 타입 가드 함수
├── date.ts            # 로컬 날짜 키 변환 (ISO 8601)
├── file.ts            # 파일 → Base64 변환
├── validation.ts      # 자재/필드 검증
├── exceljsLoader.ts   # ExcelJS CDN 동적 로드 (번들 최적화)
└── index.ts           # 통합 export
```

**주의:** 컴포넌트에서 중복 정의하지 말고 `utils/`에서 import

### 거래 타입
```typescript
TransactionType.ORDER    // 발주 (재고 -0, 대기+)
TransactionType.INBOUND  // 입고 (재고 +, 발주 완료처리 가능)
TransactionType.OUTBOUND // 출고 (재고 -)
TransactionType.TRANSFER // 이동 (위치 변경)
TransactionType.RETURN   // 반납 (재고 +)
```

### 번들 구조 (Code Splitting)

`vite.config.ts`에서 manualChunks로 분리됨:
- `vendor-supabase`: Supabase 클라이언트
- `vendor-charts`: Recharts
- `vendor-ui`: Lucide icons
- `vendor-google`: @google/genai
- `vendor-motion`: motion
- ExcelJS: CDN 동적 로드 (`utils/exceljsLoader.ts`)

### 타입 구조 (`types/` 디렉토리)

```
types/
├── index.ts          # 타입 export
├── common.ts         # TransactionType, MaterialCategory enum
├── material.ts       # Material, MaterialCreate, MaterialUpdate
├── supplier.ts       # Supplier 관련 타입
├── transaction.ts    # BaseTransaction + Discriminated Union (5가지 거래 타입)
├── backup.ts         # BackupData, LocalBackupInfo
└── app.ts            # 앱 전역 타입
```

## 규칙

### 개발 워크플로우
1. 변경 전 관련 파일 확인
2. 테스트 실행: `npm test`
3. 빌드 검증: `npm run build`

### 금지 사항
- 하드코딩된 API 키 (.env.local 사용)
- 사용자 확인 없이 데이터 삭제/마이그레이션
- 요청하지 않은 기능 추가 (과잉구현)

### 키보드 단축키 (데스크톱)
- `1-9`: 탭 전환
- `N`: 새 작업 등록
- `/`: 검색 포커스
- `?`: 단축키 도움말
- `ESC`: 모달 닫기
- 테이블: `↑↓` 이동, `Enter` 상세, `Space` 선택, `Ctrl+A` 전체선택

### 스타일
- Tailwind CSS (Apple-style 디자인 시스템)
- 다크모드: `dark:` 접두사, 배경 `bg-slate-50 dark:bg-slate-900` 기준
- 페이지 래퍼 패딩: `p-4 md:p-6` 통일
- 다크모드 행 선택색: `dark:bg-brand-500/25` (가시성 확보)
- 텍스트 드래그 선택: `dark:selection:bg-brand-500/50 dark:selection:text-white`
- 모바일 최적화: 터치 영역 44px 이상

## 환경 변수

`.env.local`:
```
GEMINI_API_KEY=your_api_key_here
```

Supabase/Firebase 설정은 앱 내 설정 UI에서 동적 연결

## 테스트 구조

```
src/__tests__/
├── setup.ts              # Vitest 설정 (MSW 초기화)
├── hooks/                # useInventoryData 훅 테스트
└── mocks/                # MSW 모의 응답

tests/                    # Playwright E2E 테스트
├── fixtures/seedData.ts  # 시드 기반 대량 데이터 생성기 (200자재, 30거래처, 500거래)
├── navigation.spec.ts    # 사이드바 탭 전환
├── inventory.spec.ts     # 자재 관리 (로드, 필터링, 뷰 전환)
├── new-task.spec.ts      # 새 작업 등록 (입고/출고/발주)
├── suppliers.spec.ts     # 거래처 관리
├── ui-ux.spec.ts         # 다크모드, 키보드 단축키
├── smoke.spec.ts         # 스모크 테스트
├── pagination-check.spec.ts  # 페이지네이션 UI
├── large-data-*.spec.ts  # 대량 데이터 E2E 29건 (탭별 7개 파일)
└── screenshots/          # 테스트 스크린샷

specs/                    # 테스트 계획 문서
└── pipemaster-test-plan.md  # 10개 영역, P0~P3 우선순위
```

- MSW (@2.12.7)로 API 모킹
- Desktop Chrome (1920x1080) + Mobile (375x667) E2E 테스트
- 대량 데이터 테스트: `--workers=4` 권장 (8 workers 시 dev 서버 타임아웃 발생)

### Playwright E2E 작성 시 주의사항

- **사이드바 탭 클릭**: `clickSidebarTab(page, '탭명')` 사용 — `aside nav` 스코핑으로 대시보드 카드 버튼과 구분
- **Tailwind 클래스 셀렉터 금지**: `dark:bg-slate-700/50` 등은 이스케이핑 문제로 Playwright에서 동작 안 함 → `getByRole`, `getByText` 사용
- **`getByText('탭명')` 단독 사용 금지**: 사이드바 + 브레드크럼에 동일 텍스트가 존재하여 strict mode violation 발생 → `locator('main').getByText()` 또는 `locator('aside nav').getByRole()` 스코핑 필수
- **숨겨진 `<option>` 주의**: `getByText('파이프')` 등이 `<select>` 내부 `<option>`과 매칭될 수 있음 → `locator('main td, main div').filter({ hasText: /패턴/ })` 사용
- **data-testid 사용 시**: 실제 컴포넌트에 해당 testid가 존재하는지 확인 후 사용. 없는 testid를 가정하면 CI에서 실패
- **UI 변경 후 테스트 동기화 필수**: 탭/버튼 추가·제거 시 관련 E2E 테스트를 반드시 함께 수정
- **localStorage 키**: `pipeMaster_materials`, `pipeMaster_transactions`, `pipeMaster_suppliers`
- **페이지네이션**: 자재 현황 10건/페이지, 입출고 이력 20건/페이지
- **시드 데이터**: `tests/fixtures/seedData.ts` — 결정적 랜덤으로 항상 동일한 데이터 생성

## GitHub Agents

`.github/agents/` 에 Playwright 테스트 관련 Claude 에이전트 정의:
- `playwright-test-generator.agent.md` - E2E 테스트 생성
- `playwright-test-healer.agent.md` - 테스트 오류 수정
- `playwright-test-planner.agent.md` - 테스트 계획

## 패턴 및 컨벤션

### Selectors 패턴 (파생 데이터 중앙화)
```typescript
import { getActiveOrders, getDelayedOrders } from '../selectors/inventorySelectors';
// 여러 컴포넌트에서 중복되는 계산을 selectors/에서 통합 관리
```

### AI API 호출 시 재시도
```typescript
import { withRetry, getErrorMessage } from '../utils';

const result = await withRetry(
  () => analyzeTestReport(fileData, 'application/pdf'),
  { maxRetries: 3, initialDelayMs: 2000, maxDelayMs: 15000 }
);
```

### 모달 상태 관리 (Discriminated Union)
```typescript
type ModalState =
  | { type: 'none' }
  | { type: 'history'; order: Transaction }
  | { type: 'edit'; orderId: string };

const [modal, setModal] = useState<ModalState>({ type: 'none' });
```

### useMemo 최적화
여러 통계를 계산할 때 단일 순회로 통합:
```typescript
const allStats = useMemo(() => {
  // 6개 useMemo 대신 1개로 통합, 단일 순회
  transactions.forEach(tx => { ... });
  return { stat1, stat2, stat3 };
}, [deps]);
```

## 개발 기록

- `WORKLOG.md`: 버그 수정 내역 및 배운 점 기록
- 각 수정사항에 영향받는 파일과 라인 번호 명시

