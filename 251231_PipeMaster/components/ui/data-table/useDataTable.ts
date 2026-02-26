/**
 * useDataTable - TanStack Table 인스턴스 생성 훅
 * Controlled/Uncontrolled 패턴 지원
 */

import { useState, useMemo, useCallback } from 'react';
import {
    useReactTable,
    getCoreRowModel,
    getSortedRowModel,
    getPaginationRowModel,
    getExpandedRowModel,
    type SortingState,
    type PaginationState,
    type ExpandedState,
    type VisibilityState,
    type ColumnDef,
    type RowSelectionState,
} from '@tanstack/react-table';
import type { DataTableProps } from './types';

export function useDataTable<T>(props: DataTableProps<T>) {
    const {
        data,
        columns,
        getRowId,
        // 정렬
        enableSorting = false,
        enableMultiSort = false,
        sorting: externalSorting,
        onSortingChange: externalOnSortingChange,
        // 페이지네이션
        enablePagination = false,
        pageSize = 20,
        pagination: externalPagination,
        onPaginationChange: externalOnPaginationChange,
        // 행 선택
        enableSelection = false,
        selectedIds: externalSelectedIds,
        onSelectionChange: externalOnSelectionChange,
        // 행 확장
        enableExpansion = false,
        expandedRows: externalExpanded,
        onExpandedChange: externalOnExpandedChange,
        // 컬럼 설정
        enableColumnResize = false,
        enableColumnVisibility = false,
        columnVisibility: externalColumnVisibility,
        onColumnVisibilityChange: externalOnColumnVisibilityChange,
    } = props;

    // --- 내부 상태 (uncontrolled 모드용) ---
    const [internalSorting, setInternalSorting] = useState<SortingState>([]);
    const [internalPagination, setInternalPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize,
    });
    const [internalSelectedIds, setInternalSelectedIds] = useState<Set<string>>(new Set());
    const [internalExpanded, setInternalExpanded] = useState<ExpandedState>({});
    const [internalColumnVisibility, setInternalColumnVisibility] = useState<VisibilityState>({});

    // --- Controlled vs Uncontrolled 결정 ---
    const sorting = externalSorting ?? internalSorting;
    const pagination = externalPagination ?? internalPagination;
    const selectedIds = externalSelectedIds ?? internalSelectedIds;
    const expanded = externalExpanded ?? internalExpanded;
    const columnVisibility = externalColumnVisibility ?? internalColumnVisibility;

    const onSortingChange = useCallback(
        (updater: SortingState | ((prev: SortingState) => SortingState)) => {
            const next = typeof updater === 'function' ? updater(sorting) : updater;
            if (externalOnSortingChange) {
                externalOnSortingChange(next);
            } else {
                setInternalSorting(next);
            }
        },
        [sorting, externalOnSortingChange],
    );

    const onPaginationChange = useCallback(
        (updater: PaginationState | ((prev: PaginationState) => PaginationState)) => {
            const next = typeof updater === 'function' ? updater(pagination) : updater;
            if (externalOnPaginationChange) {
                externalOnPaginationChange(next);
            } else {
                setInternalPagination(next);
            }
        },
        [pagination, externalOnPaginationChange],
    );

    const onExpandedChange = useCallback(
        (updater: ExpandedState | ((prev: ExpandedState) => ExpandedState)) => {
            const next = typeof updater === 'function' ? updater(expanded) : updater;
            if (externalOnExpandedChange) {
                externalOnExpandedChange(next);
            } else {
                setInternalExpanded(next);
            }
        },
        [expanded, externalOnExpandedChange],
    );

    const onColumnVisibilityChange = useCallback(
        (updater: VisibilityState | ((prev: VisibilityState) => VisibilityState)) => {
            const next = typeof updater === 'function' ? updater(columnVisibility) : updater;
            if (externalOnColumnVisibilityChange) {
                externalOnColumnVisibilityChange(next);
            } else {
                setInternalColumnVisibility(next);
            }
        },
        [columnVisibility, externalOnColumnVisibilityChange],
    );

    // --- 행 선택을 TanStack rowSelection으로 변환 ---
    const rowSelection: RowSelectionState = useMemo(() => {
        if (!enableSelection) return {};
        const sel: RowSelectionState = {};
        selectedIds.forEach((id) => {
            sel[id] = true;
        });
        return sel;
    }, [enableSelection, selectedIds]);

    const onRowSelectionChange = useCallback(
        (updater: RowSelectionState | ((prev: RowSelectionState) => RowSelectionState)) => {
            const next = typeof updater === 'function' ? updater(rowSelection) : updater;
            const ids = new Set<string>();
            for (const [id, selected] of Object.entries(next)) {
                if (selected) ids.add(id);
            }
            if (externalOnSelectionChange) {
                externalOnSelectionChange(ids);
            } else {
                setInternalSelectedIds(ids);
            }
        },
        [rowSelection, externalOnSelectionChange],
    );

    // --- 테이블 인스턴스 ---
    const table = useReactTable({
        data,
        columns: columns as ColumnDef<T, any>[],
        getRowId,
        getCoreRowModel: getCoreRowModel(),

        // 정렬
        ...(enableSorting && {
            enableSorting: true,
            enableMultiSort,
            getSortedRowModel: getSortedRowModel(),
        }),
        state: {
            sorting,
            ...(enablePagination && { pagination }),
            ...(enableSelection && { rowSelection }),
            ...(enableExpansion && { expanded }),
            ...(enableColumnVisibility && { columnVisibility }),
        },
        onSortingChange: onSortingChange as any,

        // 페이지네이션
        ...(enablePagination && {
            getPaginationRowModel: getPaginationRowModel(),
            onPaginationChange: onPaginationChange as any,
        }),

        // 행 선택
        ...(enableSelection && {
            enableRowSelection: true,
            onRowSelectionChange: onRowSelectionChange as any,
        }),

        // 행 확장
        ...(enableExpansion && {
            getExpandedRowModel: getExpandedRowModel(),
            onExpandedChange: onExpandedChange as any,
        }),

        // 컬럼 리사이즈
        ...(enableColumnResize && {
            enableColumnResizing: true,
            columnResizeMode: 'onChange' as const,
        }),

        // 컬럼 가시성
        ...(enableColumnVisibility && {
            onColumnVisibilityChange: onColumnVisibilityChange as any,
        }),
    });

    return table;
}
