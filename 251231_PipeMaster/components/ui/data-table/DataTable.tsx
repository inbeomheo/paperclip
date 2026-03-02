/**
 * DataTable - TanStack Table v8 기반 제네릭 공용 테이블 컴포넌트
 * 정렬, 페이지네이션, 행 선택, 확장, 컬럼 리사이즈/가시성을 옵트인 방식으로 지원
 */

import React, { useEffect } from 'react';
import type { DataTableProps } from './types';
import { useDataTable } from './useDataTable';
import { DataTableHeader } from './DataTableHeader';
import { DataTableBody } from './DataTableBody';
import { DataTablePagination } from './DataTablePagination';
import DataTableEmpty from './DataTableEmpty';

function DataTableInner<T>(props: DataTableProps<T>) {
    const {
        data,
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

    // 페이지 범위 초과 시 첫 페이지로 자동 보정 (useEffect로 래핑하여 렌더 중 setState 방지)
    const pageCount = table.getPageCount();
    const currentPage = table.getState().pagination.pageIndex;
    useEffect(() => {
        if (enablePagination && pageCount > 0 && currentPage >= pageCount) {
            table.setPageIndex(pageCount - 1);
        }
    }, [enablePagination, pageCount, currentPage, table]);

    const rows = table.getRowModel().rows;
    const totalColumns =
        table.getVisibleFlatColumns().length + (enableSelection ? 1 : 0);
    const isEmpty = data.length === 0;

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
                    {isEmpty ? (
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
            {enablePagination && !isEmpty && (
                <DataTablePagination table={table} />
            )}
        </div>
    );
}

export const DataTable = React.memo(DataTableInner) as typeof DataTableInner;
