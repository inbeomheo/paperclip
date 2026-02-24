/**
 * DataTable 타입 정의
 */

import type { ColumnDef, SortingState, RowSelectionState, PaginationState, VisibilityState, Row } from '@tanstack/react-table';

export type { ColumnDef, SortingState, RowSelectionState, Row };

/** DataTable 컴포넌트 Props */
export interface DataTableProps<TData> {
  /** 표시할 데이터 배열 */
  data: TData[];
  /** TanStack Table ColumnDef 배열 */
  columns: ColumnDef<TData, any>[];
  /** 행 고유 ID 추출 함수 */
  getRowId: (row: TData) => string;

  // === 기능 활성화 (기본: 모두 비활성) ===
  /** 컬럼 헤더 클릭 정렬 */
  enableSorting?: boolean;
  /** 행 체크박스 선택 */
  enableSelection?: boolean;
  /** 페이지네이션 */
  enablePagination?: boolean;
  /** 컬럼 리사이즈 */
  enableColumnResize?: boolean;
  /** 컬럼 가시성 토글 */
  enableColumnVisibility?: boolean;

  // === 정렬 ===
  /** 다중 정렬 허용 (기본: false) */
  enableMultiSort?: boolean;
  /** 다중 정렬 최대 컬럼 수 (기본: 3) */
  maxMultiSortColCount?: number;
  /** 외부 정렬 상태 */
  sorting?: SortingState;
  /** 정렬 변경 콜백 */
  onSortingChange?: (sorting: SortingState) => void;

  // === 선택 ===
  /** 선택된 행 ID Set */
  selectedIds?: Set<string>;
  /** 선택 변경 콜백 */
  onSelectionChange?: (ids: Set<string>) => void;

  // === 페이지네이션 ===
  /** 초기 페이지 크기 (기본: 20) */
  initialPageSize?: number;
  /** 페이지 크기 옵션 */
  pageSizeOptions?: number[];
  /** 외부 페이지 상태 */
  pagination?: PaginationState;
  /** 페이지 변경 콜백 */
  onPaginationChange?: (pagination: PaginationState) => void;

  // === 컬럼 가시성 ===
  /** 외부 컬럼 가시성 상태 */
  columnVisibility?: VisibilityState;
  /** 컬럼 가시성 변경 콜백 */
  onColumnVisibilityChange?: (visibility: VisibilityState) => void;

  // === 컬럼 리사이즈 ===
  /** 외부 컬럼 사이즈 상태 */
  columnSizing?: Record<string, number>;
  /** 컬럼 사이즈 변경 콜백 */
  onColumnSizingChange?: (sizing: Record<string, number>) => void;

  // === 행 상호작용 ===
  /** 행 클릭 콜백 */
  onRowClick?: (row: TData) => void;
  /** 행 더블클릭 콜백 */
  onRowDoubleClick?: (row: TData) => void;
  /** 행 우클릭(컨텍스트 메뉴) 콜백 */
  onRowContextMenu?: (e: React.MouseEvent, row: TData) => void;
  /** 행 ref 콜백 (키보드 내비게이션용) */
  rowRef?: (index: number, el: HTMLTableRowElement | null) => void;
  /** 행에 적용할 추가 클래스 (index 포함) */
  rowClassName?: (row: TData, index: number) => string;

  // === 빈 상태 ===
  /** 빈 상태 메시지 */
  emptyTitle?: string;
  /** 빈 상태 상세 설명 */
  emptyDescription?: string;
  /** 빈 상태 액션 */
  emptyAction?: { label: string; onClick: () => void };
  /** 빈 상태 아이콘 */
  emptyIcon?: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;

  // === 자동 리사이즈 + 저장 ===
  /** localStorage 키. 지정하면 enableColumnResize + tableFixed + 컬럼 너비 자동 저장/복원 */
  storageKey?: string;

  // === 스타일 ===
  /** 테이블 래퍼 클래스 */
  className?: string;
  /** 테이블 컨테이너 max-height */
  maxHeight?: string;
  /** table 태그에 추가할 클래스 */
  tableClassName?: string;
  /** table-fixed 적용 여부 */
  tableFixed?: boolean;
}

/** useDataTable 훅 옵션 */
export interface UseDataTableOptions<TData> {
  data: TData[];
  columns: ColumnDef<TData, any>[];
  getRowId: (row: TData) => string;

  enableSorting?: boolean;
  enableSelection?: boolean;
  enablePagination?: boolean;
  enableColumnResize?: boolean;
  enableColumnVisibility?: boolean;
  enableMultiSort?: boolean;
  maxMultiSortColCount?: number;

  sorting?: SortingState;
  onSortingChange?: (sorting: SortingState) => void;

  selectedIds?: Set<string>;
  onSelectionChange?: (ids: Set<string>) => void;

  initialPageSize?: number;
  pagination?: PaginationState;
  onPaginationChange?: (pagination: PaginationState) => void;

  columnVisibility?: VisibilityState;
  onColumnVisibilityChange?: (visibility: VisibilityState) => void;

  columnSizing?: Record<string, number>;
  onColumnSizingChange?: (sizing: Record<string, number>) => void;
}
