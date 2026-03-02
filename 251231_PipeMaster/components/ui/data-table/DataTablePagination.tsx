/**
 * DataTablePagination - 페이지네이션 UI
 * 기존 InventoryPagination.tsx 스타일 기반
 */

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Table } from '@tanstack/react-table';

interface DataTablePaginationProps<T> {
    table: Table<T>;
}

function DataTablePaginationInner<T>({ table }: DataTablePaginationProps<T>) {
    const { pageIndex, pageSize } = table.getState().pagination;
    const totalRows = table.getFilteredRowModel().rows.length;
    const pageCount = table.getPageCount();
    const startItem = pageIndex * pageSize + 1;
    const endItem = Math.min((pageIndex + 1) * pageSize, totalRows);

    return (
        <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between bg-white dark:bg-slate-800 lg:bg-slate-50/50 lg:dark:bg-slate-800/50 rounded-b-xl shrink-0 sticky bottom-0 lg:static z-10">
            <div className="text-xs text-slate-500 dark:text-slate-400 hidden lg:flex items-center gap-4">
                <span>
                    총 <span className="font-bold text-slate-700 dark:text-slate-200">{totalRows}</span>개 중{' '}
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                        {totalRows > 0 ? startItem : 0} - {endItem}
                    </span>{' '}
                    표시
                </span>
                <select
                    value={pageSize}
                    onChange={(e) => table.setPageSize(Number(e.target.value))}
                    className="ml-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-xs rounded px-2 py-1 outline-none"
                >
                    <option value={10}>10개씩</option>
                    <option value={20}>20개씩</option>
                    <option value={50}>50개씩</option>
                    <option value={100}>100개씩</option>
                </select>
            </div>

            <div className="flex items-center justify-center gap-2 w-full lg:w-auto">
                <button
                    type="button"
                    onClick={() => table.previousPage()}
                    disabled={!table.getCanPreviousPage()}
                    className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50"
                    aria-label="이전 페이지"
                >
                    <ChevronLeft size={16} />
                </button>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100 px-3">
                    {pageCount > 0 ? pageIndex + 1 : 0} / {pageCount}
                </span>
                <button
                    type="button"
                    onClick={() => table.nextPage()}
                    disabled={!table.getCanNextPage()}
                    className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50"
                    aria-label="다음 페이지"
                >
                    <ChevronRight size={16} />
                </button>
            </div>
        </div>
    );
}

export const DataTablePagination = React.memo(DataTablePaginationInner) as typeof DataTablePaginationInner;
