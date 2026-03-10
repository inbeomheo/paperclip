/**
 * DataTable - 통합 테이블 컴포넌트
 * TanStack Table v8 기반, 기능 옵트인 방식
 */

import React, { useState, useCallback, useMemo } from 'react';
import { cn } from '../../../lib/utils';
import { TABLE, CARD } from '../../../utils';
import { DataTableHeader } from './DataTableHeader';
import { DataTableBody } from './DataTableBody';
import { DataTablePagination } from './DataTablePagination';
import { DataTableEmpty } from './DataTableEmpty';
import { useDataTable } from './hooks/useDataTable';
import type { DataTableProps } from './types';
import { PackageSearch } from 'lucide-react';

const STORAGE_PREFIX = 'pipeMaster_colSize_';

function DataTableInner<TData>({
  data,
  columns,
  getRowId,
  // Feature flags
  enableSorting = false,
  enableSelection = false,
  enablePagination = false,
  enableColumnResize = false,
  enableColumnVisibility = false,
  enableMultiSort = false,
  maxMultiSortColCount = 3,
  // Sorting
  sorting: externalSorting,
  onSortingChange,
  // Selection
  selectedIds: externalSelectedIds,
  onSelectionChange,
  // Pagination
  initialPageSize = 20,
  pageSizeOptions,
  pagination: externalPagination,
  onPaginationChange,
  // Column visibility
  columnVisibility: externalColumnVisibility,
  onColumnVisibilityChange,
  // Column resize
  columnSizing: externalColumnSizing,
  onColumnSizingChange,
  // Auto resize + persist
  storageKey,
  // Row interaction
  onRowClick,
  onRowDoubleClick,
  onRowContextMenu,
  rowRef,
  rowClassName,
  // Empty state
  emptyTitle = '데이터가 없습니다',
  emptyDescription,
  emptyAction,
  emptyIcon,
  // Style
  className,
  maxHeight,
  tableClassName,
  tableFixed = false,
}: DataTableProps<TData>) {
  // storageKey가 있으면 자동으로 enableColumnResize + tableFixed + localStorage 저장/복원
  const hasStorageKey = !!storageKey;

  const [storedSizing, setStoredSizing] = useState<Record<string, number>>(() => {
    if (!hasStorageKey) return {};
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + storageKey);
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  });

  const handleStoredSizingChange = useCallback((sizing: Record<string, number>) => {
    setStoredSizing(sizing);
    localStorage.setItem(STORAGE_PREFIX + storageKey, JSON.stringify(sizing));
  }, [storageKey]);

  // storageKey가 있으면 자동 활성화 (외부 prop이 없을 때만)
  const resolvedEnableResize = enableColumnResize || hasStorageKey;
  const resolvedTableFixed = tableFixed || hasStorageKey;
  const resolvedColumnSizing = externalColumnSizing ?? (hasStorageKey ? storedSizing : undefined);
  const resolvedOnColumnSizingChange = onColumnSizingChange ?? (hasStorageKey ? handleStoredSizingChange : undefined);

  const {
    table,
    handleSort,
    getSortDirection,
    getSortIndex,
    selectedIds,
  } = useDataTable({
    data,
    columns,
    getRowId,
    enableSorting,
    enableSelection,
    enablePagination,
    enableColumnResize: resolvedEnableResize,
    enableColumnVisibility,
    enableMultiSort,
    maxMultiSortColCount,
    sorting: externalSorting,
    onSortingChange,
    selectedIds: externalSelectedIds,
    onSelectionChange,
    initialPageSize,
    pagination: externalPagination,
    onPaginationChange,
    columnVisibility: externalColumnVisibility,
    onColumnVisibilityChange,
    columnSizing: resolvedColumnSizing,
    onColumnSizingChange: resolvedOnColumnSizingChange,
  });

  // 사용자가 실제 리사이즈한 컬럼만 추적 (이 컬럼만 inline width 적용)
  const resizedColumnIds = useMemo(() => {
    const sizing = resolvedColumnSizing ?? {};
    return new Set(Object.keys(sizing));
  }, [resolvedColumnSizing]);

  const isEmpty = data.length === 0;
  const colCount = table.getVisibleFlatColumns().length;

  return (
    <div className={cn('overflow-hidden bg-white dark:bg-slate-800', CARD.section, className)}>
      <div className={maxHeight ? 'overflow-auto' : 'overflow-visible'} style={maxHeight ? { maxHeight } : undefined}>
        <table className={cn(TABLE.base, resolvedTableFixed && 'table-fixed', tableClassName)}>
          <DataTableHeader
            table={table}
            enableSorting={enableSorting}
            enableColumnResize={resolvedEnableResize}
            resizedColumnIds={resizedColumnIds}
            handleSort={handleSort}
            getSortDirection={getSortDirection}
            getSortIndex={getSortIndex}
          />
          {isEmpty ? (
            <DataTableEmpty
              colSpan={colCount}
              icon={emptyIcon ?? PackageSearch}
              title={emptyTitle}
              description={emptyDescription}
              action={emptyAction}
            />
          ) : (
            <DataTableBody
              table={table}
              enableSelection={enableSelection}
              selectedIds={selectedIds}
              onRowClick={onRowClick}
              onRowDoubleClick={onRowDoubleClick}
              onRowContextMenu={onRowContextMenu}
              rowRef={rowRef}
              rowClassName={rowClassName}
            />
          )}
        </table>
      </div>
      {enablePagination && !isEmpty && (
        <DataTablePagination table={table} pageSizeOptions={pageSizeOptions} />
      )}
    </div>
  );
}

export const DataTable = React.memo(DataTableInner) as typeof DataTableInner;
