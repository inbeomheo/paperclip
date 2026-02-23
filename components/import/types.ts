/**
 * Import 모달 관련 타입 정의
 */

import { Material, TransactionType, MaterialCategory, Supplier } from '../../types';

export interface ImportModalProps {
    isOpen: boolean;
    onClose: () => void;
    materials: Material[];
    suppliers: Supplier[];
    onImport: (data: ImportRow[], mode: ImportMode, isUpdateMode: boolean) => void;
}

export interface ImportRow {
    id: string;
    date: string;
    type: TransactionType;
    materialId: string;
    quantity: number;
    note: string;
    targetLocation?: string;
    originalName: string;
    originalSpec: string;
    status: 'valid' | 'error';
    message?: string;
    // Fields for auto-match tracking
    matchType?: 'exact' | 'loose' | 'manual' | 'none';
    // Fields for new material creation
    isNewMaterial?: boolean;
    newCategory?: MaterialCategory;
    newUnit?: string;
    minStock?: number;
    maxStock?: number;
    defaultSupplierId?: string;
    // Fields for Supplier Import
    supplierName?: string;
    supplierRegNum?: string;
    supplierContact?: string;
    supplierPhone?: string;
    supplierEmail?: string;
    supplierAddress?: string;
}

export type ImportMode = 'transaction' | 'material' | 'supplier';

export interface ColumnMapIndex {
    date: number;
    type: number;
    name: number;
    spec: number;
    qty: number;
    note: number;
    loc: number;
    cat: number;
    unit: number;
    min: number;
    max: number;
    matSup: number;
    supName: number;
    supReg: number;
    supContact: number;
    supPhone: number;
    supEmail: number;
    supAddr: number;
}
