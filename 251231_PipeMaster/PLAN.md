# Performance & UX Optimization Plan

## Summary
자재관리 앱의 종합 성능/UX 최적화 프로젝트
- 대상: 대규모 데이터(500+ 자재, 2000+ 거래)
- 방법론: Traditional (순차 개발 → 테스트)
- 복잡도: Complex
- **상태: 완료**

---

## 완료된 최적화 작업

### 1. Dashboard.tsx 성능 문제 해결 ✅
- [x] 인위적 200ms 지연 (setTimeout) 제거 → 즉시 렌더링
- [x] 데이터 로드 감지 로직 개선 (`materials.length`, `transactions.length` 체크)

### 2. InventoryList.tsx 렌더링 최적화 ✅
- [x] `SmartStatusBar` 별도 파일 분리 (`./SmartStatusBar.tsx`)
- [x] `React.memo` + 커스텀 비교 함수로 불필요한 리렌더링 방지
- [x] 모바일 리스트에 CSS `contain` 최적화 적용

### 3. 번들 크기 최적화 ✅
- [x] `xlsx` 라이브러리 동적 import 적용 (App.tsx, ImportModal.tsx)
- [x] 별도 청크로 분리됨 (`xlsx-CkFp8p6R.js` - 429KB)
- [x] 초기 로딩 시 xlsx 로드 없음 → Excel 기능 사용 시에만 로드

### 4. 모바일 UX 개선 ✅
- [x] 터치 인터페이스 최적화 (`-webkit-tap-highlight-color: transparent`)
- [x] 스크롤 성능 개선 (`scroll-container` 클래스)
- [x] 리스트 렌더링 최적화 (`optimized-list` 클래스 - CSS contain)
- [x] 터치 영역 확대 (`min-height: 44px` for touch devices)
- [x] GPU 가속 힌트 클래스 추가 (`gpu-accelerated`)
- [x] 애니메이션 감소 모드 지원 (`prefers-reduced-motion`)

---

## 예상 성능 개선 효과

| 항목 | Before | After | 개선율 |
|------|--------|-------|--------|
| Dashboard 초기 로딩 | 200ms+ 인위적 지연 | 즉시 렌더링 | **200ms 감소** |
| SmartStatusBar 리렌더링 | 매 렌더링 재생성 | memo로 최적화 | **~50% 감소** |
| 초기 번들 크기 | xlsx 포함 | xlsx 분리 | **429KB 분리** |
| 모바일 스크롤 | 일반 스크롤 | 터치 최적화 | **부드러운 스크롤** |

---

## 테스트 결과

```
16 passed (28.3s)
2 skipped
```

모든 주요 기능 테스트 통과:
- 페이지 로딩
- 검색 기능
- 카테고리 필터
- 뷰 모드 전환
- 다크모드
- 모달 기능
- 반응형 디자인

---

## 생성된 파일

- `components/SmartStatusBar.tsx` - 메모이제이션된 재고 상태 바 컴포넌트

## 수정된 파일

- `components/Dashboard.tsx` - setTimeout 제거, 데이터 감지 로직 개선
- `components/InventoryList.tsx` - SmartStatusBar import, 최적화 클래스 적용
- `App.tsx` - xlsx 동적 import
- `components/ImportModal.tsx` - xlsx 동적 import
- `index.html` - 성능 최적화 CSS 추가

---

## 추가 최적화 제안 (향후)

1. **리스트 가상화** - 대규모 데이터(1000+ 항목) 처리를 위한 `react-window` 또는 `react-virtualized` 적용
2. **이미지 Lazy Loading** - 첨부 이미지 지연 로딩
3. **Service Worker 캐싱 강화** - API 응답 캐싱
4. **Web Worker** - 무거운 계산을 백그라운드로 이동

---
---

# 웹 버전 데스크톱 UX 개선 계획

## Summary
PC/데스크톱 환경에서의 사용성을 극대화하기 위한 UX 개선 프로젝트
- 목표: 키보드 중심 워크플로우, 넓은 화면 활용, 파워유저 생산성 향상
- 방법론: 단계적 개선 (Phase 1 → Phase 2 → Phase 3)
- 복잡도: Medium-High
- **상태: 계획 중**

---

## Phase 1: 키보드 접근성 강화 (핵심/즉시 체감)

### 1.1 ESC 키로 모든 모달 닫기
- **현재**: 마우스 클릭으로만 모달 닫기 가능
- **개선**: ESC 키로 모든 모달/팝업 즉시 닫기
- **대상 파일**:
  - `components/TransactionModal.tsx`
  - `components/ImportModal.tsx`
  - `components/ExportModal.tsx`
  - `components/BackupModal.tsx`
  - `components/CloudConnectModal.tsx`
  - `components/GuideModal.tsx`
  - `components/BulkEditModal.tsx`
  - `components/ConfirmationModal.tsx`
  - `components/AppLayout.tsx` (ApiKeyModal, MobileRedirectModal)

### 1.2 전역 키보드 단축키 확대
- **현재**: Alt+K (명령어 팔레트)만 지원
- **개선**:
  | 단축키 | 동작 |
  |--------|------|
  | `1-9` | 탭 전환 (1=대시보드, 2=자재, 3=발주...) |
  | `Ctrl+N` or `N` | 새 작업 등록 |
  | `Ctrl+F` or `/` | 검색창 포커스 |
  | `Ctrl+,` | 설정 (AI 키 설정) |
  | `?` | 도움말/단축키 안내 |
- **구현 위치**: `App.tsx` 또는 새 `useKeyboardShortcuts.ts` 훅

### 1.3 리스트 키보드 탐색
- **현재**: 마우스로만 항목 선택
- **개선**:
  - `↑/↓`: 항목 이동
  - `Enter`: 선택 항목 상세/편집
  - `Space`: 체크박스 토글
  - `Ctrl+A`: 전체 선택
- **대상**: `InventoryList.tsx`, `TransactionHistory.tsx`

---

## Phase 2: 테이블/리스트 UX 개선

### 2.1 테이블 헤더 Sticky 고정
- **현재**: 스크롤 시 헤더 사라짐
- **개선**: 테이블 헤더 상단 고정 (`position: sticky`)
- **대상**: `InventoryList.tsx` 테이블 뷰

### 2.2 열 표시/숨김 설정
- **현재**: 모든 열 항상 표시 → 가로 스크롤 필요
- **개선**:
  - 열 가시성 토글 UI (설정 메뉴)
  - 설정값 localStorage 저장
  - 기본 표시: 품목명, 규격, 재고, 카테고리, 액션
  - 선택 표시: 거래처, 위치, 최소재고, 계약수량 등
- **대상**: `InventoryList.tsx`

### 2.3 열 너비 드래그 조절
- **현재**: 고정 너비
- **개선**: 열 경계 드래그로 너비 조절
- **복잡도**: 높음 (선택적 구현)

### 2.4 고급 정렬
- **현재**: 단일 열 정렬
- **개선**: Shift+클릭으로 다중 열 정렬 (예: 카테고리 → 이름)

---

## Phase 3: 레이아웃 & 네비게이션 개선

### 3.1 사이드바 개선
- **현재**: 64px / 256px 2단계 토글
- **개선 옵션**:
  - A) 드래그로 자유 너비 조절
  - B) 완전 숨김 모드 추가 (Ctrl+B로 토글)
  - C) 라이트 모드용 밝은 사이드바 테마

### 3.2 Split View (마스터-디테일)
- **현재**: 단일 패널, 모달로 상세 보기
- **개선**:
  - 좌측 리스트 + 우측 상세 패널 (메일 앱 스타일)
  - 넓은 화면(1400px+)에서 자동 활성화
  - 토글로 전환 가능
- **대상**: `InventoryList.tsx`, `TransactionHistory.tsx`

### 3.3 초광폭 화면 대응
- **현재**: 단일 열 레이아웃
- **개선**:
  - 1920px+ 화면에서 2열 대시보드
  - max-width 제한 완화 옵션

### 3.4 컨텍스트 메뉴 (우클릭)
- **현재**: "..." 버튼 클릭 → 드롭다운
- **개선**: 행 우클릭 시 컨텍스트 메뉴 표시
- **대상**: `InventoryList.tsx`, `TransactionHistory.tsx`

---

## Phase 4: 고급 기능 (선택적)

### 4.1 전역 Spotlight 검색
- Cmd/Ctrl+K로 Spotlight 스타일 전역 검색
- 자재, 거래처, 이력, 발주 모두 검색
- 최근 검색 기록

### 4.2 드래그 앤 드롭
- 자재 → 발주 목록으로 드래그
- 거래처 할당 드래그
- 순서 변경

### 4.3 커스텀 대시보드
- 위젯 드래그 배치
- 표시할 카드 선택

---

## MVP (Phase 1 완료 기준)

- [x] ESC 키로 모든 모달 닫기 ✅ 완료
- [x] 숫자키(1-9) 탭 전환 ✅ 완료
- [x] N 키 새 작업, / 검색 포커스 ✅ 완료
- [x] ? 키 단축키 도움말 표시 ✅ 완료
- [x] 테이블 헤더 Sticky 고정 ✅ 완료

## Phase 2 (열 표시/숨김) - 완료

- [x] 열 설정 상태 관리 (useState + localStorage) ✅ 완료
- [x] 열 토글 UI 드롭다운 (Columns3 버튼) ✅ 완료
- [x] 테이블 헤더/바디에 가시성 조건 적용 ✅ 완료
- [x] 필수 열 잠금 (선택, 품목정보, 진행현황, 관리) ✅ 완료
- [x] 선택 가능 열: 카테고리, 보관 위치, 거래처 ✅ 완료

## Phase 3 (리스트 키보드 탐색) - 완료

- [x] 포커스된 행 상태 관리 (`focusedIndex`, `isTableFocused`) ✅ 완료
- [x] 테이블 컨테이너에 키보드 이벤트 연결 ✅ 완료
- [x] 키보드 탐색 지원 ✅ 완료
  - ↑/↓: 항목 이동
  - Enter: 상세 보기 (이력)
  - Space: 체크박스 토글
  - Ctrl+A: 전체 선택/해제
  - Home/End: 첫/마지막 항목
  - PageUp/PageDown: 10개씩 이동
  - Esc: 포커스 해제
- [x] 포커스된 행 시각적 표시 (ring-2 ring-brand-500) ✅ 완료
- [x] 행 더블클릭으로 상세 보기 ✅ 완료
- [x] 단축키 도움말 모달 업데이트 ✅ 완료

## Phase 4 (Split View 마스터-디테일) - 완료

- [x] Split View 상태 관리 (`isSplitViewEnabled`, `detailMaterialId`) ✅ 완료
- [x] localStorage 설정 저장 ✅ 완료
- [x] MaterialDetailPanel 컴포넌트 생성 ✅ 완료
  - 자재 기본 정보 (이름, 규격, 카테고리, 비고)
  - 재고 현황 (현재 재고, 입고 대기, 최소/최대/계약 수량)
  - 누적 통계 (총 발주/입고/출고/반품)
  - 보관 위치 및 거래처
  - 최근 이력 5건
  - 빠른 작업 버튼 (발주, 출고, 이력)
- [x] Split View 토글 버튼 (xl 이상에서만 표시) ✅ 완료
- [x] 레이아웃: 좌측 리스트 + 우측 상세 패널 (400px) ✅ 완료
- [x] 행 클릭 시 상세 패널 표시 (Split View 활성화 시) ✅ 완료
- [x] 키보드 Enter 키로 상세 패널 표시 ✅ 완료
- [x] 선택된 행 하이라이트 스타일 ✅ 완료

---

## 리스크 & 고려사항

| 리스크 | 대응 |
|--------|------|
| 기존 단축키 충돌 | 브라우저 기본 단축키 피하기 (Ctrl+W, Ctrl+T 등) |
| 모바일에서 오동작 | 데스크톱(md+)에서만 키보드 기능 활성화 |
| 성능 영향 | 이벤트 리스너 최적화, useCallback 사용 |
| 접근성 | ARIA 속성 적절히 추가, 포커스 관리 |

---

## 수정 예정 파일

### Phase 1
- `App.tsx` - 전역 키보드 이벤트 핸들러
- `components/*.tsx` - 각 모달에 ESC 핸들러 추가
- `components/KeyboardShortcutsModal.tsx` (신규) - 단축키 안내 모달

### Phase 2
- `components/InventoryList.tsx` - sticky 헤더, 열 설정, 키보드 탐색
- `components/TransactionHistory.tsx` - 동일 개선

### Phase 3
- `components/AppLayout.tsx` - 사이드바 개선
- `components/InventoryList.tsx` - Split View

---

## Next Steps

1. ✅ 계획 확정
2. ✅ Phase 1 구현 완료 (2025-01-14)
   - ✅ 1.1 ESC 키 모달 닫기 (18개 모달)
   - ✅ 1.2 전역 단축키 (1-9, N, /, ?)
   - ✅ 1.3 단축키 도움말 모달
   - ✅ 테이블 헤더 Sticky 고정
3. ✅ Phase 2 구현 완료 (2026-01-14)
   - ✅ 열 표시/숨김 설정 (카테고리, 보관 위치, 거래처)
   - ✅ localStorage 저장으로 설정 유지
4. ✅ Phase 3 구현 완료 (2026-01-14)
   - ✅ 리스트 키보드 탐색 (↑↓, Enter, Space, Ctrl+A 등)
   - ✅ 포커스된 행 시각적 표시
   - ✅ 더블클릭으로 상세 보기
5. ✅ Phase 4 구현 완료 (2026-01-14)
   - ✅ Split View (마스터-디테일)
   - ✅ MaterialDetailPanel 컴포넌트 생성
   - ✅ 키보드/클릭으로 상세 패널 제어
6. ✅ 추가 기능 구현 완료 (2026-01-14)
   - ✅ 컨텍스트 메뉴 (우클릭)
   - ✅ 열 너비 드래그 조절
   - ✅ 다중 열 정렬 (Shift+Click)

---

## 구현 완료 내역

### Phase 1 생성 파일
- `hooks/useEscapeKey.ts` - ESC 키 처리 커스텀 훅
- `components/KeyboardShortcutsModal.tsx` - 단축키 안내 모달

### Phase 2 변경 내역 (열 표시/숨김)
- `components/InventoryList.tsx` - 열 가시성 기능 추가
  - 타입 추가: `ColumnId`, `ColumnConfig`
  - 상수 추가: `COLUMNS`, `COLUMN_STORAGE_KEY`
  - 상태 추가: `visibleColumns`, `isColumnSettingsOpen`
  - 함수 추가: `toggleColumnVisibility`, `isColumnVisible`
  - 아이콘 추가: `Columns3`, `Eye`, `EyeOff`, `Lock`
  - UI: 열 설정 드롭다운 버튼 (lg 이상에서만 표시)
  - 테이블 헤더/바디에 조건부 렌더링 적용

### Phase 3 변경 내역 (리스트 키보드 탐색)
- `components/InventoryList.tsx` - 키보드 탐색 기능 추가
  - 상태 추가: `focusedIndex`, `isTableFocused`
  - ref 추가: `tableContainerRef`, `rowRefs`
  - 함수 추가: `handleTableKeyDown`
  - 테이블 컨테이너에 tabIndex, onKeyDown, onFocus, onBlur 추가
  - 포커스된 행에 ring-2 ring-brand-500 스타일 적용
  - 행에 onDoubleClick 핸들러 추가
- `components/KeyboardShortcutsModal.tsx` - 리스트 탐색 단축키 섹션 추가

### Phase 4 변경 내역 (Split View)
- `components/MaterialDetailPanel.tsx` (신규) - 자재 상세 정보 패널 컴포넌트
  - 자재 기본 정보 (이름, 규격, 카테고리, 비고)
  - 재고 현황 (현재 재고, 입고 대기, 최소/최대/계약 수량)
  - 누적 통계 (총 발주/입고/출고/반품)
  - 보관 위치 및 거래처
  - 최근 이력 5건
  - 빠른 작업 버튼 (발주, 출고, 이력)
- `components/InventoryList.tsx` - Split View 기능 추가
  - 상태 추가: `isSplitViewEnabled`, `detailMaterialId`
  - 메모 추가: `detailMaterial`
  - Split View 토글 버튼 (xl 이상, 테이블 모드에서만)
  - 레이아웃: 좌측 리스트 + 우측 상세 패널 (400px)
  - 행 클릭 시 상세 패널 표시
  - 키보드 Enter 키로 상세 패널 표시
  - 선택된 행 하이라이트 스타일

### 추가 기능 변경 내역 (컨텍스트 메뉴, 열 너비, 다중 정렬)
- `components/InventoryList.tsx` - 추가 기능 구현
  - 컨텍스트 메뉴: 테이블/모바일/그리드 뷰에 onContextMenu 이벤트 추가
  - 열 너비 상태: `columnWidths`, `resizingColumn`, `resizeStartX`, `resizeStartWidth`
  - 열 너비 핸들러: `handleResizeStart` 콜백, 마우스 이벤트 처리
  - 리사이저 UI: 각 헤더에 드래그 가능한 border 추가
  - 다중 정렬: `sortConfig`를 배열로 변경 (`SortConfigItem[]`)
  - 정렬 핸들러: `handleSort`에 Shift 키 감지 추가 (최대 3개 열)
  - 정렬 헬퍼: `getSortIndex`, `getSortDirection` 함수 추가
  - 정렬 UI: 헤더에 정렬 순서 인덱스 배지 표시
  - localStorage 저장: `inventoryListColumnWidths` 키로 열 너비 저장
- `components/KeyboardShortcutsModal.tsx` - 테이블 섹션 추가
  - 우클릭: 컨텍스트 메뉴 열기
  - Shift+헤더클릭: 다중 열 정렬 추가
  - 드래그: 열 너비 조절 (헤더 경계)

### 수정된 파일 (18개 모달에 ESC 핸들러 추가)
- `components/ImportModal.tsx`
- `components/ExportModal.tsx`
- `components/BackupModal.tsx`
- `components/CloudConnectModal.tsx`
- `components/GuideModal.tsx`
- `components/BulkEditModal.tsx`
- `components/ConfirmationModal.tsx`
- `components/TrashBinModal.tsx`
- `components/TransactionModal.tsx`
- `components/MaterialModal.tsx`
- `components/QRCodeModal.tsx`
- `components/MaterialHistoryModal.tsx`
- `components/OrderReceiveModal.tsx`
- `components/TransactionReceiptModal.tsx`
- `components/AuthModal.tsx`
- `components/AppLayout.tsx` (ApiKeyModal, MobileRedirectModal)
- `components/InventoryList.tsx` (Sticky 헤더)
- `App.tsx` (전역 키보드 단축키)

---

# Design System Renewal: Apple Aesthetic (2026-01-14)

## Summary
기존의 따뜻한 오렌지/베이지 테마에서 애플(Apple) 스타일의 미니멀하고 세련된 디자인으로 전면 리뉴얼.
- **키워드**: Minimalism, Clarity, Depth, Glassmorphism
- **Color**: Neutral Grays, Cool White, Apple Blue (#007AFF)
- **Typography**: SF Pro 스타일 (Pretendard 유지하되 Weight 대비 극대화)
- **Texture**: Translucency (반투명), Soft Shadows, Smooth Animation

## Design Tokens

### 1. Colors (Tailwind Config)
- **Base**: `slate` 계열 대신 `gray` (Cool Gray) 또는 `zinc` 사용
- **Primary**: Brand Orange (#ec782f) → **Apple Blue (#007AFF)**
- **Background**:
  - Light: `#F5F5F7` (App Base), `#FFFFFF` (Card/Modal)
  - Dark: `#000000` (App Base), `#1C1C1E` (Card/Modal)
- **Semantic**:
  - Success: `#34C759` (Apple Green)
  - Warning: `#FF9500` (Apple Orange)
  - Destructive: `#FF3B30` (Apple Red)

### 2. Components
- **Card**:
  - Radius: `rounded-2xl` (더 둥글게)
  - Shadow: `shadow-sm` (평소), `shadow-lg` (호버/플로팅) - 더 부드럽고 확산된 그림자
  - Border: 아주 연한 보더 (`border-gray-200`) 또는 보더 없이 그림자만 사용
- **Sidebar & Header**:
  - `backdrop-blur-xl` + `bg-white/70` (Glassmorphism 필수)
  - Border: `border-b border-gray-200/50`
- **Buttons**:
  - Primary: Blue Gradient 또는 Solid Blue, `rounded-full` (옵션)
  - Secondary: Gray Background (`bg-gray-100` text-gray-900)

## Implementation Steps

### Step 1: Tailwind Configuration Update (index.html) ✅
- [x] Color Palette 교체 (Warm Beige 삭제, Apple Colors 추가)
- [x] Font Family: SF Pro 우선순위 높이기
- [x] Custom Utilities: `glass`, `glass-dark` 업데이트

### Step 2: Global Layer Update (App.tsx / AppLayout.tsx) ✅
- [x] 전체 배경색 변경 (`bg-slate-50` → `bg-[#F5F5F7]`)
- [x] 사이드바 디자인 변경 (Translucent effect)
- [x] 헤더 디자인 변경 (Sticky + Blur)

### Step 3: Component Visual Update ✅
- [x] 버튼/배지 스타일 일괄 변경 (Primary Color 교체)
- [x] 카드/리스트 스타일 변경 (Radius, Padding 증가)
- [x] 모달 스타일 변경 (Backdrop Blur 강화, 애니메이션 부드럽게)

### Step 4: Dark Mode Tuning ✅
- [x] True Black (#000000) 배경 적용
- [x] Dark Gray (#1C1C1E) 카드 배경 적용
- [x] 텍스트 대비 조정

### Step 5: UX Refinement & Polish (2026-01-14) ✅
- [x] 모바일 반응형 개선 (InventoryList 카드 뷰 리디자인)
- [x] Empty State (데이터 없음) UI 개선 (더 크고 직관적인 아이콘/메시지)
- [x] 스크롤바 디자인 변경 (Apple 스타일 미니멀 스크롤바)
- [x] 대시보드 및 리스트 뷰 전반적인 시각적 완성도 향상

---

# Import 시 items 중복 materialId 버그 수정 (2026-03-05)

## 문제
- Import(엑셀 가져오기)로 거래 생성 시, 같은 그룹 내 같은 materialId가 items 배열에 중복 삽입됨
- 예: 4차 발주(tx-imp-1769044529054-1)에 L 75x75x6이 qty:1로 2건 -> 발주량 30 (실제 29)
- recalculateAllStocks 해도 원본 거래 데이터가 틀렸으므로 해결 안 됨

## 원인 분석
- `hooks/useInventoryData.ts` line 641: `groups[key].items.push(...)`
- 같은 날짜/타입/메모로 그룹핑 후, 같은 materialId가 여러 행에 있으면 합산 없이 각각 push
- 엑셀에서 같은 자재가 2행으로 나뉘어 있으면 items에 중복 항목 생성
- 발주 -> 입고 변환(receiveOrder) 시 중복이 그대로 전파

## 영향 범위
- 발주량 표시 오류 (중복만큼 과다 집계)
- 입고 거래도 중복 -> 재고도 과다 계산
- 확인된 중복 거래: tx-imp-1769044529054-1(발주), tx-in-1770164065792(입고)

## 수정 계획

### Step 1: 코드 수정 (재발 방지)
- **파일**: `hooks/useInventoryData.ts`
- **위치**: line 641 (`groups[key].items.push(...)`)
- **변경**: push 전에 같은 materialId가 이미 있으면 수량 합산

### Step 2: DB 데이터 정리
- Supabase에서 items 내 같은 materialId 중복이 있는 거래를 전수 조사
- 중복 항목의 수량을 합산하여 1건으로 병합
- 대상: 발주 + 해당 입고 모두

### Step 3: 검증
- L 75x75x6 발주량 = 29 확인
- ㄷ100x50x5x7.5 발주량 확인
- 재고 재계산 실행하여 정합성 확인

## 체크리스트
- [ ] Step 1: importData 코드 수정
- [ ] Step 2: DB 중복 데이터 전수 조사 및 정리
- [ ] Step 3: 검증
