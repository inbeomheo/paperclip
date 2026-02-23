/**
 * useSuppliers - 거래처 CRUD 훅
 * useInventoryData에서 분리된 거래처 관련 로직
 */

import { useState, useCallback } from 'react';
import { Supplier } from '../../types';
import * as SupabaseService from '../../services/supabase';
import { STORAGE_KEYS } from './constants';

interface UseSuppliersProps {
  isCloudConnected: boolean;
}

interface UseSuppliersReturn {
  suppliers: Supplier[];
  setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>;
  addSupplier: (supplier: Supplier) => Promise<void>;
  updateSupplier: (id: string, updates: Partial<Supplier>) => Promise<void>;
  deleteSupplier: (id: string) => Promise<void>;
  loadSuppliersFromLocal: () => void;
}

export function useSuppliers({ isCloudConnected }: UseSuppliersProps): UseSuppliersReturn {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  const loadSuppliersFromLocal = useCallback(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SUPPLIERS);
      if (stored) {
        setSuppliers(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Failed to load suppliers from localStorage', e);
    }
  }, []);

  const addSupplier = useCallback(async (supplier: Supplier) => {
    if (isCloudConnected) {
      await SupabaseService.saveSupplierToCloud(supplier);
    } else {
      setSuppliers(prev => [...prev, supplier]);
    }
  }, [isCloudConnected]);

  const updateSupplier = useCallback(async (id: string, updates: Partial<Supplier>) => {
    if (isCloudConnected) {
      const sup = suppliers.find(s => s.id === id);
      if (sup) {
        await SupabaseService.saveSupplierToCloud({ ...sup, ...updates });
      }
    } else {
      setSuppliers(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
    }
  }, [isCloudConnected, suppliers]);

  const deleteSupplier = useCallback(async (id: string) => {
    if (isCloudConnected) {
      await SupabaseService.softDeleteSupplierCloud(id);
    } else {
      setSuppliers(prev => prev.map(s =>
        s.id === id ? { ...s, deletedAt: new Date().toISOString() } : s
      ));
    }
  }, [isCloudConnected]);

  return {
    suppliers,
    setSuppliers,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    loadSuppliersFromLocal,
  };
}
