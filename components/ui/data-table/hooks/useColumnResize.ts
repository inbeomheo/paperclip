/**
 * useColumnResize - 컬럼 리사이즈 핸들 로직
 * Phase 6 (InventoryList)에서 활성화
 */

import { useCallback, useRef } from 'react';
import type { Header } from '@tanstack/react-table';

interface UseColumnResizeOptions {
  /** 최소 컬럼 너비 (px) */
  minWidth?: number;
  /** 최대 컬럼 너비 (px) */
  maxWidth?: number;
}

export function useColumnResize<TData>({
  minWidth = 60,
  maxWidth = 600,
}: UseColumnResizeOptions = {}) {
  const startXRef = useRef(0);
  const startWidthRef = useRef(0);

  const onResizeStart = useCallback((
    e: React.MouseEvent | React.TouchEvent,
    header: Header<TData, unknown>,
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    startXRef.current = clientX;
    startWidthRef.current = header.getSize();

    const onMove = (moveEvent: MouseEvent | TouchEvent) => {
      const currentX = 'touches' in moveEvent ? moveEvent.touches[0].clientX : moveEvent.clientX;
      const diff = currentX - startXRef.current;
      const newWidth = Math.max(minWidth, Math.min(maxWidth, startWidthRef.current + diff));
      header.column.columnDef.size = newWidth;
      header.getContext().table.setColumnSizing(prev => ({
        ...prev,
        [header.column.id]: newWidth,
      }));
    };

    const onEnd = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onEnd);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onEnd);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onEnd);
    document.addEventListener('touchmove', onMove);
    document.addEventListener('touchend', onEnd);
  }, [minWidth, maxWidth]);

  return { onResizeStart };
}
