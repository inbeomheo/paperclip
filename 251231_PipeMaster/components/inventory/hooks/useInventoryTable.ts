/**
 * useInventoryTable - TanStack Table 통합 훅
 * 기존 커스텀 훅들을 TanStack Table API로 통합
 */

import { useMemo, useState, useCallback } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type ColumnResizeMode,
  type VisibilityState,
  type RowSelectionState,
  type PaginationState,
  type Table,
  type Row,
} from '@tanstack/react-table';
import { Material, Supplier } from '../../../types';
import { ColumnId, MaterialStats } from '../types';
import { STORAGE_KEYS } from '../../../hooks/inventory/constants';

// Re-export flexRender for use in components
export { flexRender };
export type { Table, Row };

interface UseInventoryTableOptions {
  /** Pre-filtered materials (from useInventoryFilters) */
  data: Material[];
  /** Supplier list for display */
  suppliers: Supplier[];
  /** Material stats map */
  materialStats: Record<string, MaterialStats>;
  /** Initial items per page */
  initialPageSize?: number;
}

interface UseInventoryTableReturn {
  table: Table<Material>;
  // Sorting helpers (backward compatible)
  sorting: SortingState;
  setSorting: React.Dispatch<React.SetStateAction<SortingState>>;
  handleSort: (columnId: string, event?: React.MouseEvent) => void;
  getSortDirection: (columnId: string) => 'asc' | 'desc' | false;
  getSortIndex: (columnId: string) => number | null;
  // Column visibility
  columnVisibility: VisibilityState;
  setColumnVisibility: React.Dispatch<React.SetStateAction<VisibilityState>>;
  toggleColumnVisibility: (columnId: string) => void;
  isColumnVisible: (columnId: string) => boolean;
  // Row selection
  rowSelection: RowSelectionState;
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelectionState>>;
  selectedIds: Set<string>;
  toggleSelection: (id: string) => void;
  toggleSelectAll: () => void;
  clearSelection: () => void;
  // Pagination
  pagination: PaginationState;
  setPagination: React.Dispatch<React.SetStateAction<PaginationState>>;
  pageCount: number;
  currentPageData: Material[];
  // Column resizing
  columnSizing: Record<string, number>;
  setColumnSizing: React.Dispatch<React.SetStateAction<Record<string, number>>>;
}

const STORAGE_KEY_VISIBILITY = STORAGE_KEYS.COLUMN_VISIBILITY;
const STORAGE_KEY_WIDTHS = STORAGE_KEYS.COLUMN_WIDTHS;

function loadFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved);
  } catch {}
  return defaultValue;
}

export function useInventoryTable({
  data,
  suppliers,
  materialStats,
  initialPageSize = 20,
}: UseInventoryTableOptions): UseInventoryTableReturn {
  // === States ===
  const [sorting, setSorting] = useState<SortingState>([]);

  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() =>
    loadFromStorage(STORAGE_KEY_VISIBILITY, {
      checkbox: true,
      item: true,
      category: true,
      stock: true,
      location: true,
      supplier: true,
      actions: true,
    })
  );

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: initialPageSize,
  });

  const [columnSizing, setColumnSizing] = useState<Record<string, number>>(() =>
    loadFromStorage(STORAGE_KEY_WIDTHS, {
      item: 280,
      category: 120,
      stock: 320,
      location: 140,
      supplier: 140,
    })
  );

  // === Persist visibility changes ===
  const handleVisibilityChange = useCallback((updater: VisibilityState | ((prev: VisibilityState) => VisibilityState)) => {
    setColumnVisibility(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try { localStorage.setItem(STORAGE_KEY_VISIBILITY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  // === Column definitions (empty - we render manually, TanStack handles state only) ===
  const columns = useMemo<ColumnDef<Material, unknown>[]>(() => [], []);

  // === Table instance ===
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    // Sorting
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      pagination,
      columnSizing,
    },
    onSortingChange: setSorting,
    onColumnVisibilityChange: handleVisibilityChange,
    onRowSelectionChange: setRowSelection,
    onPaginationChange: setPagination,
    onColumnSizingChange: setColumnSizing,
    // Config
    enableMultiSort: true,
    maxMultiSortColCount: 3,
    enableRowSelection: true,
    getRowId: (row) => row.id,
    columnResizeMode: 'onChange' as ColumnResizeMode,
    manualFiltering: true, // We handle filtering externally
  });

  // === Sorting helpers ===
  const handleSort = useCallback((columnId: string, event?: React.MouseEvent) => {
    const isMultiSort = event?.shiftKey;

    setSorting(prev => {
      const existingIdx = prev.findIndex(s => s.id === columnId);

      if (isMultiSort) {
        if (existingIdx >= 0) {
          // Toggle direction or remove
          const existing = prev[existingIdx];
          if (existing.desc) {
            // Remove from multi-sort
            return prev.filter((_, i) => i !== existingIdx);
          }
          // Toggle to desc
          return prev.map((s, i) => i === existingIdx ? { ...s, desc: true } : s);
        }
        // Add new sort (max 3)
        if (prev.length >= 3) return prev;
        return [...prev, { id: columnId, desc: false }];
      }

      // Single sort
      if (existingIdx >= 0 && prev.length === 1) {
        const existing = prev[0];
        if (existing.desc) {
          return []; // Remove sort
        }
        return [{ id: columnId, desc: true }];
      }
      return [{ id: columnId, desc: false }];
    });
  }, []);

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

  // === Column visibility helpers ===
  const toggleColumnVisibility = useCallback((columnId: string) => {
    // Don't allow hiding required columns
    const required = ['checkbox', 'item', 'stock', 'actions'];
    if (required.includes(columnId)) return;

    handleVisibilityChange(prev => ({
      ...prev,
      [columnId]: !prev[columnId],
    }));
  }, [handleVisibilityChange]);

  const isColumnVisible = useCallback((columnId: string): boolean => {
    return columnVisibility[columnId] !== false;
  }, [columnVisibility]);

  // === Row selection helpers ===
  const selectedIds = useMemo(() => {
    return new Set(Object.keys(rowSelection).filter(k => rowSelection[k]));
  }, [rowSelection]);

  const toggleSelection = useCallback((id: string) => {
    setRowSelection(prev => {
      const next = { ...prev };
      if (next[id]) {
        delete next[id];
      } else {
        next[id] = true;
      }
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    const allIds = data.map(m => m.id);
    const allSelected = allIds.every(id => rowSelection[id]);

    if (allSelected) {
      setRowSelection({});
    } else {
      const next: RowSelectionState = {};
      allIds.forEach(id => { next[id] = true; });
      setRowSelection(next);
    }
  }, [data, rowSelection]);

  const clearSelection = useCallback(() => {
    setRowSelection({});
  }, []);

  // === Pagination helpers ===
  const pageCount = Math.ceil(data.length / pagination.pageSize);

  const currentPageData = useMemo(() => {
    const start = pagination.pageIndex * pagination.pageSize;
    return data.slice(start, start + pagination.pageSize);
  }, [data, pagination]);

  return {
    table,
    sorting, setSorting,
    handleSort, getSortDirection, getSortIndex,
    columnVisibility, setColumnVisibility: handleVisibilityChange,
    toggleColumnVisibility, isColumnVisible,
    rowSelection, setRowSelection,
    selectedIds, toggleSelection, toggleSelectAll, clearSelection,
    pagination, setPagination,
    pageCount, currentPageData,
    columnSizing, setColumnSizing,
  };
}
