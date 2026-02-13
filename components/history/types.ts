import { Transaction, Material, Supplier, TransactionType } from '../../types';

export interface TransactionHistoryProps {
    transactions: Transaction[];
    materials: Material[];
    suppliers: Supplier[];
    onUpdateTransaction?: (id: string, updates: Partial<Transaction>) => void;
    onDeleteTransaction?: (id: string) => void;
    onDeleteTransactions?: (ids: string[]) => void;
    onFileUpload?: (file: File) => Promise<string>;
    onAddTransaction?: (date: string) => void;
    onEditTransaction?: (tx: Transaction) => void;
}

export type SortKey = 'date' | 'type' | 'itemCount' | 'target' | 'itemName';
export type SortDirection = 'asc' | 'desc';

export interface SortConfig {
    key: SortKey;
    direction: SortDirection;
}

export interface AttachmentState {
    txId: string;
    type: 'image' | 'document';
    images: string[];
    currentIdx: number;
}

export interface DeleteModalState {
    isOpen: boolean;
    type: 'single' | 'bulk';
    id?: string;
    customMessage?: string;
}
