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
  handleSort?: (columnId: string, event?: React.MouseEvent) => void;
  getSortDirection?: (columnId: string) => 'asc' | 'desc' | false;
  getSortIndex?: (columnId: string) => number | null;
}

function DataTableHeaderInner<TData>({
  table,
  enableSorting,
  enableColumnResize,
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
                style={enableColumnResize && header.column.columnDef.enableResizing !== false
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
                {enableColumnResize && !isLast && header.column.getCanResize() && (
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

/** 컬럼 리사이즈 핸들 — 컬럼 경계선 자체가 핸들 역할 */
function DataTableColumnResizer<TData>({ header }: { header: Header<TData, unknown> }) {
  /** 더블클릭 시 해당 컬럼 셀 내용에 맞게 너비 자동 조정 (Excel 스타일) */
  const autoFitColumn = (e: React.MouseEvent) => {
    e.stopPropagation();

    const columnId = header.column.id;
    const columnIndex = header.index;

    // 리사이저가 속한 table 요소를 DOM에서 탐색
    const thEl = (e.target as HTMLElement).closest('th');
    const tableEl = thEl?.closest('table');
    if (!tableEl) return;

    // 해당 컬럼 인덱스의 모든 th/td 셀 내용 너비 측정
    const cells = tableEl.querySelectorAll(
      `tr th:nth-child(${columnIndex + 1}), tr td:nth-child(${columnIndex + 1})`
    );

    let maxWidth = 50; // 최소 너비
    cells.forEach(cell => {
      const contentWidth = cell.scrollWidth;
      if (contentWidth > maxWidth) maxWidth = contentWidth;
    });

    // 패딩 여유 추가, 최대 600px 제한
    maxWidth = Math.min(maxWidth + 16, 600);

    header.getContext().table.setColumnSizing(prev => ({
      ...prev,
      [columnId]: maxWidth,
    }));
  };

  /** 리사이즈 시작 시 현재 DOM 너비를 TanStack에 동기화 (크기 점프 방지) */
  const handleResizeStart = (e: React.MouseEvent | React.TouchEvent) => {
    const th = (e.target as HTMLElement).closest('th');
    if (th) {
      const currentWidth = th.offsetWidth;
      header.getContext().table.setColumnSizing(prev => ({
        ...prev,
        [header.column.id]: currentWidth,
      }));
    }
    // 원래 리사이즈 핸들러 실행
    header.getResizeHandler()(e);
  };

  return (
    <div
      onMouseDown={handleResizeStart}
      onTouchStart={handleResizeStart}
      onDoubleClick={autoFitColumn}
      role="separator"
      aria-orientation="vertical"
      tabIndex={0}
      className={cn(
        'absolute right-0 top-0 h-full cursor-col-resize select-none touch-none',
        // 경계선 항상 표시
        'w-px bg-slate-200 dark:bg-slate-700',
        // hover 시 강조 (너비 넓어지고 색상 변경)
        'hover:w-0.5 hover:bg-brand-500 active:bg-brand-500',
        // hit-area 확장 (투명 패딩)
        'before:absolute before:inset-y-0 before:-left-2 before:-right-2 before:content-[""]',
        header.column.getIsResizing() && 'w-0.5 bg-brand-500',
      )}
    />
  );
}

export const DataTableHeader = React.memo(DataTableHeaderInner) as typeof DataTableHeaderInner;
