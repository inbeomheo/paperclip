/**
 * useImportData - 데이터 가져오기(Import) 훅
 * useInventoryData에서 분리된 엑셀/CSV 가져오기 로직
 */

import { useCallback } from 'react';
import { Material, Transaction, Supplier, TransactionType, TransactionItem, MaterialCategory } from '../../types';
import { ImportRow, ImportMode } from '../../components/import/types';
import * as SupabaseService from '../../services/supabase';

interface UseImportDataProps {
  materials: Material[];
  suppliers: Supplier[];
  isCloudConnected: boolean;
  setMaterials: React.Dispatch<React.SetStateAction<Material[]>>;
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>;
}

interface UseImportDataReturn {
  importData: (data: ImportRow[], mode: ImportMode, isUpdateMode: boolean) => Promise<void>;
}

export function useImportData({
  materials,
  suppliers,
  isCloudConnected,
  setMaterials,
  setTransactions,
  setSuppliers,
}: UseImportDataProps): UseImportDataReturn {

  const importData = useCallback(async (data: ImportRow[], mode: ImportMode, isUpdateMode: boolean) => {
    // 거래처 가져오기
    if (mode === 'supplier') {
      const newSuppliers: Supplier[] = data.map((row, idx) => ({
        id: `sup-imp-${crypto.randomUUID()}`,
        name: row.supplierName,
        contactPerson: row.supplierContact,
        phone: row.supplierPhone,
        email: row.supplierEmail,
        address: row.supplierAddress,
        registrationNumber: row.supplierRegNum,
      }));

      if (isCloudConnected) {
        await SupabaseService.saveBatchData([], [], newSuppliers);
      } else {
        setSuppliers(prev => [...prev, ...newSuppliers]);
      }
      return;
    }

    const newMaterials: Material[] = [];
    const newTransactions: Transaction[] = [];
    const updatedMaterialsMap: Record<string, Partial<Material>> = {};

    data.forEach((row, idx) => {
      if (row.isNewMaterial) {
        const matId = `mat-imp-${crypto.randomUUID()}`;
        const mat: Material = {
          id: matId,
          name: row.originalName,
          spec: row.originalSpec,
          category: row.newCategory || MaterialCategory.OTHER,
          unit: row.newUnit || 'ea',
          minStockLevel: row.minStock || 0,
          maxStockLevel: row.maxStock || 0,
          quantity: mode === 'material' ? row.quantity : 0,
          location: row.targetLocation || '',
          note: mode === 'material' ? row.note : '',
          defaultSupplierId: row.defaultSupplierId,
        };
        newMaterials.push(mat);
        row.materialId = matId;
      } else if (isUpdateMode && row.materialId) {
        const updates: Partial<Material> = {};
        if (mode === 'material') {
          updates.quantity = row.quantity;
          if (row.targetLocation) updates.location = row.targetLocation;
          if (row.note) updates.note = row.note;
          if (row.defaultSupplierId) updates.defaultSupplierId = row.defaultSupplierId;
          if (row.minStock) updates.minStockLevel = row.minStock;
          if (row.maxStock) updates.maxStockLevel = row.maxStock;
        }
        if (Object.keys(updates).length > 0) {
          updatedMaterialsMap[row.materialId] = updates;
        }
      }
    });

    if (mode === 'transaction') {
      const groups: Record<string, {
        date: string;
        type: TransactionType;
        note: string;
        items: TransactionItem[];
        targetLocation?: string;
        supplierId?: string;
      }> = {};

      data.forEach(row => {
        if (row.quantity <= 0) return;

        const key = `${row.date}-${row.type}-${row.note}-${row.targetLocation}-${row.defaultSupplierId}`;
        if (!groups[key]) {
          groups[key] = {
            date: row.date,
            type: row.type,
            note: row.note,
            items: [],
            targetLocation: row.targetLocation,
            supplierId: row.defaultSupplierId,
          };
        }
        groups[key].items.push({
          materialId: row.materialId,
          quantity: row.quantity,
        });
      });

      Object.values(groups).forEach((g, idx) => {
        // 엑셀 날짜(YYYY-MM-DD)에 현재 시간(HH:mm:ss)을 합성하여 9:00 고정 현상 방지
        const [y, m, d] = g.date.split('-').map(Number);
        const now = new Date();
        const txDate = new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds());

        newTransactions.push({
          id: `tx-imp-${crypto.randomUUID()}`,
          date: txDate.toISOString(),
          type: g.type,
          items: g.items,
          note: g.note || '일괄 가져오기',
          targetLocation: g.targetLocation,
          supplierId: g.supplierId,
          status: g.type === TransactionType.ORDER ? 'PENDING' : undefined,
        });
      });
    }

    if (isCloudConnected) {
      if (newMaterials.length > 0) await SupabaseService.saveBatchData(newMaterials, []);
      if (newTransactions.length > 0) await SupabaseService.saveBatchData([], newTransactions);
      for (const [id, updates] of Object.entries(updatedMaterialsMap)) {
        const mat = materials.find(m => m.id === id);
        if (mat) await SupabaseService.saveMaterialToCloud({ ...mat, ...updates });
      }
      // 클라우드 모드에서도 거래 가져오기 시 자재 수량 업데이트
      if (mode === 'transaction' && newTransactions.length > 0) {
        const allMats = [...materials, ...newMaterials];
        const qtyMap: Record<string, number> = {};
        newTransactions.forEach(tx => {
          if (tx.type !== TransactionType.ORDER) {
            tx.items.forEach(item => {
              const mat = allMats.find(m => m.id === item.materialId);
              if (mat) {
                const base = qtyMap[item.materialId] ?? mat.quantity;
                if (tx.type === TransactionType.INBOUND || tx.type === TransactionType.RETURN) {
                  qtyMap[item.materialId] = base + item.quantity;
                } else if (tx.type === TransactionType.OUTBOUND) {
                  qtyMap[item.materialId] = base - item.quantity;
                }
              }
            });
          }
        });
        for (const [matId, newQty] of Object.entries(qtyMap)) {
          const mat = allMats.find(m => m.id === matId);
          if (mat) await SupabaseService.saveMaterialToCloud({ ...mat, quantity: newQty });
        }
      }
    } else {
      setMaterials(prev => {
        let next = [...prev, ...newMaterials];
        if (Object.keys(updatedMaterialsMap).length > 0) {
          next = next.map(m => updatedMaterialsMap[m.id] ? { ...m, ...updatedMaterialsMap[m.id] } : m);
        }
        if (mode === 'transaction') {
          newTransactions.forEach(tx => {
            if (tx.type !== TransactionType.ORDER) {
              tx.items.forEach(item => {
                const matIndex = next.findIndex(m => m.id === item.materialId);
                if (matIndex > -1) {
                  let qty = next[matIndex].quantity;
                  if (tx.type === TransactionType.INBOUND || tx.type === TransactionType.RETURN) qty += item.quantity;
                  else if (tx.type === TransactionType.OUTBOUND) qty -= item.quantity;
                  next[matIndex] = { ...next[matIndex], quantity: qty };
                }
              });
            }
          });
        }
        return next;
      });
      setTransactions(prev => [...prev, ...newTransactions]);
    }
  }, [isCloudConnected, materials, setMaterials, setTransactions, setSuppliers]);

  return { importData };
}
