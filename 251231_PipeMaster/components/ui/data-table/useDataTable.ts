/**
 * useDataTable - TanStack Table 인스턴스 생성 훅
 * Controlled/Uncontrolled 패턴 지원
 */

import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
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
    type RowSelectionState,
    type OnChangeFn,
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
        initialSorting,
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
    const [internalSorting, setInternalSorting] = useState<SortingState>(initialSorting ?? []);
    const [internalPagination, setInternalPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize,
    });

    // pageSize prop 변경 시 내부 상태 동기화
    useEffect(() => {
        if (!externalPagination) {
            setInternalPagination(prev =>
                prev.pageSize !== pageSize ? { pageIndex: 0, pageSize } : prev
            );
        }
    }, [pageSize, externalPagination]);

    const [internalSelectedIds, setInternalSelectedIds] = useState<Set<string>>(new Set());
    const [internalExpanded, setInternalExpanded] = useState<ExpandedState>({});
    const [internalColumnVisibility, setInternalColumnVisibility] = useState<VisibilityState>({});

    // --- Controlled vs Uncontrolled 결정 ---
    const sorting = externalSorting ?? internalSorting;
    const pagination = externalPagination ?? internalPagination;
    const selectedIds = externalSelectedIds ?? internalSelectedIds;
    const expanded = externalExpanded ?? internalExpanded;
    const columnVisibility = externalColumnVisibility ?? internalColumnVisibility;

    // --- Controlled 모드에서 최신 상태 참조용 ref ---
    const sortingRef = useRef(sorting);
    sortingRef.current = sorting;
    const paginationRef = useRef(pagination);
    paginationRef.current = pagination;
    const expandedRef = useRef(expanded);
    expandedRef.current = expanded;
    const columnVisibilityRef = useRef(columnVisibility);
    columnVisibilityRef.current = columnVisibility;

    const onSortingChange: OnChangeFn<SortingState> = useCallback(
        (updater) => {
            if (externalOnSortingChange) {
                const next = typeof updater === 'function' ? updater(sortingRef.current) : updater;
                externalOnSortingChange(next);
            } else {
                setInternalSorting(updater);
            }
        },
        [externalOnSortingChange],
    );

    const onPaginationChange: OnChangeFn<PaginationState> = useCallback(
        (updater) => {
            if (externalOnPaginationChange) {
                const next = typeof updater === 'function' ? updater(paginationRef.current) : updater;
                externalOnPaginationChange(next);
            } else {
                setInternalPagination(updater);
            }
        },
        [externalOnPaginationChange],
    );

    const onExpandedChange: OnChangeFn<ExpandedState> = useCallback(
        (updater) => {
            if (externalOnExpandedChange) {
                const next = typeof updater === 'function' ? updater(expandedRef.current) : updater;
                externalOnExpandedChange(next);
            } else {
                setInternalExpanded(updater);
            }
        },
        [externalOnExpandedChange],
    );

    const onColumnVisibilityChange: OnChangeFn<VisibilityState> = useCallback(
        (updater) => {
            if (externalOnColumnVisibilityChange) {
                const next = typeof updater === 'function' ? updater(columnVisibilityRef.current) : updater;
                externalOnColumnVisibilityChange(next);
            } else {
                setInternalColumnVisibility(updater);
            }
        },
        [externalOnColumnVisibilityChange],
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

    const rowSelectionRef = useRef(rowSelection);
    rowSelectionRef.current = rowSelection;

    const onRowSelectionChange: OnChangeFn<RowSelectionState> = useCallback(
        (updater) => {
            const next = typeof updater === 'function' ? updater(rowSelectionRef.current) : updater;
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
        [externalOnSelectionChange],
    );

    // --- 테이블 인스턴스 ---
    const table = useReactTable({
        data,
        columns,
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
        onSortingChange,

        // 페이지네이션
        ...(enablePagination && {
            getPaginationRowModel: getPaginationRowModel(),
            onPaginationChange,
        }),

        // 행 선택
        ...(enableSelection && {
            enableRowSelection: true,
            onRowSelectionChange,
        }),

        // 행 확장
        ...(enableExpansion && {
            getExpandedRowModel: getExpandedRowModel(),
            onExpandedChange,
        }),

        // 컬럼 리사이즈
        ...(enableColumnResize && {
            enableColumnResizing: true,
            columnResizeMode: 'onChange' as const,
        }),

        // 컬럼 가시성
        ...(enableColumnVisibility && {
            onColumnVisibilityChange,
        }),
    });

    return table;
}
