/**
 * useInventoryEditing - 인라인 편집 로직
 */

import { useState, useCallback } from 'react';
import { Material } from '../../../types';

interface UseInventoryEditingProps {
    onUpdateMaterial?: (id: string, updates: Partial<Material>) => void;
}

interface UseInventoryEditingReturn {
    editingId: string | null;
    editForm: Partial<Material>;
    startEditing: (material: Material) => void;
    cancelEditing: () => void;
    saveEditing: (id: string) => void;
    handleEditChange: (field: keyof Material, value: string | number) => void;
    isEditing: (id: string) => boolean;
}

export function useInventoryEditing({
    onUpdateMaterial,
}: UseInventoryEditingProps): UseInventoryEditingReturn {
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editForm, setEditForm] = useState<Partial<Material>>({});

    const startEditing = useCallback((material: Material) => {
        setEditingId(material.id);
        setEditForm({
            name: material.name,
            spec: material.spec,
            quantity: material.quantity,
            unit: material.unit,
            location: material.location,
            minStockLevel: material.minStockLevel,
            maxStockLevel: material.maxStockLevel,
            note: material.note,
        });
    }, []);

    const cancelEditing = useCallback(() => {
        setEditingId(null);
        setEditForm({});
    }, []);

    const saveEditing = useCallback((id: string) => {
        if (onUpdateMaterial && editForm) {
            onUpdateMaterial(id, editForm);
        }
        setEditingId(null);
        setEditForm({});
    }, [editForm, onUpdateMaterial]);

    const handleEditChange = useCallback((field: keyof Material, value: string | number) => {
        setEditForm(prev => ({ ...prev, [field]: value }));
    }, []);

    const isEditing = useCallback((id: string) => editingId === id, [editingId]);

    return {
        editingId,
        editForm,
        startEditing,
        cancelEditing,
        saveEditing,
        handleEditChange,
        isEditing,
    };
}
