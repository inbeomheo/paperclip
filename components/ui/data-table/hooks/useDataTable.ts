/**
 * useDataTable - TanStack Table 통합 훅
 * 정렬, 선택, 페이지네이션, 리사이즈, 가시성을 하나의 테이블 인스턴스로 관리
 */

import { useState, useCallback, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  type SortingState,
  type RowSelectionState,
  type PaginationState,
  type VisibilityState,
  type ColumnResizeMode,
} from '@tanstack/react-table';
import type { UseDataTableOptions } from '../types';

export function useDataTable<TData>({
  data,
  columns,
  getRowId,
  enableSorting = false,
  enableSelection = false,
  enablePagination = false,
  enableColumnResize = false,
  enableColumnVisibility = false,
  enableMultiSort = false,
  maxMultiSortColCount = 3,
  sorting: externalSorting,
  onSortingChange: externalOnSortingChange,
  selectedIds: externalSelectedIds,
  onSelectionChange: externalOnSelectionChange,
  initialPageSize = 20,
  pagination: externalPagination,
  onPaginationChange: externalOnPaginationChange,
  columnVisibility: externalColumnVisibility,
  onColumnVisibilityChange: externalOnColumnVisibilityChange,
  columnSizing: externalColumnSizing,
  onColumnSizingChange: externalOnColumnSizingChange,
}: UseDataTableOptions<TData>) {
  // === Internal states (used when no external control) ===
  const [internalSorting, setInternalSorting] = useState<SortingState>([]);
  const [internalRowSelection, setInternalRowSelection] = useState<RowSelectionState>({});
  const [internalPagination, setInternalPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: initialPageSize,
  });
  const [internalColumnVisibility, setInternalColumnVisibility] = useState<VisibilityState>({});
  const [internalColumnSizing, setInternalColumnSizing] = useState<Record<string, number>>({});

  // === Resolve controlled vs uncontrolled ===
  const sorting = externalSorting ?? internalSorting;
  const pagination = externalPagination ?? internalPagination;
  const columnVisibility = externalColumnVisibility ?? internalColumnVisibility;
  const columnSizing = externalColumnSizing ?? internalColumnSizing;

  // Selection: convert Set<string> ↔ RowSelectionState
  const rowSelection = useMemo(() => {
    if (externalSelectedIds) {
      const sel: RowSelectionState = {};
      externalSelectedIds.forEach(id => { sel[id] = true; });
      return sel;
    }
    return internalRowSelection;
  }, [externalSelectedIds, internalRowSelection]);

  // === Handlers ===
  const handleSortingChange = useCallback((updater: SortingState | ((prev: SortingState) => SortingState)) => {
    const next = typeof updater === 'function' ? updater(sorting) : updater;
    if (externalOnSortingChange) {
      externalOnSortingChange(next);
    } else {
      setInternalSorting(next);
    }
  }, [sorting, externalOnSortingChange]);

  const handleRowSelectionChange = useCallback((updater: RowSelectionState | ((prev: RowSelectionState) => RowSelectionState)) => {
    const next = typeof updater === 'function' ? updater(rowSelection) : updater;
    if (externalOnSelectionChange) {
      const ids = new Set(Object.keys(next).filter(k => next[k]));
      externalOnSelectionChange(ids);
    } else {
      setInternalRowSelection(next);
    }
  }, [rowSelection, externalOnSelectionChange]);

  const handlePaginationChange = useCallback((updater: PaginationState | ((prev: PaginationState) => PaginationState)) => {
    const next = typeof updater === 'function' ? updater(pagination) : updater;
    if (externalOnPaginationChange) {
      externalOnPaginationChange(next);
    } else {
      setInternalPagination(next);
    }
  }, [pagination, externalOnPaginationChange]);

  const handleColumnVisibilityChange = useCallback((updater: VisibilityState | ((prev: VisibilityState) => VisibilityState)) => {
    const next = typeof updater === 'function' ? updater(columnVisibility) : updater;
    if (externalOnColumnVisibilityChange) {
      externalOnColumnVisibilityChange(next);
    } else {
      setInternalColumnVisibility(next);
    }
  }, [columnVisibility, externalOnColumnVisibilityChange]);

  const handleColumnSizingChange = useCallback((updater: Record<string, number> | ((prev: Record<string, number>) => Record<string, number>)) => {
    const next = typeof updater === 'function' ? updater(columnSizing) : updater;
    if (externalOnColumnSizingChange) {
      externalOnColumnSizingChange(next);
    } else {
      setInternalColumnSizing(next);
    }
  }, [columnSizing, externalOnColumnSizingChange]);

  // === Table instance ===
  const table = useReactTable({
    data,
    columns,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    ...(enableSorting && { getSortedRowModel: getSortedRowModel() }),
    ...(enablePagination && { getPaginationRowModel: getPaginationRowModel() }),
    state: {
      sorting,
      rowSelection,
      pagination,
      columnVisibility,
      columnSizing,
    },
    onSortingChange: handleSortingChange as any,
    onRowSelectionChange: handleRowSelectionChange as any,
    onPaginationChange: handlePaginationChange as any,
    onColumnVisibilityChange: handleColumnVisibilityChange as any,
    onColumnSizingChange: handleColumnSizingChange as any,
    enableSorting,
    enableMultiSort,
    maxMultiSortColCount,
    enableRowSelection: enableSelection,
    columnResizeMode: enableColumnResize ? ('onChange' as ColumnResizeMode) : undefined,
    manualFiltering: true,
  });

  // === Selection helpers ===
  const selectedIds = useMemo(() => {
    return new Set(Object.keys(rowSelection).filter(k => rowSelection[k]));
  }, [rowSelection]);

  const toggleSelection = useCallback((id: string) => {
    handleRowSelectionChange(prev => {
      const next = { ...prev };
      if (next[id]) {
        delete next[id];
      } else {
        next[id] = true;
      }
      return next;
    });
  }, [handleRowSelectionChange]);

  const toggleSelectAll = useCallback(() => {
    const allIds = data.map(row => getRowId(row));
    const allSelected = allIds.length > 0 && allIds.every(id => rowSelection[id]);

    if (allSelected) {
      handleRowSelectionChange({});
    } else {
      const next: RowSelectionState = {};
      allIds.forEach(id => { next[id] = true; });
      handleRowSelectionChange(next);
    }
  }, [data, getRowId, rowSelection, handleRowSelectionChange]);

  const clearSelection = useCallback(() => {
    handleRowSelectionChange({});
  }, [handleRowSelectionChange]);

  // === Sorting helpers ===
  const handleSort = useCallback((columnId: string, event?: React.MouseEvent) => {
    const isMultiSort = enableMultiSort && event?.shiftKey;

    handleSortingChange(prev => {
      const existingIdx = prev.findIndex(s => s.id === columnId);

      if (isMultiSort) {
        if (existingIdx >= 0) {
          const existing = prev[existingIdx];
          if (existing.desc) {
            return prev.filter((_, i) => i !== existingIdx);
          }
          return prev.map((s, i) => i === existingIdx ? { ...s, desc: true } : s);
        }
        if (prev.length >= maxMultiSortColCount) return prev;
        return [...prev, { id: columnId, desc: false }];
      }

      // Single sort: asc → desc → none
      if (existingIdx >= 0 && prev.length === 1) {
        const existing = prev[0];
        if (existing.desc) return [];
        return [{ id: columnId, desc: true }];
      }
      return [{ id: columnId, desc: false }];
    });
  }, [enableMultiSort, maxMultiSortColCount, handleSortingChange]);

  const getSortDirection = useCallback((columnId: string): 'asc' | 'desc' | false => {
    const sort = sorting.find(s => s.id === columnId);
    if (!sort) return false;
    return sort.desc ? 'desc' : 'asc';
  }, [sorting]);

  const getSortIndex = useCallback((columnId: string): number | null => {
    if (sorting.length <= 1) return null;
    const idx = sorting.findIndex(s => s.id === columnId);
    return idx >= 0 ? idx + 1 : null;
  }, [sorting]);

  return {
    table,
    // Sorting
    sorting,
    handleSort,
    getSortDirection,
    getSortIndex,
    // Selection
    selectedIds,
    toggleSelection,
    toggleSelectAll,
    clearSelection,
    // Pagination
    pagination,
  };
}
