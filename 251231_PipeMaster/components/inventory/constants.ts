/**
 * InventoryList 관련 상수 정의
 */

import { ColumnConfig, ColumnId } from './types';
import { MaterialCategory } from '../../types';
import { STORAGE_KEYS } from '../../hooks/inventory/constants';

// 공통 헬퍼에서 import 및 재export
import { naturalSort as naturalSortHelper } from '../../utils';
export const naturalSort = naturalSortHelper;

// Column configuration
export const COLUMNS: ColumnConfig[] = [
    { id: 'checkbox', label: '선택', required: true, defaultVisible: true },
    { id: 'item', label: '품목 정보', required: true, defaultVisible: true },
    { id: 'category', label: '카테고리', required: false, defaultVisible: true },
    { id: 'stock', label: '진행 현황', required: true, defaultVisible: true },
    { id: 'location', label: '보관 위치', required: false, defaultVisible: true },
    { id: 'supplier', label: '거래처', required: false, defaultVisible: true },
    { id: 'actions', label: '관리', required: true, defaultVisible: true },
];

// Storage keys (중앙 상수 재export)
export const COLUMN_STORAGE_KEY = STORAGE_KEYS.VISIBLE_COLUMNS;
export const COLUMN_WIDTH_STORAGE_KEY = STORAGE_KEYS.COLUMN_LIST_WIDTHS;
export const SPLIT_VIEW_STORAGE_KEY = STORAGE_KEYS.SPLIT_VIEW;

// Default column widths
export const DEFAULT_COLUMN_WIDTHS: Record<string, number> = {
    item: 280,
    category: 120,
    stock: 320,
    location: 140,
    supplier: 140,
};

// Display limit for suggestions
export const DISPLAY_LIMIT = 100;

// Category styles
const categoryStyleBase = "ring-1 ring-inset px-2.5 py-1 rounded-full text-xs font-semibold tracking-tight transition-colors";

export const getCategoryStyle = (category: MaterialCategory): string => {
    switch (category) {
        case MaterialCategory.PIPE:
            return `${categoryStyleBase} bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-400/10 dark:text-blue-400 dark:ring-blue-400/30`;
        case MaterialCategory.FITTING:
            return `${categoryStyleBase} bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-400/10 dark:text-orange-400 dark:ring-orange-400/30`;
        case MaterialCategory.VALVE:
            return `${categoryStyleBase} bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-400/10 dark:text-emerald-400 dark:ring-emerald-400/30`;
        case MaterialCategory.FLANGE:
            return `${categoryStyleBase} bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-400/10 dark:text-rose-400 dark:ring-rose-400/30`;
        case MaterialCategory.GASKET:
            return `${categoryStyleBase} bg-purple-50 text-purple-700 ring-purple-600/20 dark:bg-purple-400/10 dark:text-purple-400 dark:ring-purple-400/30`;
        case MaterialCategory.STRUCTURAL:
            return `${categoryStyleBase} bg-zinc-50 text-zinc-700 ring-zinc-500/20 dark:bg-zinc-400/10 dark:text-zinc-400 dark:ring-zinc-400/30`;
        case MaterialCategory.HILTI:
            return `${categoryStyleBase} bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-400/10 dark:text-red-400 dark:ring-red-400/30`;
        case MaterialCategory.BOLT:
            return `${categoryStyleBase} bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-700/50 dark:text-slate-300 dark:ring-slate-500/30`;
        case MaterialCategory.DUAL_WORK:
            return `${categoryStyleBase} bg-teal-50 text-teal-700 ring-teal-600/20 dark:bg-teal-400/10 dark:text-teal-400 dark:ring-teal-400/30`;
        case MaterialCategory.SUPPLIED:
            return `${categoryStyleBase} bg-pink-50 text-pink-700 ring-pink-600/20 dark:bg-pink-400/10 dark:text-pink-400 dark:ring-pink-400/30`;
        default:
            return `${categoryStyleBase} bg-gray-50 text-gray-600 ring-gray-500/20 dark:bg-gray-700/30 dark:text-gray-400 dark:ring-gray-500/30`;
    }
};
