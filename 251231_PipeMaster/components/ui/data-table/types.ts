/**
 * DataTable 공용 컴포넌트 타입 정의
 */

import type { ReactNode } from 'react';
import type {
    ColumnDef,
    SortingState,
    PaginationState,
    ExpandedState,
    VisibilityState,
    Row,
} from '@tanstack/react-table';

export interface DataTableProps<T> {
    data: T[];
    columns: ColumnDef<T, any>[];
    getRowId: (row: T) => string;

    // 정렬 (옵트인)
    enableSorting?: boolean;
    enableMultiSort?: boolean;
    initialSorting?: SortingState;
    sorting?: SortingState;
    onSortingChange?: (sorting: SortingState) => void;

    // 페이지네이션 (옵트인)
    enablePagination?: boolean;
    pageSize?: number;
    pagination?: PaginationState;
    onPaginationChange?: (pagination: PaginationState) => void;

    // 행 선택 (옵트인)
    enableSelection?: boolean;
    selectedIds?: Set<string>;
    onSelectionChange?: (ids: Set<string>) => void;

    // 행 확장 (옵트인)
    enableExpansion?: boolean;
    expandedRows?: ExpandedState;
    onExpandedChange?: (expanded: ExpandedState) => void;
    renderSubRow?: (row: Row<T>) => ReactNode;

    // 컬럼 설정 (옵트인)
    enableColumnResize?: boolean;
    enableColumnVisibility?: boolean;
    columnVisibility?: VisibilityState;
    onColumnVisibilityChange?: (vis: VisibilityState) => void;

    // 이벤트
    onRowClick?: (row: T) => void;
    onRowDoubleClick?: (row: T) => void;

    // 빈 상태
    emptyMessage?: string;
    emptyIcon?: ReactNode;

    // 스타일
    className?: string;
    compact?: boolean;
    stickyHeader?: boolean;
}
