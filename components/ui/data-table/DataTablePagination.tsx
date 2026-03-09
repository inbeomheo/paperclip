/**
 * DataTablePagination - 통합 페이지네이션
 * InventoryPagination을 기반으로 DataTable 전용으로 재설계
 */

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Table } from '@tanstack/react-table';
import { SELECT } from '../../../utils';

interface DataTablePaginationProps<TData> {
  table: Table<TData>;
  pageSizeOptions?: number[];
}

function DataTablePaginationInner<TData>({
  table,
  pageSizeOptions = [10, 20, 50, 100],
}: DataTablePaginationProps<TData>) {
  const { pageIndex, pageSize } = table.getState().pagination;
  const pageCount = table.getPageCount();
  const totalItems = table.getFilteredRowModel().rows.length;
  const startItem = pageIndex * pageSize + 1;
  const endItem = Math.min((pageIndex + 1) * pageSize, totalItems);

  if (totalItems === 0) return null;

  return (
    <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between bg-white dark:bg-white/[0.04] lg:bg-slate-50/50 lg:dark:bg-white/[0.04] rounded-b-xl shrink-0 sticky bottom-0 lg:static z-10 shadow-t-sm lg:shadow-none">
      <div className="text-xs text-slate-500 dark:text-slate-400 hidden lg:flex items-center gap-4">
        <span>
          총 <span className="font-bold text-slate-700 dark:text-slate-200">{totalItems}</span>개 중{' '}
          <span className="font-bold text-slate-700 dark:text-slate-200">
            {startItem} - {endItem}
          </span>{' '}
          표시
        </span>
        <select
          value={pageSize}
          onChange={(e) => table.setPageSize(Number(e.target.value))}
          className={`ml-2 ${SELECT.base} border border-slate-300 dark:border-slate-700 text-slate-700 text-xs rounded px-2 py-1 outline-none`}
          aria-label="페이지당 행 수"
        >
          {pageSizeOptions.map(size => (
            <option key={size} value={size} className={SELECT.option}>
              {size}개씩
            </option>
          ))}
        </select>
      </div>
      {/* 모바일: 축약 정보 + 페이지 크기 */}
      <div className="flex lg:hidden items-center gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0">
        <span className="font-medium text-slate-700 dark:text-slate-200">
          {totalItems > 0 ? startItem : 0}-{endItem} / {totalItems}
        </span>
        <select
          value={pageSize}
          onChange={(e) => table.setPageSize(Number(e.target.value))}
          className={`${SELECT.base} border border-slate-300 dark:border-slate-700 text-slate-700 text-xs rounded px-1.5 py-1 outline-none`}
          aria-label="페이지당 행 수"
        >
          {pageSizeOptions.map(size => (
            <option key={size} value={size} className={SELECT.option}>
              {size}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
          aria-label="이전 페이지"
          className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.1] disabled:opacity-50"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="text-sm font-bold text-slate-800 dark:text-slate-100 px-3">
          {pageIndex + 1} / {pageCount}
        </span>
        <button
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
          aria-label="다음 페이지"
          className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.1] disabled:opacity-50"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export const DataTablePagination = React.memo(DataTablePaginationInner) as typeof DataTablePaginationInner;
