/**
 * DataTable - TanStack Table v8 기반 제네릭 공용 테이블 컴포넌트
 * 정렬, 페이지네이션, 행 선택, 확장, 컬럼 리사이즈/가시성을 옵트인 방식으로 지원
 */

import React from 'react';
import type { DataTableProps } from './types';
import { useDataTable } from './useDataTable';
import { DataTableHeader } from './DataTableHeader';
import { DataTableBody } from './DataTableBody';
import { DataTablePagination } from './DataTablePagination';
import DataTableEmpty from './DataTableEmpty';

function DataTableInner<T>(props: DataTableProps<T>) {
    const {
        enableSorting,
        enableMultiSort,
        enableSelection,
        enablePagination,
        enableExpansion,
        enableColumnResize,
        renderSubRow,
        onRowClick,
        onRowDoubleClick,
        emptyMessage,
        emptyIcon,
        className = '',
        compact = false,
        stickyHeader = false,
    } = props;

    const table = useDataTable(props);
    const rows = table.getRowModel().rows;
    const totalColumns =
        table.getVisibleFlatColumns().length + (enableSelection ? 1 : 0);

    return (
        <div
            className={`bg-white dark:bg-slate-800 rounded-xl shadow-card border border-slate-300 dark:border-slate-700 overflow-hidden flex flex-col ${className}`}
        >
            <div className="overflow-x-auto flex-1">
                <table className="w-full border-collapse">
                    <DataTableHeader
                        table={table}
                        enableSorting={enableSorting}
                        enableMultiSort={enableMultiSort}
                        enableSelection={enableSelection}
                        enableColumnResize={enableColumnResize}
                        stickyHeader={stickyHeader}
                        compact={compact}
                    />
                    {rows.length === 0 ? (
                        <DataTableEmpty
                            colSpan={totalColumns}
                            message={emptyMessage}
                            icon={emptyIcon}
                        />
                    ) : (
                        <DataTableBody
                            table={table}
                            enableSelection={enableSelection}
                            enableExpansion={enableExpansion}
                            renderSubRow={renderSubRow}
                            onRowClick={onRowClick}
                            onRowDoubleClick={onRowDoubleClick}
                            compact={compact}
                        />
                    )}
                </table>
            </div>
            {enablePagination && rows.length > 0 && (
                <DataTablePagination table={table} />
            )}
        </div>
    );
}

export const DataTable = React.memo(DataTableInner) as typeof DataTableInner;
