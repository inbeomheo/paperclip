/**
 * InventoryList 관련 공유 타입 정의
 */

import { Material, Supplier, Transaction, TransactionType, MaterialCategory } from '../../types';

// Props
export interface InventoryListProps {
    materials: Material[];
    suppliers: Supplier[];
    transactions?: Transaction[];
    onUpdateMaterial?: (id: string, updates: Partial<Material>) => void;
    onBatchUpdateMaterials?: (ids: string[], updates: Partial<Material>) => void;
    onOpenAddMaterial?: () => void;
    onDeleteMaterial?: (id: string) => void;
    onDeleteMaterials?: (ids: string[]) => void;
    onQuickAction?: (type: TransactionType, materials: Material[]) => void;
    onViewHistory?: (material: Material) => void;
    onRecalculateStock?: () => Promise<number>;
}

// Sorting
export type SortKey = 'name' | 'category' | 'stock' | 'supplier' | 'location';
export type SortDirection = 'asc' | 'desc';
export type SortConfigItem = { key: SortKey; direction: SortDirection };

// Filters
export type StockStatusFilter = 'ALL' | 'CRITICAL' | 'ORDER_NEEDED' | 'WAITING';

// Column visibility
export type ColumnId = 'checkbox' | 'item' | 'category' | 'stock' | 'location' | 'supplier' | 'actions';

export interface ColumnConfig {
    id: ColumnId;
    label: string;
    required: boolean;
    defaultVisible: boolean;
}

// Material Statistics
export interface MaterialStats {
    totalOrdered: number;
    totalIn: number;
    totalOut: number;
    totalReturn: number;
    pendingOrder: number;
}

// View Mode
export type ViewMode = 'table' | 'grid';

// Delete Modal
export interface DeleteModalState {
    isOpen: boolean;
    type: 'single' | 'bulk';
    id?: string;
}

// Menu Position
export interface MenuPosition {
    top: number;
    right: number;
}
