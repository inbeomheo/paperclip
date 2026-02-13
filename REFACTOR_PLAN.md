# PipeMaster 리팩토링 플랜

> Codex 5-agent 병렬 분석 기반 (2026-02-14)
> 5개 영역 분석 → 중복 제거 후 6 Phase 확정

## 전체 요약

| 지표 | 현재 | 목표 |
|------|------|------|
| 대형 파일 (500줄+) | 16개 | 0개 |
| 최대 파일 크기 | 1,748줄 | ~330줄 |
| 코드 중복 | ~1,268줄 | 0줄 |
| TypeScript `any` 사용 | 9곳 | 0곳 |
| `.find()` 루프 내 반복 | 9곳 | 0곳 (Map 전환) |
| 총 절감 예상 | - | ~6,825줄 |

---

## Phase 1: Quick Wins (소규모, 즉시 효과) — 예상 12건

### 1.1 BackupModal 이중 인스턴스 제거
- **파일**: `components/BackupModal.tsx`
- **문제**: App에서 props를 받으면서도 `useInventoryData()`를 직접 호출 → 이중 구독
- **수정**: 직접 훅 사용 제거, App의 props만 사용
- **공수**: small

### 1.2 도메인-UI 타입 의존 역전
- **파일**: `hooks/useInventoryData.ts` → `components/import/types.ts`
- **문제**: 코어 데이터 훅이 프레젠테이션 레이어 타입에 의존
- **수정**: `ImportRow`/`ImportMode`를 `types/import.ts`로 이동
- **공수**: small

### 1.3 `fileToBase64` 유틸리티 통합
- **중복 위치**: OrderManagement, TransactionHistory, TransactionModal, orders/utils, useInventoryData (5곳)
- **수정**: `utils/file.ts`에 공유 함수 생성, 모든 곳에서 import
- **절감**: ~45줄

### 1.4 `HighlightText` 공유 컴포넌트 추출
- **중복 위치**: DocumentManagement, SupplierManagement (2곳)
- **수정**: `components/ui/HighlightText.tsx` 추출
- **절감**: ~18줄

### 1.5 느슨한 타입 즉시 수정 (9건)
- `catch (e: any)` → `catch (e: unknown)` + `instanceof Error` (3곳)
- `escapeCsv(val: any)` → `unknown` + narrowing
- `projectStats: Record<string, any[]>` → 타입드 객체
- 불필요한 `as File[]`, `tab as any` 단언 제거
- **공수**: small (각 1-2줄 변경)

### 1.6 `ModalShell` 공유 컴포넌트 추출
- **중복 위치**: BackupModal, AuthModal, CloudConnectModal, ExportModal, GuideModal, MaterialModal, TrashBinModal (7곳)
- **수정**: `components/ui/ModalShell.tsx` (overlay + panel + header + footer 프리미티브)
- **절감**: ~140줄

### 1.7 모바일 검색 바 통합
- **중복 위치**: MobileHistory, MobileOrders, MobileInventory (3곳)
- **수정**: `components/mobile/MobileSearchBar.tsx` 추출
- **절감**: ~25줄

---

## Phase 2: 공유 인프라 구축 (후속 Phase의 기반)  — 예상 8건

### 2.1 `materialById` / `supplierById` Map 메모이제이션
- **영향**: 9개 `.find()` 루프 내 반복 호출 해결 (성능 핵심)
- **파일**: InventoryList, TransactionHistory, OrderManagement, Dashboard, ImportModal 등
- **수정**: 공유 `useMaterialMap()` / `useSupplierMap()` 훅 생성 → `useMemo`로 `Map<id, entity>` 빌드
- **효과**: O(n²) → O(n), 정렬/필터/렌더 경로 전반 개선

### 2.2 Repository 추상화 패턴
- **문제**: `if (isCloudConnected) ... else ...` 분기가 모든 CRUD에서 반복
- **수정**:
  ```
  services/inventoryRepository.ts   — 인터페이스 정의
  services/localRepository.ts       — localStorage 구현
  services/supabaseRepository.ts    — Supabase 구현
  ```
- **효과**: 반복 조건문 제거, 테스트 시 mock 용이
- **공수**: large (기반이지만 후속 Phase 절감 극대화)

### 2.3 자재 검증 규칙 통합
- **중복 위치**: MaterialModal, ImportModal, import/utils, InventoryList (4곳)
- **수정**: `utils/validation/materialValidation.ts` 생성
- **절감**: ~65줄

### 2.4 localStorage 쓰기 배치/debounce
- **문제**: 3개 effect가 상태 변경마다 `JSON.stringify` → localStorage 기록
- **수정**: 하나의 debounced write로 통합 (`requestIdleCallback` 또는 500ms debounce)
- **효과**: 렌더당 IO 1/3로 감소

### 2.5 발주 헬퍼 함수 통합
- **중복 위치**: OrderManagement 내부 (~90줄) vs orders/utils.ts
- **수정**: `components/orders/utils.ts`로 통합, OrderManagement 내 로컬 복사본 제거

### 2.6 Import 파싱 로직 통합
- **중복 위치**: ImportModal (~180줄) vs import/utils.ts
- **수정**: `components/import/utils.ts`만 사용, ImportModal 내 중복 제거

### 2.7 발주 이력 모달 통합
- **중복 위치**: OrderManagement 인라인 모달 (~85줄) vs OrderHistoryModal
- **수정**: `OrderHistoryModal`만 사용, 인라인 구현 제거

### 2.8 모달 상태 아키텍처 통합
- **문제**: `ModalContext` 존재하나 App이 별도 로컬 모달 상태 유지
- **수정**: `ModalContext`를 단일 모달 레지스트리로 사용, App의 중복 상태 제거
- **공수**: medium

---

## Phase 3: 핵심 데이터 레이어 분해 — 예상 8건

### 3.1 `useInventoryData.ts` 분해 (918줄 → ~18줄)

| 추출 | 대상 | 절감 |
|------|------|------|
| `hooks/inventory/useDataSourceSync.ts` | 초기화, 클라우드/로컬 부트스트랩, 로컬 저장 이펙트 | 80줄 |
| `hooks/inventory/useBackup.ts` | 자동 백업, 복원, 클라우드 백업 (기존 파일 확장) | 170줄 |
| `hooks/inventory/useTransactions.ts` | 거래 CRUD + 입고/취소/재계산 | 360줄 |
| `hooks/inventory/useMaterials.ts` | 자재/거래처 CRUD + 일괄 수정 (기존 파일 확장) | 120줄 |
| `hooks/inventory/useImportData.ts` | 임포트 오케스트레이션 | 120줄 |
| `services/inventoryRepository.ts` | 클라우드/로컬 분기 추상화 | 50줄 |

**핵심 검증**: 재고 델타 정합성, 발주-입고 연계, Undo 스택

### 3.2 자동 백업 타이머 안정화
- **문제**: 데이터 배열 변경 시마다 interval 재생성
- **수정**: ref 기반 최신 데이터 읽기, 안정적 interval 유지

### 3.3 공유 셀렉터 생성
- **문제**: 데스크톱/모바일이 활성 필터링, 대기 주문 수, 파생 통계를 각각 재구현
- **수정**: `selectors/inventorySelectors.ts` 생성
- **절감**: 중복 파생 로직 통합

---

## Phase 4: 컴포넌트 대분해 — 예상 45건

### 4.1 `InventoryList.tsx` (1,748줄 → ~328줄)

| 추출 | 대상 경로 | 절감 |
|------|-----------|------|
| 필터/검색/정렬 훅 | `inventory/hooks/useInventoryFilters.ts` | 320줄 |
| 컬럼 가시성/리사이즈 훅 | `inventory/hooks/useInventoryColumns.ts` | 170줄 |
| 행 액션/편집 핸들러 훅 | `inventory/hooks/useInventoryActions.ts` | 180줄 |
| 검색/필터 툴바 | `inventory/InventoryToolbar.tsx` | 230줄 |
| 데스크톱 테이블 | `inventory/InventoryTable.tsx` | 280줄 |
| 모바일/그리드 뷰 | `inventory/InventoryMobileList.tsx` | 240줄 |

### 4.2 `Manual.tsx` (1,321줄 → ~326줄)

| 추출 | 대상 경로 | 절감 |
|------|-----------|------|
| UI 프리미티브 | `manual/ManualPrimitives.tsx` | 95줄 |
| 내비게이션 메타 | `manual/manualNav.ts` | 20줄 |
| 전반부 섹션 | `manual/sections/GettingStartedSection.tsx` | 520줄 |
| 후반부 섹션 | `manual/sections/FaqSection.tsx` | 300줄 |
| 레이아웃 쉘 | `manual/ManualLayout.tsx` | 60줄 |

### 4.3 `TransactionHistory.tsx` (1,066줄 → ~266줄)

| 추출 | 대상 경로 | 절감 |
|------|-----------|------|
| 필터/검색 훅 | `history/hooks/useTransactionHistoryFilters.ts` | 150줄 |
| 행 상태 훅 | `history/hooks/useTransactionHistoryRowState.ts` | 90줄 |
| 첨부파일 관리 훅 | `history/hooks/useAttachmentManager.ts` | 170줄 |
| 데스크톱 테이블 | `history/TransactionHistoryTable.tsx` | 170줄 |
| 모바일 리스트 | `history/TransactionHistoryMobileList.tsx` | 80줄 |
| 오버레이/뷰어 | `history/TransactionHistoryOverlays.tsx` | 140줄 |

### 4.4 `ImportModal.tsx` (1,026줄 → ~216줄)

| 추출 | 대상 경로 | 절감 |
|------|-----------|------|
| 파싱 파이프라인 훅 | `import/hooks/useImportParser.ts` | 230줄 |
| 미리보기 상태 훅 | `import/hooks/useImportPreviewState.ts` | 70줄 |
| 미리보기 테이블 | `import/ImportPreviewTable.tsx` | 250줄 |
| 드롭존 교체 | `import/ImportDropZone.tsx` (기존 재사용) | 90줄 |
| 중복 파싱 로직 | `import/utils.ts` (통합) | 170줄 |

### 4.5 `OrderManagement.tsx` (989줄 → ~319줄)

| 추출 | 대상 경로 | 절감 |
|------|-----------|------|
| 필터/정렬 훅 | `orders/hooks/useOrderFilters.ts` | 110줄 |
| 그리드/테이블 뷰 | `orders/OrderGridView.tsx` | 270줄 |
| 대시보드 교체 | `orders/OrderStatsDashboard.tsx` (기존 재사용) | 80줄 |
| 이력 모달 교체 | `orders/OrderHistoryModal.tsx` (기존 재사용) | 95줄 |
| 헬퍼 통합 | `orders/utils.ts` (기존 확장) | 90줄 |

### 4.6 `TransactionModal.tsx` (816줄 → ~166줄)

| 추출 | 대상 경로 | 절감 |
|------|-----------|------|
| 폼 상태 훅 | `transactions/hooks/useTransactionFormState.ts` | 160줄 |
| 아이템 편집기 | `transactions/TransactionItemEditor.tsx` | 220줄 |
| 첨부파일 훅 | `transactions/hooks/useTransactionAttachments.ts` | 150줄 |
| 제출 훅 | `transactions/hooks/useTransactionSubmit.ts` | 70줄 |
| 메타 필드 | `transactions/TransactionMetaFields.tsx` | 50줄 |

### 4.7 `App.tsx` (730줄 → ~150줄)

| 추출 | 대상 경로 | 절감 |
|------|-----------|------|
| 키보드 단축키 훅 | `hooks/useAppShortcuts.ts` | 80줄 |
| 내보내기 로직 | `utils/exporters/exportData.ts` | 220줄 |
| 모달 상태 훅 | `hooks/useAppModalState.ts` | 45줄 |
| 탭 콘텐츠 스위치 | `components/AppTabContent.tsx` | 85줄 |
| 모달 호스트 | `components/AppModalHost.tsx` | 110줄 |

---

## Phase 5: 성능 & 번들 최적화 — 예상 10건

### 5.1 React.lazy + Suspense 코드 분할
- Dashboard, InventoryList, OrderManagement, TransactionHistory, ImportModal 등 탭 페이지를 lazy-load
- MobileApp을 `/m` 라우트 기반 동적 import
- **효과**: 초기 번들 크기 대폭 감소

### 5.2 컬럼 리사이즈 throttle
- **문제**: mousemove마다 localStorage 기록
- **수정**: mouseup 시에만 persist + resize 중 throttle

### 5.3 `getLocalBackups()` 렌더 중 호출 제거
- **문제**: 매 렌더마다 localStorage 스캔
- **수정**: BackupModal 열릴 때만 lazy-load + state 캐싱

### 5.4 컴포넌트 메모이제이션
- Phase 4 분해 후 하위 컴포넌트에 `React.memo` 적용
- 핸들러를 `useCallback`으로 안정화
- **대상**: InventoryTable, TransactionHistoryTable, OrderGridView 등

### 5.5 ImportModal Web Worker
- **문제**: 대용량 CSV/Excel 파싱이 메인 스레드 차단
- **수정**: 파싱/매칭을 Web Worker로 이동

### 5.6 키보드 단축키 timeout cleanup
- **문제**: setTimeout이 cleanup 없이 생성
- **수정**: timeout id를 ref에 저장, effect cleanup에서 clear

---

## Phase 6: 타입 시스템 진화 (장기) — 예상 8건

### 6.1 TransactionType enum 재설계
- **문제**: enum 값이 한글 UI 라벨과 결합
- **수정**: 안정적 코드 (`'INBOUND' | 'OUTBOUND' | ...`) + 별도 라벨 맵
- **위험**: high (전체 코드베이스 영향)

### 6.2 Transaction 판별 유니온 전환
- **문제**: 레거시 `Transaction`이 wide shape, 모든 필드 optional
- **수정**: `OrderTransaction | InboundTransaction | ...` 판별 유니온
- **위험**: high (점진적 마이그레이션 필요)

### 6.3 ImportRow 모드별 분리
- **문제**: 하나의 wide 인터페이스가 3개 모드를 표현
- **수정**: `TransactionImportRow | MaterialImportRow | SupplierImportRow`
- **위험**: high

### 6.4 TransactionCreateParams 판별 유니온
- **문제**: 타입별 필수/불필요 필드 구분 없음
- **수정**: `OrderCreateParams | InboundCreateParams | ...`

### 6.5 InventoryListProps 분리
- **문제**: data + actions + tools가 하나의 인터페이스
- **수정**: `InventoryDataProps & InventoryActionProps & InventoryToolsProps`

### 6.6 TransactionModal onSubmit 시그니처 개선
- **문제**: 긴 위치 파라미터 리스트
- **수정**: 단일 타입드 페이로드 객체

### 6.7 `MaterialUpdate`/`SupplierUpdate` 유틸리티 타입 적용
- **문제**: update에서 `deletedAt` 등 불변 필드 수정 허용
- **수정**: `Partial<Omit<Entity, 'id' | 'deletedAt'>>`

### 6.8 네이밍 정규화
- `isAiAnalyzed` → `isAIAnalyzed`
- Import 필드명 ↔ Supplier 도메인 필드명 정렬
- 시간 필드 (`timestamp`/`date`/`createdAt`) 통일

---

## 실행 전략

### Phase별 의존관계

```
Phase 1 (Quick Wins) ─────────────── 독립, 즉시 시작
     │
Phase 2 (공유 인프라) ────────────── Phase 3,4의 기반
     │
     ├── Phase 3 (데이터 레이어) ──── Phase 4의 기반
     │        │
     │        └── Phase 4 (컴포넌트) ─ 가장 큰 절감
     │
     └── Phase 5 (성능) ───────────── Phase 4 이후 효과 극대화
              │
              └── Phase 6 (타입) ──── 장기, 점진적
```

### Codex 에이전트 배분 (Phase별 5개 병렬)

| Phase | 에이전트 수 | 파일 그룹 |
|-------|-----------|-----------|
| 1 | 3개 | (A) 타입 정리, (B) 유틸 통합, (C) UI 컴포넌트 추출 |
| 2 | 4개 | (A) Repository 추상화, (B) Map 훅, (C) 중복 통합, (D) localStorage/모달 |
| 3 | 3개 | (A) useTransactions, (B) useBackup+useImport, (C) useDataSourceSync+selectors |
| 4 | 5개 | (A) InventoryList, (B) Manual+History, (C) ImportModal+TransactionModal, (D) OrderManagement, (E) App.tsx |
| 5 | 3개 | (A) React.lazy, (B) Worker+throttle, (C) 메모이제이션 |
| 6 | 3개 | (A) enum+union, (B) ImportRow+CreateParams, (C) Props+naming |

### 검증 기준

각 Phase 완료 후:
1. `npx tsc --noEmit` — 새 에러 0건
2. `npm test -- --run` — 기존 테스트 통과
3. `npm run build` — 빌드 성공
4. 파일 크기 감소 확인 (`wc -l`)
5. Phase 3 특별: 재고 계산 정합성 수동 검증

---

## 예상 효과

| 지표 | 현재 | Phase 4 완료 후 |
|------|------|----------------|
| 최대 파일 크기 | 1,748줄 | ~330줄 |
| 500줄+ 파일 수 | 16개 | 0개 |
| 코드 중복 | ~1,268줄 | ~0줄 |
| `.find()` in loop | 9곳 | 0곳 |
| `any` 사용 | 9곳 | 0곳 |
| 초기 번들 크기 | 전부 로드 | 탭별 lazy-load |
| 테스트 용이성 | 훅 1개에 32 export | 도메인별 독립 테스트 |
