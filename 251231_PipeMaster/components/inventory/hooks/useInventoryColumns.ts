/**
 * useInventoryColumns - 컬럼 가시성 및 리사이징 로직
 */

import { useState, useEffect, useCallback } from 'react';
import { STORAGE_KEYS } from '../../../hooks/inventory/constants';

export type ColumnId = 'checkbox' | 'item' | 'category' | 'stock' | 'location' | 'supplier' | 'actions';

export interface ColumnConfig {
    id: ColumnId;
    label: string;
    required: boolean;
    defaultVisible: boolean;
}

export const COLUMNS: ColumnConfig[] = [
    { id: 'checkbox', label: '선택', required: true, defaultVisible: true },
    { id: 'item', label: '품목 정보', required: true, defaultVisible: true },
    { id: 'category', label: '카테고리', required: false, defaultVisible: true },
    { id: 'stock', label: '진행 현황', required: true, defaultVisible: true },
    { id: 'location', label: '보관 위치', required: false, defaultVisible: true },
    { id: 'supplier', label: '거래처', required: false, defaultVisible: true },
    { id: 'actions', label: '관리', required: true, defaultVisible: true },
];

const COLUMN_STORAGE_KEY = STORAGE_KEYS.VISIBLE_COLUMNS;
const COLUMN_WIDTH_STORAGE_KEY = STORAGE_KEYS.COLUMN_LIST_WIDTHS;

export const DEFAULT_COLUMN_WIDTHS: Record<string, number> = {
    item: 280,
    category: 120,
    stock: 320,
    location: 140,
    supplier: 140,
};

interface UseInventoryColumnsReturn {
    // Visibility
    visibleColumns: Set<ColumnId>;
    toggleColumnVisibility: (columnId: ColumnId) => void;
    isColumnVisible: (columnId: ColumnId) => boolean;

    // Widths
    columnWidths: Record<string, number>;
    setColumnWidths: React.Dispatch<React.SetStateAction<Record<string, number>>>;

    // Resizing
    resizingColumn: string | null;
    handleResizeStart: (e: React.MouseEvent, columnId: string) => void;

    // Constants
    COLUMNS: ColumnConfig[];
    DEFAULT_COLUMN_WIDTHS: Record<string, number>;
}

export function useInventoryColumns(): UseInventoryColumnsReturn {
    // Column visibility state with localStorage persistence
    const [visibleColumns, setVisibleColumns] = useState<Set<ColumnId>>(() => {
        try {
            const saved = localStorage.getItem(COLUMN_STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved) as ColumnId[];
                return new Set(parsed);
            }
        } catch (e) {
            console.error('Failed to load column settings:', e);
        }
        return new Set(COLUMNS.filter(c => c.defaultVisible).map(c => c.id));
    });

    // Column width state with localStorage persistence
    const [columnWidths, setColumnWidths] = useState<Record<string, number>>(() => {
        try {
            const saved = localStorage.getItem(COLUMN_WIDTH_STORAGE_KEY);
            if (saved) {
                return { ...DEFAULT_COLUMN_WIDTHS, ...JSON.parse(saved) };
            }
        } catch (e) {
            console.error('Failed to load column widths:', e);
        }
        return { ...DEFAULT_COLUMN_WIDTHS };
    });

    // Column resizing state
    const [resizingColumn, setResizingColumn] = useState<string | null>(null);
    const [resizeStartX, setResizeStartX] = useState<number>(0);
    const [resizeStartWidth, setResizeStartWidth] = useState<number>(0);

    // Save column visibility to localStorage
    useEffect(() => {
        try {
            localStorage.setItem(COLUMN_STORAGE_KEY, JSON.stringify([...visibleColumns]));
        } catch (e) {
            console.error('Failed to save column settings:', e);
        }
    }, [visibleColumns]);

    // Save column widths to localStorage
    useEffect(() => {
        try {
            localStorage.setItem(COLUMN_WIDTH_STORAGE_KEY, JSON.stringify(columnWidths));
        } catch (e) {
            console.error('Failed to save column widths:', e);
        }
    }, [columnWidths]);

    // Column visibility toggle
    const toggleColumnVisibility = useCallback((columnId: ColumnId) => {
        const column = COLUMNS.find(c => c.id === columnId);
        if (column?.required) return;

        setVisibleColumns(prev => {
            const newSet = new Set(prev);
            if (newSet.has(columnId)) {
                newSet.delete(columnId);
            } else {
                newSet.add(columnId);
            }
            return newSet;
        });
    }, []);

    // Column visibility check
    const isColumnVisible = useCallback((columnId: ColumnId) => visibleColumns.has(columnId), [visibleColumns]);

    // Column resize start handler
    const handleResizeStart = useCallback((e: React.MouseEvent, columnId: string) => {
        e.preventDefault();
        e.stopPropagation();
        setResizingColumn(columnId);
        setResizeStartX(e.clientX);
        setResizeStartWidth(columnWidths[columnId] || DEFAULT_COLUMN_WIDTHS[columnId] || 100);
    }, [columnWidths]);

    // Column resize mouse move/up handlers
    useEffect(() => {
        if (!resizingColumn) return;

        const handleMouseMove = (e: MouseEvent) => {
            const diff = e.clientX - resizeStartX;
            const newWidth = Math.max(60, Math.min(600, resizeStartWidth + diff));
            setColumnWidths(prev => ({ ...prev, [resizingColumn]: newWidth }));
        };

        const handleMouseUp = () => {
            setResizingColumn(null);
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        };
    }, [resizingColumn, resizeStartX, resizeStartWidth]);

    return {
        visibleColumns,
        toggleColumnVisibility,
        isColumnVisible,
        columnWidths,
        setColumnWidths,
        resizingColumn,
        handleResizeStart,
        COLUMNS,
        DEFAULT_COLUMN_WIDTHS,
    };
}
