/**
 * useInventoryKeyboard - 키보드 네비게이션 로직
 */

import { useState, useCallback, useEffect, useRef, RefObject } from 'react';
import { Material } from '../../../types';

interface UseInventoryKeyboardProps {
    paginatedMaterials: Material[];
    selectedIds: Set<string>;
    toggleSelection: (id: string) => void;
    setSelectedIds: React.Dispatch<React.SetStateAction<Set<string>>>;
    onViewHistory?: (material: Material) => void;
    setDetailMaterialId?: (id: string | null) => void;
    isSplitViewEnabled?: boolean;
    tableContainerRef: RefObject<HTMLDivElement>;
}

interface UseInventoryKeyboardReturn {
    focusedIndex: number;
    setFocusedIndex: React.Dispatch<React.SetStateAction<number>>;
    isTableFocused: boolean;
    setIsTableFocused: React.Dispatch<React.SetStateAction<boolean>>;
    handleTableKeyDown: (e: React.KeyboardEvent) => void;
    rowRefs: React.MutableRefObject<Map<number, HTMLTableRowElement>>;
}

export function useInventoryKeyboard({
    paginatedMaterials,
    selectedIds,
    toggleSelection,
    setSelectedIds,
    onViewHistory,
    setDetailMaterialId,
    isSplitViewEnabled,
    tableContainerRef,
}: UseInventoryKeyboardProps): UseInventoryKeyboardReturn {
    const [focusedIndex, setFocusedIndex] = useState<number>(-1);
    const [isTableFocused, setIsTableFocused] = useState(false);
    const rowRefs = useRef<Map<number, HTMLTableRowElement>>(new Map());

    // Scroll focused row into view
    const scrollRowIntoView = useCallback((index: number) => {
        const row = rowRefs.current.get(index);
        if (row && tableContainerRef.current) {
            const container = tableContainerRef.current;
            const rowRect = row.getBoundingClientRect();
            const containerRect = container.getBoundingClientRect();

            // Check if row is outside visible area
            if (rowRect.top < containerRect.top + 60) {
                // Row is above visible area (account for sticky header)
                row.scrollIntoView({ block: 'start', behavior: 'smooth' });
            } else if (rowRect.bottom > containerRect.bottom) {
                // Row is below visible area
                row.scrollIntoView({ block: 'end', behavior: 'smooth' });
            }
        }
    }, [tableContainerRef]);

    // Keyboard navigation handler
    const handleTableKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (!isTableFocused || paginatedMaterials.length === 0) return;

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setFocusedIndex(prev => {
                    const next = Math.min(prev + 1, paginatedMaterials.length - 1);
                    scrollRowIntoView(next);
                    return next;
                });
                break;

            case 'ArrowUp':
                e.preventDefault();
                setFocusedIndex(prev => {
                    const next = Math.max(prev - 1, 0);
                    scrollRowIntoView(next);
                    return next;
                });
                break;

            case 'Enter':
                e.preventDefault();
                if (focusedIndex >= 0 && focusedIndex < paginatedMaterials.length) {
                    const material = paginatedMaterials[focusedIndex];
                    if (isSplitViewEnabled && setDetailMaterialId) {
                        setDetailMaterialId(material.id);
                    } else if (onViewHistory) {
                        onViewHistory(material);
                    }
                }
                break;

            case ' ': // Space
                e.preventDefault();
                if (focusedIndex >= 0 && focusedIndex < paginatedMaterials.length) {
                    toggleSelection(paginatedMaterials[focusedIndex].id);
                }
                break;

            case 'a':
            case 'A':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    // Select all visible items
                    setSelectedIds(new Set(paginatedMaterials.map(m => m.id)));
                }
                break;

            case 'Escape':
                e.preventDefault();
                setFocusedIndex(-1);
                setIsTableFocused(false);
                break;

            case 'Home':
                e.preventDefault();
                setFocusedIndex(0);
                scrollRowIntoView(0);
                break;

            case 'End':
                e.preventDefault();
                const lastIndex = paginatedMaterials.length - 1;
                setFocusedIndex(lastIndex);
                scrollRowIntoView(lastIndex);
                break;
        }
    }, [
        isTableFocused,
        paginatedMaterials,
        focusedIndex,
        toggleSelection,
        setSelectedIds,
        onViewHistory,
        setDetailMaterialId,
        isSplitViewEnabled,
        scrollRowIntoView,
    ]);

    // Reset focus when materials change
    useEffect(() => {
        if (focusedIndex >= paginatedMaterials.length) {
            setFocusedIndex(Math.max(0, paginatedMaterials.length - 1));
        }
    }, [paginatedMaterials.length, focusedIndex]);

    return {
        focusedIndex,
        setFocusedIndex,
        isTableFocused,
        setIsTableFocused,
        handleTableKeyDown,
        rowRefs,
    };
}
