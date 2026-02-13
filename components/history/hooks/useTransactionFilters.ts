import { useState, useMemo, useEffect } from 'react';
import { Transaction, TransactionType, Material, Supplier } from '../../../types';
import { SortKey, SortConfig } from '../types';

interface UseTransactionFiltersParams {
    transactions: Transaction[];
    materialMap: Map<string, Material>;
    supplierMap: Map<string, Supplier>;
}

interface UseTransactionFiltersReturn {
    // Filter states
    filterType: TransactionType | 'ALL';
    setFilterType: React.Dispatch<React.SetStateAction<TransactionType | 'ALL'>>;
    searchTerm: string;
    setSearchTerm: React.Dispatch<React.SetStateAction<string>>;
    dateRange: { start: string; end: string };
    setDateRange: React.Dispatch<React.SetStateAction<{ start: string; end: string }>>;
    supplierFilter: string;
    setSupplierFilter: React.Dispatch<React.SetStateAction<string>>;
    selectedDate: string | null;
    setSelectedDate: React.Dispatch<React.SetStateAction<string | null>>;
    sortConfig: SortConfig;
    setSortConfig: React.Dispatch<React.SetStateAction<SortConfig>>;

    // Computed
    filteredTransactions: Transaction[];

    // Pagination
    currentPage: number;
    setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
    itemsPerPage: number;
    setItemsPerPage: React.Dispatch<React.SetStateAction<number>>;
    totalPages: number;
    paginatedTransactions: Transaction[];

    // Selection
    selectedTxIds: Set<string>;
    setSelectedTxIds: React.Dispatch<React.SetStateAction<Set<string>>>;
    toggleSelection: (id: string) => void;
    toggleSelectAll: () => void;

    // Expand
    expandedItems: Set<string>;
    toggleExpand: (id: string) => void;

    // Sort
    handleSort: (key: SortKey) => void;

    // Reset
    resetFilters: () => void;
}

export const useTransactionFilters = ({
    transactions,
    materialMap,
    supplierMap,
}: UseTransactionFiltersParams): UseTransactionFiltersReturn => {
    // --- Filter & Sort States ---
    const [filterType, setFilterType] = useState<TransactionType | 'ALL'>('ALL');
    const [searchTerm, setSearchTerm] = useState('');
    const [dateRange, setDateRange] = useState<{ start: string; end: string }>({ start: '', end: '' });
    const [supplierFilter, setSupplierFilter] = useState<string>('ALL');
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'date', direction: 'desc' });

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(20);

    // Selection
    const [selectedTxIds, setSelectedTxIds] = useState<Set<string>>(new Set());

    // Expand
    const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

    // Reset page and selection when filters change
    useEffect(() => {
        setCurrentPage(1);
        setSelectedTxIds(new Set());
    }, [filterType, searchTerm, itemsPerPage, selectedDate, dateRange, supplierFilter, sortConfig]);

    const getMaterialName = (id: string) => {
        const m = materialMap.get(id);
        return m ? m.name : 'Unknown';
    };

    const getSupplierName = (id?: string) => {
        if (!id) return null;
        return supplierMap.get(id)?.name;
    };

    // --- Filter Logic ---
    const filteredTransactions = useMemo(() => {
        return transactions.filter(tx => {
            // Date Range
            if (dateRange.start && tx.date < dateRange.start) return false;
            if (dateRange.end) {
                const endDate = new Date(dateRange.end);
                endDate.setHours(23, 59, 59, 999);
                if (new Date(tx.date) > endDate) return false;
            }

            // Calendar Selection (Local Time Check)
            if (selectedDate) {
                const txDate = new Date(tx.date);
                const y = txDate.getFullYear();
                const m = String(txDate.getMonth() + 1).padStart(2, '0');
                const d = String(txDate.getDate()).padStart(2, '0');
                const txDateStr = `${y}-${m}-${d}`;

                if (txDateStr !== selectedDate) return false;
            }

            // Type Filter
            if (filterType !== 'ALL' && tx.type !== filterType) return false;

            // Supplier/Target Filter
            if (supplierFilter !== 'ALL') {
                const target = tx.projectName || tx.targetLocation || tx.supplierId;
                if (target !== supplierFilter && tx.supplierId !== supplierFilter) return false;
            }

            // Search Term
            if (searchTerm) {
                const term = searchTerm.toLowerCase();
                const matMatch = tx.items.some(i => getMaterialName(i.materialId).toLowerCase().includes(term));
                const noteMatch = tx.note?.toLowerCase().includes(term);
                const targetMatch = (tx.projectName || tx.targetLocation || getSupplierName(tx.supplierId) || '').toLowerCase().includes(term);
                return matMatch || noteMatch || targetMatch;
            }
            return true;
        }).sort((a, b) => {
            const dir = sortConfig.direction === 'asc' ? 1 : -1;

            if (sortConfig.key === 'date') {
                const dateDiff = (new Date(a.date).getTime() - new Date(b.date).getTime()) * dir;
                if (dateDiff !== 0) return dateDiff;
                // Secondary Sort: Item Name (Always A-Z for consistency relative to the group)
                const nameA = getMaterialName(a.items[0]?.materialId || '');
                const nameB = getMaterialName(b.items[0]?.materialId || '');
                return nameA.localeCompare(nameB);
            }
            if (sortConfig.key === 'type') return a.type.localeCompare(b.type) * dir;
            if (sortConfig.key === 'itemCount') return (a.items.reduce((acc, i) => acc + i.quantity, 0) - b.items.reduce((acc, i) => acc + i.quantity, 0)) * dir;
            if (sortConfig.key === 'target') {
                const targetA = a.projectName || a.targetLocation || getSupplierName(a.supplierId) || '';
                const targetB = b.projectName || b.targetLocation || getSupplierName(b.supplierId) || '';
                return targetA.localeCompare(targetB) * dir;
            }
            if (sortConfig.key === 'itemName') {
                const nameA = getMaterialName(a.items[0]?.materialId || '');
                const nameB = getMaterialName(b.items[0]?.materialId || '');
                return nameA.localeCompare(nameB) * dir;
            }
            return 0;
        });
    }, [transactions, searchTerm, filterType, selectedDate, dateRange, supplierFilter, sortConfig, materialMap, supplierMap]);

    const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / itemsPerPage));
    const paginatedTransactions = filteredTransactions.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const toggleSelection = (id: string) => {
        setSelectedTxIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id); else next.add(id);
            return next;
        });
    };

    const toggleSelectAll = () => {
        if (selectedTxIds.size === filteredTransactions.length) setSelectedTxIds(new Set());
        else setSelectedTxIds(new Set(filteredTransactions.map(t => t.id)));
    };

    const toggleExpand = (id: string) => {
        setExpandedItems(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id); else next.add(id);
            return next;
        });
    };

    const handleSort = (key: SortKey) => {
        setSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
        }));
    };

    const resetFilters = () => {
        setDateRange({ start: '', end: '' });
        setFilterType('ALL');
        setSupplierFilter('ALL');
        setSelectedDate(null);
    };

    return {
        filterType, setFilterType,
        searchTerm, setSearchTerm,
        dateRange, setDateRange,
        supplierFilter, setSupplierFilter,
        selectedDate, setSelectedDate,
        sortConfig, setSortConfig,
        filteredTransactions,
        currentPage, setCurrentPage,
        itemsPerPage, setItemsPerPage,
        totalPages,
        paginatedTransactions,
        selectedTxIds, setSelectedTxIds,
        toggleSelection,
        toggleSelectAll,
        expandedItems,
        toggleExpand,
        handleSort,
        resetFilters,
    };
};
