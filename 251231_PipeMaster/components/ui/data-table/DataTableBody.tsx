/**
 * DataTableBody - 테이블 바디 렌더링
 * flexRender, 행 클릭/선택, 확장 행 지원
 */

import React from 'react';
import { flexRender, type Table, type Row } from '@tanstack/react-table';
import { CheckSquare, Square } from 'lucide-react';

interface DataTableBodyProps<T> {
    table: Table<T>;
    enableSelection?: boolean;
    enableExpansion?: boolean;
    renderSubRow?: (row: Row<T>) => React.ReactNode;
    onRowClick?: (row: T) => void;
    onRowDoubleClick?: (row: T) => void;
    compact?: boolean;
}

function DataTableBodyInner<T>({
    table,
    enableSelection = false,
    enableExpansion = false,
    renderSubRow,
    onRowClick,
    onRowDoubleClick,
    compact = false,
}: DataTableBodyProps<T>) {
    const cellPadding = compact ? 'px-3 py-2' : 'px-4 py-3';
    const rows = table.getRowModel().rows;

    return (
        <tbody>
            {rows.map((row) => {
                const isSelected = row.getIsSelected();
                const isExpanded = enableExpansion && row.getIsExpanded();

                return (
                    <React.Fragment key={row.id}>
                        <tr
                            className={`border-b border-slate-200 dark:border-slate-700 transition-colors ${
                                isSelected
                                    ? 'bg-brand-50/30 dark:bg-brand-900/20'
                                    : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700'
                            } ${onRowClick || onRowDoubleClick ? 'cursor-pointer' : ''}`}
                            onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                            onDoubleClick={onRowDoubleClick ? () => onRowDoubleClick(row.original) : undefined}
                        >
                            {enableSelection && (
                                <td
                                    className={`${cellPadding} w-10 text-center border-r border-slate-100 dark:border-slate-700`}
                                >
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            row.toggleSelected();
                                        }}
                                        className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-600 rounded transition-colors"
                                        aria-label={isSelected ? '선택 해제' : '선택'}
                                    >
                                        {isSelected ? (
                                            <CheckSquare size={16} className="text-brand-600 dark:text-brand-400" />
                                        ) : (
                                            <Square size={16} className="text-slate-400 dark:text-slate-500" />
                                        )}
                                    </button>
                                </td>
                            )}
                            {row.getVisibleCells().map((cell) => (
                                <td
                                    key={cell.id}
                                    className={`${cellPadding} text-sm text-slate-700 dark:text-slate-200 border-r border-slate-100 dark:border-slate-700 last:border-r-0`}
                                >
                                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                </td>
                            ))}
                        </tr>
                        {isExpanded && renderSubRow && (
                            <tr className="bg-slate-50/50 dark:bg-slate-800/50">
                                <td
                                    colSpan={
                                        row.getVisibleCells().length + (enableSelection ? 1 : 0)
                                    }
                                    className="p-0"
                                >
                                    {renderSubRow(row)}
                                </td>
                            </tr>
                        )}
                    </React.Fragment>
                );
            })}
        </tbody>
    );
}

export const DataTableBody = React.memo(DataTableBodyInner) as typeof DataTableBodyInner;
