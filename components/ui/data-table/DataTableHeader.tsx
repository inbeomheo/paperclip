/**
 * DataTableHeader - 테이블 헤더 렌더링
 * 정렬 UI, 리사이즈 핸들 통합
 */

import React from 'react';
import { flexRender, type Table, type Header } from '@tanstack/react-table';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { TABLE } from '../../../utils';

interface DataTableHeaderProps<TData> {
  table: Table<TData>;
  enableSorting?: boolean;
  enableColumnResize?: boolean;
  /** 사용자가 실제 리사이즈한 컬럼 ID Set (이 컬럼만 inline width 적용) */
  resizedColumnIds?: Set<string>;
  handleSort?: (columnId: string, event?: React.MouseEvent) => void;
  getSortDirection?: (columnId: string) => 'asc' | 'desc' | false;
  getSortIndex?: (columnId: string) => number | null;
}

function DataTableHeaderInner<TData>({
  table,
  enableSorting,
  enableColumnResize,
  resizedColumnIds,
  handleSort,
  getSortDirection,
  getSortIndex,
}: DataTableHeaderProps<TData>) {
  const headerGroups = table.getHeaderGroups();

  return (
    <thead className={TABLE.thead}>
      {headerGroups.map(headerGroup => (
        <tr key={headerGroup.id}>
          {headerGroup.headers.map((header, idx) => {
            const isLast = idx === headerGroup.headers.length - 1;
            const canSort = enableSorting && header.column.getCanSort();
            const sortDir = canSort && getSortDirection
              ? getSortDirection(header.column.id)
              : false;
            const sortIndex = canSort && getSortIndex
              ? getSortIndex(header.column.id)
              : null;

            return (
              <th
                key={header.id}
                className={cn(
                  TABLE.th,
                  'relative group',
                  !isLast && TABLE.thBorder,
                  canSort && 'cursor-pointer select-none hover:bg-slate-100 dark:hover:bg-slate-800',
                  sortDir
                    ? 'text-brand-600 dark:text-brand-400 bg-brand-50/40 dark:bg-brand-900/20'
                    : '',
                )}
                style={enableColumnResize && (header.column.getIsResizing() || resizedColumnIds?.has(header.column.id))
                  ? { width: header.getSize() }
                  : undefined
                }
                onClick={canSort && handleSort
                  ? (e) => handleSort(header.column.id, e)
                  : undefined
                }
              >
                <div className="flex items-center justify-center gap-1">
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())
                  }
                  {canSort && (
                    <SortIndicator direction={sortDir} index={sortIndex} />
                  )}
                </div>
                {enableColumnResize && !isLast && (
                  <DataTableColumnResizer header={header} />
                )}
              </th>
            );
          })}
        </tr>
      ))}
    </thead>
  );
}

/** 정렬 방향 아이콘 */
function SortIndicator({ direction, index }: { direction: 'asc' | 'desc' | false; index: number | null }) {
  if (!direction) {
    return <ChevronsUpDown size={14} className="text-slate-300 dark:text-slate-500" />;
  }

  return (
    <span className="inline-flex items-center text-brand-600 dark:text-brand-400">
      {direction === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      {index !== null && (
        <span className="text-[10px] font-bold ml-0.5">{index}</span>
      )}
    </span>
  );
}

/** 컬럼 리사이즈 핸들 — 시각 폭 w-1 유지, hit-area를 padding으로 확장 */
function DataTableColumnResizer<TData>({ header }: { header: Header<TData, unknown> }) {
  return (
    <div
      onMouseDown={header.getResizeHandler()}
      onTouchStart={header.getResizeHandler()}
      role="separator"
      aria-orientation="vertical"
      tabIndex={0}
      className={cn(
        'absolute right-0 top-0 h-full w-1 cursor-col-resize select-none touch-none',
        // hit-area 확장: 좌우 padding 으로 클릭 영역 12px 확보, 배경은 내부 ::after 로 표시
        '-translate-x-1/2 px-[6px] box-content',
        // 기본: 투명 → hover/focus: 배경 표시
        'after:absolute after:inset-y-0 after:left-1/2 after:-translate-x-1/2 after:w-1 after:transition-colors',
        'hover:after:bg-brand-500/50 focus-visible:after:bg-brand-500/50 active:after:bg-brand-500',
        header.column.getIsResizing() && 'after:bg-brand-500',
      )}
    />
  );
}

export const DataTableHeader = React.memo(DataTableHeaderInner) as typeof DataTableHeaderInner;
