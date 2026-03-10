# DataTable 통합 설계 — B안 (완전 통합)

## 목표
6개 탭의 DataTable 설정을 통일하여 v2.2.0의 "테이블 UI 일원화" 목표를 실제로 달성

## 통일 기준값

| 옵션 | 값 | 비고 |
|---|---|---|
| `enablePagination` | `true` | 전체 6탭 |
| `initialPageSize` | `20` | 전체 6탭 |
| `enableSorting` | `true` | 전체 6탭 |
| `enableColumnResize` | `true` | 전체 6탭 |
| `tableFixed` | `true` | 전체 6탭 |
| `storageKey` | 탭별 고유키 | 컬럼 너비 저장/복원 |
| `maxHeight` | 기본값 유지 | `none` 사용 탭은 기본값으로 변경 |

## Phase 1: 단순 추가 (4탭)
OrderManagement, QuantityStatus, DocumentManagement, SupplierManagement
→ DataTable에 props만 추가

## Phase 2: TransactionHistory 페이지네이션 전환
→ 수동 slice 제거, DataTable 내장 페이지네이션 사용
→ 모바일 페이지네이션은 유지

## Phase 3: InventoryList 페이지네이션 전환
→ table 뷰: 전체 데이터 전달 + DataTable 내장 페이지네이션
→ grid/mobile 뷰: 기존 외부 페이지네이션 유지
→ 커스텀 페이지네이션 바: table 뷰에서 숨김

## Phase 4: 정리
→ InventoryPagination.tsx 삭제 (미사용 확인)
→ 테스트 실행 + 빌드 확인
