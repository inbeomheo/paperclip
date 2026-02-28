/**
 * useMaterials - 자재 CRUD 훅
 * useInventoryData에서 분리된 자재 관련 로직
 */

import { useState, useCallback } from 'react';
import { Material } from '../../types';
import * as SupabaseService from '../../services/supabase';
import { STORAGE_KEYS } from './constants';

interface UseMaterialsProps {
  isCloudConnected: boolean;
}

interface UseMaterialsReturn {
  materials: Material[];
  setMaterials: React.Dispatch<React.SetStateAction<Material[]>>;
  addMaterial: (material: Omit<Material, 'id'>) => Promise<void>;
  updateMaterial: (id: string, updates: Partial<Material>) => Promise<void>;
  deleteMaterial: (id: string) => Promise<void>;
  batchUpdateMaterials: (ids: string[], updates: Partial<Material>) => Promise<void>;
  loadMaterialsFromLocal: () => void;
}

export function useMaterials({ isCloudConnected }: UseMaterialsProps): UseMaterialsReturn {
  const [materials, setMaterials] = useState<Material[]>([]);

  const loadMaterialsFromLocal = useCallback(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.MATERIALS);
      if (stored) {
        setMaterials(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Failed to load materials from localStorage', e);
    }
  }, []);

  const addMaterial = useCallback(async (material: Omit<Material, 'id'>) => {
    const newMaterial: Material = {
      id: `mat-${crypto.randomUUID()}`,
      ...material,
    };

    if (isCloudConnected) {
      await SupabaseService.saveMaterialToCloud(newMaterial);
    } else {
      setMaterials(prev => [...prev, newMaterial]);
    }
  }, [isCloudConnected]);

  const updateMaterial = useCallback(async (id: string, updates: Partial<Material>) => {
    if (isCloudConnected) {
      const mat = materials.find(m => m.id === id);
      if (mat) {
        await SupabaseService.saveMaterialToCloud({ ...mat, ...updates });
      }
    } else {
      setMaterials(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m));
    }
  }, [isCloudConnected, materials]);

  const deleteMaterial = useCallback(async (id: string) => {
    if (isCloudConnected) {
      await SupabaseService.softDeleteMaterialCloud(id);
    } else {
      setMaterials(prev => prev.map(m =>
        m.id === id ? { ...m, deletedAt: new Date().toISOString() } : m
      ));
    }
  }, [isCloudConnected]);

  const batchUpdateMaterials = useCallback(async (ids: string[], updates: Partial<Material>) => {
    if (isCloudConnected) {
      await SupabaseService.updateBatchMaterials(ids, updates);
    } else {
      setMaterials(prev => prev.map(m =>
        ids.includes(m.id) ? { ...m, ...updates } : m
      ));
    }
  }, [isCloudConnected]);

  return {
    materials,
    setMaterials,
    addMaterial,
    updateMaterial,
    deleteMaterial,
    batchUpdateMaterials,
    loadMaterialsFromLocal,
  };
}
