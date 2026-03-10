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

### 프로젝트 레이아웃 (비표준 구조)

소스 코드가 `src/`가 아닌 **프로젝트 루트**에 위치함. `src/`는 `__tests__/`만 포함.

```
/ (프로젝트 루트)
├── App.tsx, index.tsx, index.css      # 엔트리포인트
├── types.ts                           # types/ re-export (하위 호환)
├── components/                        # UI 컴포넌트
├── hooks/                             # 커스텀 훅
├── services/                          # 외부 서비스 연동
├── selectors/                         # 파생 데이터 계산
├── contexts/                          # React Context
├── utils/                             # 유틸리티 함수
├── lib/utils.ts                       # cn() — Tailwind 클래스 병합 (clsx + twMerge)
├── types/                             # TypeScript 타입 정의
├── data/changelog.ts                  # 업데이트 로그 데이터
├── src/__tests__/                     # Vitest 단위 테스트
└── tests/                             # Playwright E2E 테스트
```

**Path alias**: `@/*` → 프로젝트 루트 (tsconfig.json + vite.config.ts)

### 데이터 흐름
```
index.tsx
    ├→ /m 경로 → MobileApp (모바일 전용)
    └→ 기본 경로 → App.tsx
         ↓ (ModalProvider 래핑)
App.tsx (전역 상태/라우팅/키보드 단축키)
    ↓ (탭 컴포넌트는 모두 React.lazy 코드 스플리팅)
useInventoryData 훅 (materials, transactions, suppliers 상태 관리)
    ├→ localStorage (로컬 모드)
    └→ services/supabase.ts (클라우드 모드)
         ├→ Firebase (이미지 저장소)
         └→ Gemini API (AI 분석)
```

### 핵심 파일
| 파일 | 역할 |
|------|------|
| `App.tsx` | 메인 앱: 탭 라우팅, 모달 관리, 키보드 단축키. 탭 컴포넌트 9개를 React.lazy로 로드 |
| `hooks/useInventoryData.ts` | 핵심 데이터 관리 (CRUD, 재고 계산, Undo 스택) |
| `hooks/inventory/` | useMaterials, useSuppliers, useBackup, useImportData 분리 |
| `hooks/useDebouncedLocalStorage.ts` | localStorage 디바운스 저장 |
| `hooks/app/` | useAppModalState, useAppNavigationState, useAppShortcuts |
| `contexts/ModalContext.tsx` | 전역 모달 상태 관리 (12개+ 모달 통합) |
| `selectors/inventorySelectors.ts` | 파생 데이터 계산 중앙화 (발주 필터, 통계) |
| `services/supabase.ts` | Supabase 실시간 구독 및 DB 연동 |
| `services/firebase.ts` | Firebase Storage 이미지 업로드 |
| `services/geminiService.ts` | Google Gemini API (성적서 AI 분석) |
| `services/insightService.ts` | 로컬 데이터 기반 AI 인사이트 (Gemini 없이 클라이언트 분석) |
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
│   └── OrderHistoryModal
├── manual/             # Manual 분해
│   ├── sections/       # 11개 섹션 컴포넌트 (앱 사이드바 탭 순서 기준)
│   └── ManualPrimitives
├── mobile/             # 모바일 전용 뷰 (/m 경로)
├── import/             # ImportModal 분해
└── ui/                 # 재사용 UI (EmptyState, HighlightText, ModalShell, command, dialog, data-table)
```

### 유틸리티

**`utils/`** — 통합 export는 `utils/index.ts`
```
utils/
├── index.ts           # 통합 export (commonHelpers, dateHelpers, retryHelpers, designTokens: CARD/SELECT/TABLE/MODAL)
├── commonHelpers.ts   # naturalSort, getMaterialName, getMaterialSpec, getMaterialInfo, getSupplierName, getStockStatus, formatNumber, formatPercent, splitBySearchTerm
├── dateHelpers.ts     # getSevenDaysAgo, getDaysDiff, formatDateKorean, isDateDelayed, formatRelativeTime
├── retryHelpers.ts    # withRetry (지수 백오프), getErrorMessage (사용자 친화적 에러)
├── designTokens.ts    # CARD, SELECT, TABLE, SEARCH_INPUT, MODAL — Tailwind 클래스 문자열 토큰 (폼/테이블/카드/모달 스타일 통합)
├── storage.ts         # localStorage 래퍼 (get/set/remove, JSON 자동 파싱)
├── toast.ts           # showToast — react-hot-toast 래퍼 (success/error/warning)
├── errors.ts          # tryCatch, tryCatchSync — 에러 핸들링 유틸
├── logger.ts          # 개발 환경만 console.log 출력
├── typeGuards.ts      # 타입 가드 함수
├── date.ts            # 로컬 날짜 키 변환 (ISO 8601)
├── file.ts            # 파일 → Base64 변환
├── validation.ts      # 자재/필드 검증
└── exceljsLoader.ts   # ExcelJS CDN 동적 로드 (번들 최적화)
```

**`lib/utils.ts`** — `cn()` 함수 (clsx + tailwind-merge). 컴포넌트에서 조건부 Tailwind 클래스 병합 시 사용.

**주의:** 컴포넌트에서 유틸 중복 정의하지 말고 `utils/` 또는 `lib/utils.ts`에서 import

### 거래 타입
```typescript
TransactionType.ORDER    // 발주 (재고 -0, 대기+)
TransactionType.INBOUND  // 입고 (재고 +, 발주 완료처리 가능)
TransactionType.OUTBOUND // 출고 (재고 -)
TransactionType.TRANSFER // 이동 (위치 변경)
TransactionType.RETURN   // 반납 (재고 +)
```

### 번들 구조 (Code Splitting)

**React.lazy**: App.tsx에서 9개 탭 컴포넌트 (Dashboard, InventoryList, OrderManagement, TransactionHistory, SupplierManagement, DocumentManagement, Manual, QuantityStatus, UpdateLog)를 lazy loading. 모달은 즉시 표시 필요로 static import.

**manualChunks** (`vite.config.ts`):
- `vendor-supabase`, `vendor-charts` (Recharts), `vendor-ui` (Lucide), `vendor-google` (@google/genai), `vendor-motion`
- ExcelJS: CDN 동적 로드 (`utils/exceljsLoader.ts`)

### DataTable (통합 테이블 컴포넌트)

TanStack Table v8 기반 공용 테이블. 6개 데스크톱 테이블 컴포넌트가 모두 사용.

```
components/ui/data-table/
├── DataTable.tsx           # 메인 조합자 (React.memo + 제네릭)
├── DataTableHeader.tsx     # 헤더: 정렬 UI + 리사이즈 핸들
├── DataTableBody.tsx       # 행 렌더링: 선택, 클릭, 키보드 내비게이션
├── DataTablePagination.tsx # 페이지네이션 UI
├── DataTableEmpty.tsx      # 빈 상태 (EmptyState 래핑)
├── types.ts                # DataTableProps, UseDataTableOptions
└── hooks/useDataTable.ts   # TanStack Table 통합 훅 (상태 + 정렬 + 선택)
```

**기능 옵트인**: 기본 모두 비활성, 필요 시만 활성화
- `enableSorting`, `enableMultiSort` — 단일/다중 컬럼 정렬
- `enableSelection` — 행 체크박스 선택 (Set\<string\> 기반)
- `enablePagination` — 하단 페이지네이션 바
- `enableColumnResize` — 드래그 컬럼 너비 조정
- `enableColumnVisibility` — 컬럼 표시/숨김 토글

**Controlled/Uncontrolled**: 외부 상태 Props 있으면 제어, 없으면 내부 관리
```tsx
// 단순 (SupplierManagement)
<DataTable data={suppliers} columns={cols} getRowId={s => s.id} />

// 복잡 (InventoryList) - 외부 상태 제어
<DataTable data={data} columns={cols} getRowId={m => m.id}
  enableColumnResize enableColumnVisibility
  columnVisibility={vis} onColumnVisibilityChange={setVis}
  columnSizing={sizing} onColumnSizingChange={setSizing}
  onRowClick={handleClick} onRowDoubleClick={handleDblClick}
  rowRef={setRowRef} rowClassName={(row, idx) => cn(...)} />
```

**사용처**: InventoryList, OrderManagement, TransactionHistoryTable, SupplierManagement, DocumentManagement, QuantityStatus

### 타입 구조

`types/` 디렉토리에서 관리. 루트의 `types.ts`는 하위 호환용 re-export 파일.

```
types/
├── index.ts          # 타입 통합 export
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
- 커스텀 컬러: `brand-*` (Apple Blue), `semantic-*` (success/warning/danger/info), `dark-*` (HIG 계층)
- 다크모드: `dark:` 접두사, 배경 `bg-slate-50 dark:bg-slate-900` 기준
- 카드/모달/테이블/폼/검색 스타일: `utils/designTokens.ts`의 토큰 필수 사용 (엑셀 수식처럼 하나만 바꾸면 전체 반영)
  - `CARD.hero` (대시보드), `.section` (대형 섹션), `.sub` (소형 카드), `.toolbar` (필터바/툴바), `.empty` (빈 상태)
  - `TABLE.*` (테이블 래퍼/헤더/행), `SEARCH_INPUT.base` (검색 입력), `SELECT.*` (드롭다운), `MODAL.*` (오버레이/콘텐츠)
  - **하드코딩 금지**: `rounded-xl shadow-sm border border-slate-200/60` 같은 패턴 직접 작성하지 말고 토큰에서 가져올 것
- 페이지 래퍼 패딩: `p-4 md:p-6` 통일
- 다크모드 행 선택색: `dark:bg-brand-500/25` (가시성 확보)
- 텍스트 드래그 선택: `dark:selection:bg-brand-500/50 dark:selection:text-white`
- 모바일 최적화: 터치 영역 44px 이상
- 클래스 병합: `cn()` (`lib/utils.ts`) 사용

## 환경 변수

`.env.local`:
```
GEMINI_API_KEY=your_api_key_here
```

Supabase/Firebase 설정은 앱 내 설정 UI에서 동적 연결

## 테스트 구조

```
src/__tests__/                    # Vitest 단위 테스트 (jsdom 환경)
├── setup.ts                      # MSW 초기화
├── hooks/                        # useInventoryData 훅 테스트
├── utils/                        # 유틸리티 테스트
└── mocks/                        # MSW 모의 응답

tests/                            # Playwright E2E 테스트
├── fixtures/seedData.ts          # 시드 기반 대량 데이터 생성기 (200자재, 30거래처, 500거래)
├── navigation.spec.ts            # 사이드바 탭 전환
├── inventory.spec.ts             # 자재 관리 (로드, 필터링, 뷰 전환)
├── new-task.spec.ts              # 새 작업 등록 (입고/출고/발주)
├── suppliers.spec.ts             # 거래처 관리
├── ui-ux.spec.ts                 # 다크모드, 키보드 단축키
├── smoke.spec.ts                 # 스모크 테스트
├── pagination-check.spec.ts      # 페이지네이션 UI
└── large-data-*.spec.ts          # 대량 데이터 E2E 29건 (탭별 7개 파일)

specs/                            # 테스트 계획 문서
└── pipemaster-test-plan.md       # 10개 영역, P0~P3 우선순위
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

### Toast 알림
```typescript
import { showToast } from '../utils/toast';
showToast.success('저장 완료');
showToast.error('오류 발생');
showToast.warning('주의');
```

### 에러 핸들링
```typescript
import { tryCatch } from '../utils/errors';
const result = await tryCatch(() => fetchData(), (e) => showToast.error(e.message));
```

### DataTable 컬럼 정의
```typescript
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { DataTable } from './ui/data-table';

const col = createColumnHelper<MyType>();
const columns: ColumnDef<MyType, any>[] = [
  col.accessor('name', { header: '이름', size: 200 }),
  col.display({ id: 'actions', header: '관리', cell: ({ row }) => <ActionMenu item={row.original} /> }),
];
```
- `accessor`: 데이터 필드 바인딩 (정렬 가능)
- `display`: 커스텀 렌더링 전용 (정렬 불가, 버튼/메뉴 등)

## 개발 기록

- `WORKLOG.md`: 버그 수정 내역 및 배운 점 기록
- 각 수정사항에 영향받는 파일과 라인 번호 명시
