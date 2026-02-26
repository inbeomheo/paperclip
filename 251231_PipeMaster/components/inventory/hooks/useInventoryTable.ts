/**
 * useInventoryTable - TanStack Table 통합 훅
 * 기존 커스텀 훅들을 TanStack Table API로 통합
 */

import { useMemo, useState, useCallback } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type ColumnResizeMode,
  type VisibilityState,
  type RowSelectionState,
  type PaginationState,
  type Table,
  type Row,
} from '@tanstack/react-table';
import { Material } from '../../../types';
import { STORAGE_KEYS } from '../../../hooks/inventory/constants';

// Re-export flexRender for use in components
export { flexRender };
export type { Table, Row };

interface UseInventoryTableOptions {
  /** Pre-filtered materials (from useInventoryFilters) */
  data: Material[];
  /** Initial items per page */
  initialPageSize?: number;
  /** Column definitions (defined in InventoryList, passed here for TanStack table) */
  columns: ColumnDef<Material, any>[];
}

interface UseInventoryTableReturn {
  table: Table<Material>;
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
  initialPageSize = 20,
  columns,
}: UseInventoryTableOptions): UseInventoryTableReturn {
  // === States ===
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

  // === Table instance ===
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: {
      columnVisibility,
      rowSelection,
      pagination,
      columnSizing,
    },
    onColumnVisibilityChange: handleVisibilityChange,
    onRowSelectionChange: setRowSelection,
    onPaginationChange: setPagination,
    onColumnSizingChange: setColumnSizing,
    // Config
    enableSorting: false, // 정렬은 useInventoryFilters가 외부에서 처리
    enableRowSelection: true,
    getRowId: (row) => row.id,
    columnResizeMode: 'onChange' as ColumnResizeMode,
    manualFiltering: true, // We handle filtering externally
  });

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
    columnVisibility, setColumnVisibility: handleVisibilityChange,
    toggleColumnVisibility, isColumnVisible,
    rowSelection, setRowSelection,
    selectedIds, toggleSelection, toggleSelectAll, clearSelection,
    pagination, setPagination,
    pageCount, currentPageData,
    columnSizing, setColumnSizing,
  };
}
