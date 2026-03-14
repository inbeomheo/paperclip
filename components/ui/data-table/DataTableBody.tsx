/**
 * DataTableBody - 테이블 본문 렌더링
 * 행 렌더링, 선택 하이라이트, 클릭 핸들링
 */

import React from 'react';
import { flexRender, type Table } from '@tanstack/react-table';
import { cn } from '../../../lib/utils';
import { TABLE } from '../../../utils';

interface DataTableBodyProps<TData> {
  table: Table<TData>;
  enableSelection?: boolean;
  enableColumnResize?: boolean;
  selectedIds?: Set<string>;
  onRowClick?: (row: TData) => void;
  onRowDoubleClick?: (row: TData) => void;
  onRowContextMenu?: (e: React.MouseEvent, row: TData) => void;
  rowRef?: (index: number, el: HTMLTableRowElement | null) => void;
  rowClassName?: (row: TData, index: number) => string;
}

function DataTableBodyInner<TData>({
  table,
  enableSelection,
  enableColumnResize,
  selectedIds,
  onRowClick,
  onRowDoubleClick,
  onRowContextMenu,
  rowRef,
  rowClassName,
}: DataTableBodyProps<TData>) {
  const rows = table.getRowModel().rows;

  return (
    <tbody className={TABLE.tbodyDivider}>
      {rows.map((row, index) => {
        const isSelected = enableSelection && selectedIds?.has(row.id);

        return (
          <tr
            key={row.id}
            ref={rowRef ? (el) => rowRef(index, el) : undefined}
            className={cn(
              TABLE.rowHover,
              'bg-white dark:bg-slate-800',
              onRowClick && 'cursor-pointer',
              isSelected && 'bg-brand-50/30 dark:bg-brand-500/25',
              rowClassName?.(row.original, index),
            )}
            onClick={onRowClick ? () => onRowClick(row.original) : undefined}
            onDoubleClick={onRowDoubleClick ? () => onRowDoubleClick(row.original) : undefined}
            onContextMenu={onRowContextMenu ? (e) => onRowContextMenu(e, row.original) : undefined}
          >
            {row.getVisibleCells().map((cell, idx) => {
              const isLast = idx === row.getVisibleCells().length - 1;

              return (
                <td
                  key={cell.id}
                  className={cn(
                    'p-4 align-top',
                    !isLast && TABLE.tdBorder,
                  )}
                  style={enableColumnResize && cell.column.columnDef.enableResizing !== false
                    ? { width: cell.column.getSize() }
                    : undefined
                  }
                >
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              );
            })}
          </tr>
        );
      })}
    </tbody>
  );
}

// React.memo 제거: TanStack Table 인스턴스가 동일 참조를 유지하므로
// memo가 셀 내부 상태 변경(expand/collapse 등) 리렌더를 차단함
export const DataTableBody = DataTableBodyInner;
