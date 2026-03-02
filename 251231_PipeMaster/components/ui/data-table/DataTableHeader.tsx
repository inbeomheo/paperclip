/**
 * DataTableHeader - 테이블 헤더 렌더링
 * 정렬 아이콘, 리사이즈 핸들, 전체선택 체크박스 지원
 */

import React from 'react';
import { flexRender, type Table, type Header } from '@tanstack/react-table';
import { ArrowUpDown, ArrowUp, ArrowDown, CheckSquare, Square } from 'lucide-react';

interface DataTableHeaderProps<T> {
    table: Table<T>;
    enableSorting?: boolean;
    enableMultiSort?: boolean;
    enableSelection?: boolean;
    enableColumnResize?: boolean;
    stickyHeader?: boolean;
    compact?: boolean;
}

function SortIcon<T>({ header, enableMultiSort }: { header: Header<T, unknown>; enableMultiSort?: boolean }) {
    const sorted = header.column.getIsSorted();
    const sortIndex = header.column.getSortIndex();

    return (
        <span className="inline-flex items-center gap-0.5 ml-1">
            {sorted === 'asc' ? (
                <ArrowUp size={12} className="text-brand-500" />
            ) : sorted === 'desc' ? (
                <ArrowDown size={12} className="text-brand-500" />
            ) : (
                <ArrowUpDown size={12} className="text-slate-400 dark:text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity" />
            )}
            {enableMultiSort && sorted && sortIndex >= 0 && (
                <span className="text-[10px] bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 px-1 rounded">
                    {sortIndex + 1}
                </span>
            )}
        </span>
    );
}

function DataTableHeaderInner<T>({
    table,
    enableSorting = false,
    enableMultiSort = false,
    enableSelection = false,
    enableColumnResize = false,
    stickyHeader = false,
    compact = false,
}: DataTableHeaderProps<T>) {
    const cellPadding = compact ? 'px-3 py-2' : 'px-4 py-3';

    return (
        <thead
            className={`bg-slate-50/80 dark:bg-slate-700/80 backdrop-blur border-b-2 border-slate-300 dark:border-slate-600 ${
                stickyHeader ? 'sticky top-0 z-30' : ''
            }`}
        >
            {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                    {enableSelection && (
                        <th
                            className={`${cellPadding} w-10 text-center border-r border-slate-200 dark:border-slate-600`}
                        >
                            <button
                                type="button"
                                onClick={table.getToggleAllRowsSelectedHandler()}
                                className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-600 rounded transition-colors"
                                aria-label={table.getIsAllRowsSelected() ? '전체 선택 해제' : '전체 선택'}
                            >
                                {table.getIsAllRowsSelected() ? (
                                    <CheckSquare size={16} className="text-brand-600 dark:text-brand-400" />
                                ) : table.getIsSomeRowsSelected() ? (
                                    <CheckSquare size={16} className="text-brand-400 dark:text-brand-500 opacity-60" />
                                ) : (
                                    <Square size={16} className="text-slate-400 dark:text-slate-500" />
                                )}
                            </button>
                        </th>
                    )}
                    {headerGroup.headers.map((header) => {
                        const canSort = enableSorting && header.column.getCanSort();
                        const sorted = header.column.getIsSorted();
                        return (
                        <th
                            key={header.id}
                            className={`${cellPadding} text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider border-r border-slate-200 dark:border-slate-600 last:border-r-0 ${
                                canSort ? 'group cursor-pointer select-none' : ''
                            }`}
                            style={enableColumnResize ? { width: header.getSize(), position: 'relative' } : undefined}
                            onClick={
                                canSort
                                    ? header.column.getToggleSortingHandler()
                                    : undefined
                            }
                            {...(canSort ? {
                                tabIndex: 0,
                                'aria-sort': sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none',
                                onKeyDown: (e: React.KeyboardEvent) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        header.column.toggleSorting();
                                    }
                                },
                            } : {})}
                        >
                            <div className="flex items-center">
                                {header.isPlaceholder
                                    ? null
                                    : flexRender(header.column.columnDef.header, header.getContext())}
                                {enableSorting && header.column.getCanSort() && (
                                    <SortIcon header={header} enableMultiSort={enableMultiSort} />
                                )}
                            </div>
                            {enableColumnResize && (
                                <div
                                    onMouseDown={header.getResizeHandler()}
                                    onTouchStart={header.getResizeHandler()}
                                    onClick={(e) => e.stopPropagation()}
                                    className={`absolute right-0 top-0 h-full w-1 cursor-col-resize select-none touch-none hover:bg-brand-400 ${
                                        header.column.getIsResizing() ? 'bg-brand-500' : ''
                                    }`}
                                />
                            )}
                        </th>
                        );
                    })}
                </tr>
            ))}
        </thead>
    );
}

export const DataTableHeader = React.memo(DataTableHeaderInner) as typeof DataTableHeaderInner;
