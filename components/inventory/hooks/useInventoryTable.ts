/**
 * useInventoryTable - 선택, 컬럼 가시성, 페이지네이션, 컬럼 크기 관리
 * (정렬/필터링은 useInventoryFilters에서 처리)
 */

import { useMemo, useState, useCallback, useEffect } from 'react';
import { Material, Supplier } from '../../../types';
import { MaterialStats } from '../types';

interface UseInventoryTableOptions {
  /** Pre-filtered & sorted materials (from useInventoryFilters) */
  data: Material[];
  /** Supplier list for display */
  suppliers: Supplier[];
  /** Material stats map */
  materialStats: Record<string, MaterialStats>;
  /** Initial items per page */
  initialPageSize?: number;
}

interface UseInventoryTableReturn {
  // Row selection
  selectedIds: Set<string>;
  toggleSelection: (id: string) => void;
  toggleSelectAll: () => void;
  clearSelection: () => void;
  // Column visibility
  columnVisibility: Record<string, boolean>;
  toggleColumnVisibility: (columnId: string) => void;
  isColumnVisible: (columnId: string) => boolean;
  // Pagination
  pagination: { pageIndex: number; pageSize: number };
  setPagination: React.Dispatch<React.SetStateAction<{ pageIndex: number; pageSize: number }>>;
  pageCount: number;
  currentPageData: Material[];
  // Column resizing
  columnSizing: Record<string, number>;
  setColumnSizing: React.Dispatch<React.SetStateAction<Record<string, number>>>;
}

const STORAGE_KEY_VISIBILITY = 'inventoryColumnVisibility';
const STORAGE_KEY_WIDTHS = 'inventoryColumnWidths';

function loadFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved);
  } catch {}
  return defaultValue;
}

export function useInventoryTable({
  data,
  initialPageSize = 10,
}: UseInventoryTableOptions): UseInventoryTableReturn {
  // === Column Visibility ===
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>(() =>
    loadFromStorage(STORAGE_KEY_VISIBILITY, {
      checkbox: true,
      item: true,
      category: true,
      stock: true,
      location: true,
      supplier: true,
    })
  );

  // === Row Selection ===
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});

  // === Pagination ===
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: initialPageSize,
  });

  // Auto-correct page index when out of range (e.g., after filter changes)
  useEffect(() => {
    const maxPage = Math.max(0, Math.ceil(data.length / pagination.pageSize) - 1);
    if (pagination.pageIndex > maxPage) {
      setPagination(prev => ({ ...prev, pageIndex: 0 }));
    }
  }, [data.length, pagination.pageIndex, pagination.pageSize]);

  // === Column Sizing ===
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
  const persistVisibility = useCallback((next: Record<string, boolean>) => {
    try { localStorage.setItem(STORAGE_KEY_VISIBILITY, JSON.stringify(next)); } catch {}
  }, []);

  // === Column visibility helpers ===
  const toggleColumnVisibility = useCallback((columnId: string) => {
    const required = ['checkbox', 'item', 'stock'];
    if (required.includes(columnId)) return;

    setColumnVisibility(prev => {
      const next = { ...prev, [columnId]: !prev[columnId] };
      persistVisibility(next);
      return next;
    });
  }, [persistVisibility]);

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
      const next: Record<string, boolean> = {};
      allIds.forEach(id => { next[id] = true; });
      setRowSelection(next);
    }
  }, [data, rowSelection]);

  const clearSelection = useCallback(() => {
    setRowSelection({});
  }, []);

  // === Pagination helpers ===
  const pageCount = Math.max(1, Math.ceil(data.length / pagination.pageSize));

  const currentPageData = useMemo(() => {
    const start = pagination.pageIndex * pagination.pageSize;
    return data.slice(start, start + pagination.pageSize);
  }, [data, pagination]);

  return {
    selectedIds, toggleSelection, toggleSelectAll, clearSelection,
    columnVisibility, toggleColumnVisibility, isColumnVisible,
    pagination, setPagination, pageCount, currentPageData,
    columnSizing, setColumnSizing,
  };
}
