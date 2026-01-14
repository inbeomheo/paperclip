/**
 * useInventoryFilters - 필터링, 정렬, 페이지네이션 로직
 */

import { useState, useMemo, useCallback, useEffect } from 'react';
import { Material, Transaction, TransactionType, Supplier } from '../../../types';
import { SortKey, SortDirection, SortConfigItem, StockStatusFilter, MaterialStats } from '../types';
import { naturalSort } from '../constants';

interface UseInventoryFiltersProps {
    materials: Material[];
    transactions: Transaction[];
    suppliers: Supplier[];
}

interface UseInventoryFiltersReturn {
    // Search
    searchTerm: string;
    setSearchTerm: (term: string) => void;
    searchSuggestions: string[];

    // Sort
    sortConfig: SortConfigItem[];
    handleSort: (key: SortKey, e?: React.MouseEvent) => void;
    getSortDirection: (key: SortKey) => SortDirection | null;
    getSortIndex: (key: SortKey) => number | null;

    // Filters
    categoryFilters: string[];
    setCategoryFilters: React.Dispatch<React.SetStateAction<string[]>>;
    toggleCategoryFilter: (cat: string) => void;
    supplierFilter: string;
    setSupplierFilter: (filter: string) => void;
    stockStatusFilter: StockStatusFilter;
    setStockStatusFilter: (filter: StockStatusFilter) => void;

    // Pagination
    currentPage: number;
    setCurrentPage: (page: number) => void;
    itemsPerPage: number;
    setItemsPerPage: (count: number) => void;
    totalPages: number;
    handlePageChange: (newPage: number) => void;

    // Results
    filteredMaterials: Material[];
    paginatedMaterials: Material[];
    materialStats: Record<string, MaterialStats>;
    totalFilteredQuantity: number;
    totalPendingOrder: number;
}

export function useInventoryFilters({
    materials,
    transactions,
    suppliers,
}: UseInventoryFiltersProps): UseInventoryFiltersReturn {
    // Search state
    const [searchTerm, setSearchTerm] = useState('');

    // Sort state
    const [sortConfig, setSortConfig] = useState<SortConfigItem[]>([{ key: 'category', direction: 'asc' }]);

    // Filter states
    const [categoryFilters, setCategoryFilters] = useState<string[]>(['ALL']);
    const [supplierFilter, setSupplierFilter] = useState<string>('ALL');
    const [stockStatusFilter, setStockStatusFilter] = useState<StockStatusFilter>('ALL');

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    // Reset page on filter change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, categoryFilters, supplierFilter, stockStatusFilter, sortConfig, itemsPerPage]);

    // Material statistics calculation
    const materialStats = useMemo(() => {
        const stats: Record<string, MaterialStats> = {};

        materials.forEach(m => {
            stats[m.id] = { totalOrdered: 0, totalIn: 0, totalOut: 0, totalReturn: 0, pendingOrder: 0 };
        });

        transactions.forEach(t => {
            t.items.forEach(item => {
                if (!stats[item.materialId]) {
                    stats[item.materialId] = { totalOrdered: 0, totalIn: 0, totalOut: 0, totalReturn: 0, pendingOrder: 0 };
                }

                if (t.type === TransactionType.INBOUND) {
                    stats[item.materialId].totalIn += item.quantity;
                } else if (t.type === TransactionType.OUTBOUND) {
                    stats[item.materialId].totalOut += item.quantity;
                } else if (t.type === TransactionType.RETURN) {
                    stats[item.materialId].totalReturn += item.quantity;
                } else if (t.type === TransactionType.ORDER) {
                    if (t.status !== 'CANCELLED') {
                        stats[item.materialId].totalOrdered += item.quantity;
                        if (t.status !== 'COMPLETED') {
                            const received = item.receivedQuantity || 0;
                            const pending = Math.max(0, item.quantity - received);
                            stats[item.materialId].pendingOrder += pending;
                        }
                    }
                }
            });
        });

        return stats;
    }, [transactions, materials]);

    // Search suggestions
    const searchSuggestions = useMemo(() => {
        if (!searchTerm.trim()) return [];
        const lowerTerm = searchTerm.toLowerCase();
        return materials
            .filter(m => m.name.toLowerCase().includes(lowerTerm) || m.spec.toLowerCase().includes(lowerTerm))
            .map(m => `${m.name} (${m.spec})`)
            .filter((value, index, self) => self.indexOf(value) === index)
            .sort();
    }, [materials, searchTerm]);

    // Filtered materials
    const filteredMaterials = useMemo(() => {
        const term = searchTerm.toLowerCase();
        return materials
            .filter(m => {
                const combinedString = `${m.name} (${m.spec}) ${m.name} ${m.spec} ${m.note || ''}`.toLowerCase();
                const matchesSearch = combinedString.includes(term);
                const matchesCategory = categoryFilters.includes('ALL') || categoryFilters.includes(m.category);
                const matchesSupplier = supplierFilter === 'ALL' || m.defaultSupplierId === supplierFilter;

                let matchesStockStatus = true;
                if (stockStatusFilter !== 'ALL') {
                    const stats = materialStats[m.id] || { totalOrdered: 0, pendingOrder: 0 };
                    const max = m.maxStockLevel || 0;
                    const min = m.minStockLevel || 0;

                    if (stockStatusFilter === 'CRITICAL') {
                        matchesStockStatus = m.quantity > 0 && m.quantity <= min;
                    } else if (stockStatusFilter === 'ORDER_NEEDED') {
                        matchesStockStatus = (stats.totalOrdered < max) && (m.quantity < max);
                    } else if (stockStatusFilter === 'WAITING') {
                        matchesStockStatus = stats.pendingOrder > 0;
                    }
                }

                return matchesSearch && matchesCategory && matchesSupplier && matchesStockStatus;
            })
            .sort((a, b) => {
                for (const config of sortConfig) {
                    const dir = config.direction === 'asc' ? 1 : -1;
                    let diff = 0;

                    switch (config.key) {
                        case 'category':
                            diff = a.category.localeCompare(b.category) * dir;
                            if (diff !== 0) return diff;
                            break;
                        case 'name':
                            diff = a.name.localeCompare(b.name) * dir;
                            if (diff !== 0) return diff;
                            diff = naturalSort(a.spec, b.spec) * dir;
                            if (diff !== 0) return diff;
                            break;
                        case 'stock':
                            const ratioA = a.maxStockLevel > 0 ? a.quantity / a.maxStockLevel : a.quantity;
                            const ratioB = b.maxStockLevel > 0 ? b.quantity / b.maxStockLevel : b.quantity;
                            if (a.maxStockLevel === 0 && b.maxStockLevel === 0) {
                                diff = (a.quantity - b.quantity) * dir;
                            } else {
                                diff = (ratioA - ratioB) * dir;
                            }
                            if (diff !== 0) return diff;
                            break;
                        case 'location':
                            diff = (a.location || '').localeCompare(b.location || '') * dir;
                            if (diff !== 0) return diff;
                            break;
                        case 'supplier':
                            const supA = suppliers.find(s => s.id === a.defaultSupplierId)?.name || '';
                            const supB = suppliers.find(s => s.id === b.defaultSupplierId)?.name || '';
                            diff = supA.localeCompare(supB) * dir;
                            if (diff !== 0) return diff;
                            break;
                    }
                }
                const nameDiff = a.name.localeCompare(b.name);
                if (nameDiff !== 0) return nameDiff;
                return naturalSort(a.spec, b.spec);
            });
    }, [materials, searchTerm, categoryFilters, supplierFilter, stockStatusFilter, sortConfig, materialStats, suppliers]);

    // Total quantities
    const totalFilteredQuantity = useMemo(() => {
        return filteredMaterials.reduce((acc, curr) => acc + curr.quantity, 0);
    }, [filteredMaterials]);

    const totalPendingOrder = useMemo(() => {
        return filteredMaterials.reduce((acc, curr) => {
            const stats = materialStats[curr.id];
            return acc + (stats?.pendingOrder || 0);
        }, 0);
    }, [filteredMaterials, materialStats]);

    // Pagination
    const totalPages = Math.max(1, Math.ceil(filteredMaterials.length / itemsPerPage));

    const paginatedMaterials = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        return filteredMaterials.slice(start, start + itemsPerPage);
    }, [filteredMaterials, currentPage, itemsPerPage]);

    // Handlers
    const handlePageChange = useCallback((newPage: number) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setCurrentPage(newPage);
        }
    }, [totalPages]);

    const handleSort = useCallback((key: SortKey, e?: React.MouseEvent) => {
        const isShiftKey = e?.shiftKey;

        setSortConfig(prev => {
            const existingIndex = prev.findIndex(s => s.key === key);

            if (isShiftKey) {
                if (existingIndex >= 0) {
                    const newConfig = [...prev];
                    newConfig[existingIndex] = {
                        ...newConfig[existingIndex],
                        direction: newConfig[existingIndex].direction === 'asc' ? 'desc' : 'asc'
                    };
                    return newConfig;
                } else {
                    if (prev.length >= 3) {
                        return [...prev.slice(1), { key, direction: 'asc' }];
                    }
                    return [...prev, { key, direction: 'asc' }];
                }
            } else {
                if (existingIndex >= 0 && prev.length === 1) {
                    return [{ key, direction: prev[0].direction === 'asc' ? 'desc' : 'asc' }];
                }
                return [{ key, direction: 'asc' }];
            }
        });
    }, []);

    const getSortDirection = useCallback((key: SortKey): SortDirection | null => {
        const item = sortConfig.find(s => s.key === key);
        return item?.direction || null;
    }, [sortConfig]);

    const getSortIndex = useCallback((key: SortKey): number | null => {
        if (sortConfig.length <= 1) return null;
        const index = sortConfig.findIndex(s => s.key === key);
        return index >= 0 ? index + 1 : null;
    }, [sortConfig]);

    const toggleCategoryFilter = useCallback((cat: string) => {
        setCategoryFilters(prev => {
            if (cat === 'ALL') return ['ALL'];
            const newFilters = prev.filter(c => c !== 'ALL');
            if (newFilters.includes(cat)) {
                const remaining = newFilters.filter(c => c !== cat);
                return remaining.length === 0 ? ['ALL'] : remaining;
            } else {
                return [...newFilters, cat];
            }
        });
    }, []);

    return {
        searchTerm,
        setSearchTerm,
        searchSuggestions,
        sortConfig,
        handleSort,
        getSortDirection,
        getSortIndex,
        categoryFilters,
        setCategoryFilters,
        toggleCategoryFilter,
        supplierFilter,
        setSupplierFilter,
        stockStatusFilter,
        setStockStatusFilter,
        currentPage,
        setCurrentPage,
        itemsPerPage,
        setItemsPerPage,
        totalPages,
        handlePageChange,
        filteredMaterials,
        paginatedMaterials,
        materialStats,
        totalFilteredQuantity,
        totalPendingOrder,
    };
}
