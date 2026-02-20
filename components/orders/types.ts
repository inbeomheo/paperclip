/**
 * OrderManagement 관련 타입 정의
 */

import { Transaction, Material, Supplier, TransactionItem } from '../../types';

export interface OrderManagementProps {
    transactions: Transaction[];
    materials: Material[];
    suppliers: Supplier[];
    onReceive: (order: Transaction, receivedItems: TransactionItem[], note: string, imageUrl?: string | null, documentUrl?: string | null) => Promise<void> | void;
    onCancel: (orderId: string) => Promise<void> | void;
    onDelete?: (orderId: string) => void;
    onRestore?: (orderId: string) => Promise<void> | void;
    onUpdateTransaction?: (id: string, updates: Partial<Transaction>) => void;
    onFileUpload?: (file: File) => Promise<string>;
    onRevertInbound?: (inboundTxId: string) => Promise<void> | void;
    onOpenReceiveModal: (order: Transaction, initialData?: Record<string, unknown>) => void;
}

export type OrderTab = 'active' | 'completed' | 'cancelled' | 'all';
export type SortOrder = 'desc' | 'asc';
export type ViewMode = 'grid' | 'table';
export type ItemViewFilter = 'all' | 'pending';

export interface OrderStats {
    total: number;
    completed: number;
    pending: number;
    partial: number;
    cancelled: number;
    active: number;
    delayed: number;
    completionRate: number;
    pieData: PieDataItem[];
}

export interface PieDataItem extends Record<string, unknown> {
    name: string;
    value: number;
    color: string;
    [key: string]: string | number;
}

export interface AttachmentState {
    txId: string;
    type: 'image' | 'document';
    url: string;
}
