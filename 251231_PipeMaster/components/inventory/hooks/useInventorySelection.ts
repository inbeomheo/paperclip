/**
 * useInventorySelection - 자재 선택 로직
 */

import { useState, useCallback, useMemo } from 'react';
import { Material, TransactionType } from '../../../types';
import { MaterialStats } from '../types';

interface UseInventorySelectionProps {
    materials: Material[];
    filteredMaterials: Material[];
    materialStats: Record<string, MaterialStats>;
    onQuickAction?: (type: TransactionType, materials: Material[]) => void;
    onBatchUpdateMaterials?: (ids: string[], updates: Partial<Material>) => void;
    onDeleteMaterials?: (ids: string[]) => void;
}

interface UseInventorySelectionReturn {
    selectedIds: Set<string>;
    setSelectedIds: React.Dispatch<React.SetStateAction<Set<string>>>;
    toggleSelection: (id: string) => void;
    toggleSelectAll: () => void;
    handleBatchAction: (type: TransactionType) => void;
    confirmBulkEdit: (updates: Partial<Material>) => void;
    selectedItemsStats: { totalStock: number; totalPending: number };
    isFloatingBarVisible: boolean;
}

export function useInventorySelection({
    materials,
    filteredMaterials,
    materialStats,
    onQuickAction,
    onBatchUpdateMaterials,
    onDeleteMaterials,
}: UseInventorySelectionProps): UseInventorySelectionReturn {
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

    const toggleSelection = useCallback((id: string) => {
        setSelectedIds(prev => {
            const newSelection = new Set(prev);
            if (newSelection.has(id)) {
                newSelection.delete(id);
            } else {
                newSelection.add(id);
            }
            return newSelection;
        });
    }, []);

    const toggleSelectAll = useCallback(() => {
        if (selectedIds.size === filteredMaterials.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(filteredMaterials.map(m => m.id)));
        }
    }, [selectedIds.size, filteredMaterials]);

    const handleBatchAction = useCallback((type: TransactionType) => {
        const selectedMaterials = materials.filter(m => selectedIds.has(m.id));
        if (onQuickAction && selectedMaterials.length > 0) {
            onQuickAction(type, selectedMaterials);
            setSelectedIds(new Set());
        }
    }, [materials, selectedIds, onQuickAction]);

    const confirmBulkEdit = useCallback((updates: Partial<Material>) => {
        if (onBatchUpdateMaterials && selectedIds.size > 0) {
            onBatchUpdateMaterials(Array.from(selectedIds), updates);
            setSelectedIds(new Set());
        }
    }, [selectedIds, onBatchUpdateMaterials]);

    const selectedItemsStats = useMemo(() => {
        if (selectedIds.size === 0) return { totalStock: 0, totalPending: 0 };

        let totalStock = 0;
        let totalPending = 0;

        materials.forEach(m => {
            if (selectedIds.has(m.id)) {
                totalStock += m.quantity;
                const stats = materialStats[m.id];
                totalPending += (stats?.pendingOrder || 0);
            }
        });

        return { totalStock, totalPending };
    }, [materials, selectedIds, materialStats]);

    const isFloatingBarVisible = selectedIds.size > 0;

    return {
        selectedIds,
        setSelectedIds,
        toggleSelection,
        toggleSelectAll,
        handleBatchAction,
        confirmBulkEdit,
        selectedItemsStats,
        isFloatingBarVisible,
    };
}
