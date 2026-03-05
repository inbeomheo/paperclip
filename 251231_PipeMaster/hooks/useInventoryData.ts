
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Material, Transaction, Supplier, TransactionType, TransactionItem, MaterialCategory, TransactionStatus, BackupData, TransactionMetadata } from '../types';
import { ImportRow, ImportMode } from '../components/ImportModal';
import * as SupabaseService from '../services/supabase';
import { logger } from '../utils/logger';
import { STORAGE_KEYS } from './inventory/constants';

export const useInventoryData = () => {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isCloudConnected, setIsCloudConnected] = useState(false);
  
  // Undo Stack (Max 3 levels)
  const [undoStack, setUndoStack] = useState<Material[][]>([]);

  // --- Initialization & Data Source Switching ---
  useEffect(() => {
    setMaterials([]);
    setTransactions([]);
    setSuppliers([]);
    setUndoStack([]); 

    const savedUrl = localStorage.getItem(STORAGE_KEYS.SUPABASE_URL);
    const savedKey = localStorage.getItem(STORAGE_KEYS.SUPABASE_KEY);
    let unsubMat = () => {};
    let unsubTx = () => {};
    let unsubSup = () => {};

    const loadLocalData = () => {
      try {
        setMaterials(JSON.parse(localStorage.getItem(STORAGE_KEYS.MATERIALS) || '[]'));
        setTransactions(JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS) || '[]'));
        setSuppliers(JSON.parse(localStorage.getItem(STORAGE_KEYS.SUPPLIERS) || '[]'));
        setIsCloudConnected(false);
      } catch (e) {
        console.error("Failed to load local data", e);
      }
    };

    if (savedUrl && savedKey) {
      const success = SupabaseService.initSupabase(savedUrl, savedKey);
      if (success) {
        logger.log("Connecting to Cloud...");
        setIsCloudConnected(true);
        
        unsubMat = SupabaseService.subscribeToMaterials(setMaterials);
        unsubTx = SupabaseService.subscribeToTransactions(setTransactions);
        unsubSup = SupabaseService.subscribeToSuppliers(setSuppliers);
      } else {
        loadLocalData();
      }
    } else {
      loadLocalData();
    }

    return () => {
      unsubMat();
      unsubTx();
      unsubSup();
    };
  }, []);

  // --- Persistence for Local Mode (통합) ---
  useEffect(() => {
    if (!isCloudConnected) {
      // 단일 useEffect로 통합하여 중복 저장 방지
      localStorage.setItem(STORAGE_KEYS.MATERIALS, JSON.stringify(materials));
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
      localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(suppliers));
    }
  }, [materials, transactions, suppliers, isCloudConnected]);

  // --- Auto Backup Logic (Runs every minute to check time) ---
  const performAutoBackup = useCallback(() => {
      const now = new Date();
      const dateKey = now.toISOString().split('T')[0]; // YYYY-MM-DD
      const backupKey = `${STORAGE_KEYS.AUTO_BACKUP_PREFIX}${dateKey}`;
      
      // Check if backup already exists for today
      if (localStorage.getItem(backupKey)) return;

      const backupData: BackupData = {
          version: '1.0',
          timestamp: now.toISOString(),
          materials,
          transactions,
          suppliers
      };

      try {
          // Clean up old backups (Keep last 7 days)
          for (let i = 0; i < localStorage.length; i++) {
              const key = localStorage.key(i);
              if (key && key.startsWith(STORAGE_KEYS.AUTO_BACKUP_PREFIX)) {
                  const keyDateStr = key.replace(STORAGE_KEYS.AUTO_BACKUP_PREFIX, '');
                  const keyDate = new Date(keyDateStr);
                  const diffTime = Math.abs(now.getTime() - keyDate.getTime());
                  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
                  
                  if (diffDays > 7) {
                      localStorage.removeItem(key);
                  }
              }
          }

          localStorage.setItem(backupKey, JSON.stringify(backupData));
          logger.log(`[Auto Backup] Successfully saved snapshot for ${dateKey}`);
      } catch (e) {
          console.error("[Auto Backup] Failed to save snapshot", e);
      }
  }, [materials, transactions, suppliers]);

  // Auto Backup ref (인터벌 재설정 방지)
  const performAutoBackupRef = useRef(performAutoBackup);
  useEffect(() => {
      performAutoBackupRef.current = performAutoBackup;
  }, [performAutoBackup]);

  useEffect(() => {
      // Check every minute
      const interval = setInterval(() => {
          const now = new Date();
          // If it is past 10 PM (22:00), try to backup
          if (now.getHours() >= 22) {
              performAutoBackupRef.current();
          }
      }, 60000); // 1 minute

      // Run once on mount if it's already past 10PM
      if (new Date().getHours() >= 22) {
          performAutoBackupRef.current();
      }

      return () => clearInterval(interval);
  }, []); // 의존성 제거 - ref 사용으로 항상 최신 함수 참조


  // --- Actions ---

  const handleCloudConnect = useCallback((config: { url: string; apiKey: string }) => {
    localStorage.setItem(STORAGE_KEYS.SUPABASE_URL, config.url);
    localStorage.setItem(STORAGE_KEYS.SUPABASE_KEY, config.apiKey);
    window.location.reload();
  }, []);

  const handleCloudDisconnect = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.SUPABASE_URL);
    localStorage.removeItem(STORAGE_KEYS.SUPABASE_KEY);
    window.location.reload();
  }, []);

  // Helper to split images into main + metadata
  const splitImagesForSave = (images?: string[] | null, currentMetadata?: TransactionMetadata) => {
      if (!images || images.length === 0) {
          return { imageUrl: null, metadata: { ...currentMetadata, additionalImages: [] } };
      }
      return {
          imageUrl: images[0],
          metadata: { ...currentMetadata, additionalImages: images.slice(1) }
      };
  };

  const addTransaction = useCallback(async (
    type: TransactionType,
    items: TransactionItem[],
    note: string,
    imageUrl?: string | null,
    projectName?: string,
    targetLocation?: string,
    supplierId?: string,
    expectedDate?: string,
    customDate?: string,
    documentUrl?: string | null,
    attachmentUrls?: string[] // NEW: Array of images
  ) => {
    // Determine images to save
    let imagesToProcess = attachmentUrls || [];
    if (imageUrl && !imagesToProcess.includes(imageUrl)) {
        imagesToProcess = [imageUrl, ...imagesToProcess];
    }
    const { imageUrl: mainImage, metadata } = splitImagesForSave(imagesToProcess, {});

    // 날짜만 전달된 경우(YYYY-MM-DD) 현재 시간을 결합하여 정확한 타임스탬프 생성
    let txDate: string;
    if (customDate && customDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
        // YYYY-MM-DD 형식인 경우 현재 시간을 결합
        const [y, m, d] = customDate.split('-').map(Number);
        const now = new Date();
        const combined = new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds());
        txDate = combined.toISOString();
    } else {
        txDate = customDate || new Date().toISOString();
    }

    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      date: txDate,
      type,
      items,
      note,
      imageUrl: mainImage, // First image
      documentUrl: documentUrl || null,
      projectName,
      targetLocation,
      supplierId,
      expectedDate,
      status: type === TransactionType.ORDER ? 'PENDING' : undefined,
      metadata: metadata // Rest of images
    };

    if (isCloudConnected) {
      await SupabaseService.saveTransactionToCloud(newTx);
    } else {
      setTransactions(prev => [newTx, ...prev]);
    }

    if (type !== TransactionType.ORDER) {
      const materialUpdates: Record<string, Partial<Material>> = {};
      
      items.forEach(item => {
        const material = materials.find(m => m.id === item.materialId);
        if (material) {
          let newQuantity = material.quantity;
          if (type === TransactionType.INBOUND || type === TransactionType.RETURN) {
            newQuantity += item.quantity;
          } else if (type === TransactionType.OUTBOUND) {
            newQuantity -= item.quantity;
          }
          
          let updates: Partial<Material> = { quantity: newQuantity };
          if (type === TransactionType.TRANSFER && targetLocation) {
             updates = { location: targetLocation };
          }
          
          materialUpdates[material.id] = updates;
        }
      });

      if (Object.keys(materialUpdates).length > 0) {
        if (isCloudConnected) {
           for (const [id, updates] of Object.entries(materialUpdates)) {
               const mat = materials.find(m => m.id === id);
               if(mat) await SupabaseService.saveMaterialToCloud({ ...mat, ...updates });
           }
        } else {
          setMaterials(prev => prev.map(m => materialUpdates[m.id] ? { ...m, ...materialUpdates[m.id] } : m));
        }
      }
    }
  }, [isCloudConnected, materials]);

  // 발주 상태 자동 계산 헬퍼 함수
  const calculateOrderStatus = (orderItems: TransactionItem[]): TransactionStatus => {
    const activeItems = orderItems.filter(item => item.quantity > 0);
    if (activeItems.length === 0) return 'CANCELLED';

    let totalOrdered = 0;
    let totalReceived = 0;
    for (const item of activeItems) {
      totalOrdered += item.quantity;
      totalReceived += item.receivedQuantity || 0;
    }

    if (totalReceived === 0) return 'PENDING';
    if (totalReceived >= totalOrdered) return 'COMPLETED';
    return 'PARTIAL';
  };

  const updateTransaction = useCallback(async (id: string, updates: Partial<Transaction>) => {
    const tx = transactions.find(t => t.id === id);
    if (!tx) return;

    // 모드 스냅샷 (함수 실행 중 변경 방지)
    const cloudMode = isCloudConnected;

    // 발주 아이템이 변경된 경우 상태 자동 계산
    let finalUpdates = { ...updates };
    if (updates.items && tx.type === TransactionType.ORDER) {
      const newStatus = calculateOrderStatus(updates.items);
      finalUpdates.status = newStatus;
    }

    try {
      if (cloudMode) {
        // If attachmentUrls is provided in updates, re-split them
        let payload = { ...finalUpdates };
        if (finalUpdates.attachmentUrls) {
            const { imageUrl, metadata } = splitImagesForSave(finalUpdates.attachmentUrls, tx.metadata);
            payload.imageUrl = imageUrl;
            payload.metadata = metadata;
            delete payload.attachmentUrls;
        }
        await SupabaseService.saveTransactionToCloud({ ...tx, ...payload });
      } else {
        setTransactions(prev => prev.map(t => {
            if (t.id !== id) return t;

            let payload = { ...finalUpdates };
            if (finalUpdates.attachmentUrls) {
                const { imageUrl, metadata } = splitImagesForSave(finalUpdates.attachmentUrls, t.metadata);
                payload.imageUrl = imageUrl;
                payload.metadata = metadata;
                delete payload.attachmentUrls;
            }
            return { ...t, ...payload };
        }));
      }
    } catch (error) {
      console.error('[updateTransaction] 저장 실패:', error);
      throw error;
    }
  }, [isCloudConnected, transactions]);

  const receiveOrder = useCallback(async (
    order: Transaction, 
    receivedItems: TransactionItem[], 
    note: string, 
    imageUrl?: string | null,
    documentUrl?: string | null
  ) => {
    const inboundItems = receivedItems.filter(i => i.quantity > 0);
    if (inboundItems.length === 0) return;

    // For simplicity, receiveOrder currently only supports single image via arguments. 
    // Ideally update this signature too, but basic image is fine for now.
    
    const inboundTx: Transaction = {
      id: `tx-in-${Date.now()}`,
      date: new Date().toISOString(),
      type: TransactionType.INBOUND,
      items: inboundItems,
      note: note,
      imageUrl: imageUrl || null,
      documentUrl: documentUrl || null,
      relatedTransactionId: order.id,
      supplierId: order.supplierId
    };

    let newStatus: TransactionStatus = 'COMPLETED';
    const updatedOrderItems = order.items.map((item, idx) => {
        const received = receivedItems[idx]?.quantity || 0;
        const newReceivedTotal = (item.receivedQuantity || 0) + received;
        return { ...item, receivedQuantity: newReceivedTotal };
    });

    const isPartial = updatedOrderItems.some(item => (item.receivedQuantity || 0) < item.quantity);
    if (isPartial) newStatus = 'PARTIAL';

    const orderUpdates = {
        status: newStatus,
        items: updatedOrderItems
    };

    if (isCloudConnected) {
        // 병렬 처리로 성능 개선 (기존: 순차 for...await)
        const materialUpdates = inboundItems
            .map(item => {
                const mat = materials.find(m => m.id === item.materialId);
                if (mat) {
                    return SupabaseService.saveMaterialToCloud({ ...mat, quantity: mat.quantity + item.quantity });
                }
                return null;
            })
            .filter(Boolean);

        await Promise.all([
            SupabaseService.saveTransactionToCloud(inboundTx),
            SupabaseService.saveTransactionToCloud({ ...order, ...orderUpdates }),
            ...materialUpdates
        ]);
    } else {
        setTransactions(prev => {
            const newTxList = [inboundTx, ...prev];
            return newTxList.map(t => t.id === order.id ? { ...t, ...orderUpdates } : t);
        });
        setMaterials(prev => prev.map(m => {
            const item = inboundItems.find(i => i.materialId === m.id);
            if (item) return { ...m, quantity: m.quantity + item.quantity };
            return m;
        }));
    }
  }, [isCloudConnected, materials]);

  const revertInboundTransaction = useCallback(async (inboundTxId: string) => {
      const inboundTx = transactions.find(t => t.id === inboundTxId);
      if (!inboundTx || inboundTx.type !== TransactionType.INBOUND || !inboundTx.relatedTransactionId) {
          throw new Error("유효하지 않은 입고 기록입니다.");
      }

      const order = transactions.find(t => t.id === inboundTx.relatedTransactionId);
      if (!order) {
          throw new Error("원본 발주 내역을 찾을 수 없습니다.");
      }

      const materialUpdates: Record<string, Partial<Material>> = {};
      const updatedOrderItems = order.items.map(orderItem => {
          const inboundItem = inboundTx.items.find(i => i.materialId === orderItem.materialId);
          const revertQty = inboundItem ? inboundItem.quantity : 0;
          
          const mat = materials.find(m => m.id === orderItem.materialId);
          if (mat && revertQty > 0) {
              const currentStock = mat.quantity;
              materialUpdates[mat.id] = { quantity: Math.max(0, currentStock - revertQty) };
          }

          return {
              ...orderItem,
              receivedQuantity: Math.max(0, (orderItem.receivedQuantity || 0) - revertQty)
          };
      });

      let newStatus: TransactionStatus = 'PENDING';
      const totalOrdered = updatedOrderItems.reduce((acc, i) => acc + i.quantity, 0);
      const totalReceived = updatedOrderItems.reduce((acc, i) => acc + (i.receivedQuantity || 0), 0);

      if (totalReceived >= totalOrdered && totalOrdered > 0) newStatus = 'COMPLETED';
      else if (totalReceived > 0) newStatus = 'PARTIAL';
      
      const orderUpdates = {
          status: newStatus,
          items: updatedOrderItems
      };

      if (isCloudConnected) {
          await SupabaseService.saveTransactionToCloud({ ...order, ...orderUpdates });
          await SupabaseService.softDeleteTransactionCloud(inboundTxId);
          for (const [id, updates] of Object.entries(materialUpdates)) {
              const mat = materials.find(m => m.id === id);
              if (mat) await SupabaseService.saveMaterialToCloud({ ...mat, ...updates });
          }
      } else {
          setTransactions(prev => {
              return prev.map(t => {
                  if (t.id === inboundTxId) return { ...t, deletedAt: new Date().toISOString() };
                  if (t.id === order.id) return { ...t, ...orderUpdates };
                  return t;
              });
          });
          setMaterials(prev => prev.map(m => materialUpdates[m.id] ? { ...m, ...materialUpdates[m.id] } : m));
      }

  }, [isCloudConnected, transactions, materials]);

  const cancelOrder = useCallback(async (orderId: string) => {
      if (isCloudConnected) {
          const tx = transactions.find(t => t.id === orderId);
          if (tx) await SupabaseService.saveTransactionToCloud({ ...tx, status: 'CANCELLED' });
      } else {
          setTransactions(prev => prev.map(t => t.id === orderId ? { ...t, status: 'CANCELLED' } : t));
      }
  }, [isCloudConnected, transactions]);

  const addMaterial = useCallback(async (material: Omit<Material, 'id'>) => {
    const newMaterial: Material = {
      id: `mat-${Date.now()}`,
      ...material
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
        if (mat) await SupabaseService.saveMaterialToCloud({ ...mat, ...updates });
    } else {
        setMaterials(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m));
    }
  }, [isCloudConnected, materials]);

  const deleteMaterial = useCallback(async (id: string) => {
    if (isCloudConnected) {
        await SupabaseService.softDeleteMaterialCloud(id);
    } else {
        setMaterials(prev => prev.map(m => m.id === id ? { ...m, deletedAt: new Date().toISOString() } : m));
    }
  }, [isCloudConnected]);

  const deleteTransaction = useCallback(async (id: string) => {
    if (isCloudConnected) {
        await SupabaseService.softDeleteTransactionCloud(id);
    } else {
        setTransactions(prev => prev.map(t => t.id === id ? { ...t, deletedAt: new Date().toISOString() } : t));
    }
  }, [isCloudConnected]);

  const batchDeleteTransactions = useCallback(async (ids: string[]) => {
      if (isCloudConnected) {
          await Promise.all(ids.map(id => SupabaseService.softDeleteTransactionCloud(id)));
      } else {
          const now = new Date().toISOString();
          setTransactions(prev => prev.map(t => ids.includes(t.id) ? { ...t, deletedAt: now } : t));
      }
  }, [isCloudConnected]);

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
          if (sup) await SupabaseService.saveSupplierToCloud({ ...sup, ...updates });
      } else {
          setSuppliers(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
      }
  }, [isCloudConnected, suppliers]);

  const deleteSupplier = useCallback(async (id: string) => {
      if (isCloudConnected) {
          await SupabaseService.softDeleteSupplierCloud(id);
      } else {
          setSuppliers(prev => prev.map(s => s.id === id ? { ...s, deletedAt: new Date().toISOString() } : s));
      }
  }, [isCloudConnected]);

  const restoreItem = useCallback(async (type: 'material' | 'transaction' | 'supplier', id: string) => {
      if (isCloudConnected) {
          if (type === 'material') await SupabaseService.restoreMaterialCloud(id);
          else if (type === 'transaction') await SupabaseService.restoreTransactionCloud(id);
          else if (type === 'supplier') await SupabaseService.restoreSupplierCloud(id);
      } else {
          if (type === 'material') setMaterials(prev => prev.map(m => m.id === id ? { ...m, deletedAt: null } : m));
          else if (type === 'transaction') setTransactions(prev => prev.map(t => t.id === id ? { ...t, deletedAt: null } : t));
          else if (type === 'supplier') setSuppliers(prev => prev.map(s => s.id === id ? { ...s, deletedAt: null } : s));
      }
  }, [isCloudConnected]);

  const permanentDelete = useCallback(async (type: 'material' | 'transaction' | 'supplier', id: string) => {
      if (isCloudConnected) {
          if (type === 'material') await SupabaseService.deleteMaterialFromCloud(id);
          else if (type === 'transaction') await SupabaseService.deleteTransactionFromCloud(id);
          else if (type === 'supplier') await SupabaseService.deleteSupplierFromCloud(id);
      } else {
          if (type === 'material') setMaterials(prev => prev.filter(m => m.id !== id));
          else if (type === 'transaction') setTransactions(prev => prev.filter(t => t.id !== id));
          else if (type === 'supplier') setSuppliers(prev => prev.filter(s => s.id !== id));
      }
  }, [isCloudConnected]);

  const batchUpdateMaterials = useCallback(async (ids: string[], updates: Partial<Material>) => {
      if (isCloudConnected) {
          await SupabaseService.updateBatchMaterials(ids, updates);
      } else {
          setMaterials(prev => prev.map(m => ids.includes(m.id) ? { ...m, ...updates } : m));
      }
  }, [isCloudConnected]);

  const importData = useCallback(async (data: ImportRow[], mode: ImportMode, isUpdateMode: boolean) => {
      // Reuse logic from previous implementation
      if (mode === 'supplier') {
          const newSuppliers: Supplier[] = data.map((row, idx) => ({
              id: `sup-imp-${Date.now()}-${idx}`,
              name: row.supplierName || '',
              contactPerson: row.supplierContact || '',
              phone: row.supplierPhone || '',
              email: row.supplierEmail || '',
              address: row.supplierAddress || '',
              registrationNumber: row.supplierRegNum || ''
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
              const matId = `mat-imp-${Date.now()}-${idx}`;
              const mat: Material = {
                  id: matId,
                  name: row.originalName || '',
                  spec: row.originalSpec || '',
                  category: row.newCategory || MaterialCategory.OTHER,
                  unit: row.newUnit || 'ea',
                  minStockLevel: row.minStock ?? 0,
                  maxStockLevel: row.maxStock ?? 0,
                  quantity: mode === 'material' ? (row.quantity ?? 0) : 0,
                  location: row.targetLocation || '',
                  note: mode === 'material' ? (row.note || '') : '',
                  defaultSupplierId: row.defaultSupplierId
              };
              newMaterials.push(mat);
              row.materialId = matId;
          } else if (isUpdateMode && row.materialId) {
              const updates: Partial<Material> = {};
              if (mode === 'material') {
                  updates.quantity = row.quantity ?? 0;
                  if (row.targetLocation) updates.location = row.targetLocation;
                  if (row.note) updates.note = row.note;
                  if (row.defaultSupplierId) updates.defaultSupplierId = row.defaultSupplierId;
                  if (row.minStock != null) updates.minStockLevel = row.minStock;
                  if (row.maxStock != null) updates.maxStockLevel = row.maxStock;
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
              if ((row.quantity ?? 0) <= 0) return;

              const key = `${row.date}-${row.type}-${row.note}-${row.targetLocation || ''}-${row.defaultSupplierId || ''}`;
              if (!groups[key]) {
                  groups[key] = {
                      date: row.date,
                      type: row.type,
                      note: row.note || '',
                      items: [],
                      targetLocation: row.targetLocation,
                      supplierId: row.defaultSupplierId
                  };
              }
              const existingItem = groups[key].items.find(i => i.materialId === row.materialId);
              if (existingItem) {
                  existingItem.quantity += row.quantity ?? 0;
              } else {
                  groups[key].items.push({
                      materialId: row.materialId,
                      quantity: row.quantity ?? 0
                  });
              }
          });

          Object.values(groups).forEach((g, idx) => {
              // 엑셀 날짜(YYYY-MM-DD)에 현재 시간(HH:mm:ss)을 합성하여 9:00 고정 현상 방지
              const [y, m, d] = g.date.split('-').map(Number);
              const now = new Date();
              const txDate = new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds());

              newTransactions.push({
                  id: `tx-imp-${Date.now()}-${idx}`,
                  date: txDate.toISOString(),
                  type: g.type,
                  items: g.items,
                  note: g.note || '일괄 가져오기',
                  targetLocation: g.targetLocation,
                  supplierId: g.supplierId,
                  status: g.type === TransactionType.ORDER ? 'PENDING' : undefined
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
  }, [isCloudConnected, materials]);

  const uploadImage = useCallback(async (file: File): Promise<string> => {
      if (isCloudConnected) {
          return await SupabaseService.uploadFileToCloud(file);
      } else {
          return new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result as string);
              reader.onerror = reject;
              reader.readAsDataURL(file);
          });
      }
  }, [isCloudConnected]);

  const recalculateAllStocks = useCallback(async () => {
      const stockMap: Record<string, number> = {};
      // O(1) 조회를 위한 Map 생성 (기존: O(n) find 반복 → O(m²))
      const materialMap = new Map(materials.map(m => [m.id, m]));
      materials.forEach(m => stockMap[m.id] = 0);

      const sortedTx = [...transactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      sortedTx.forEach(tx => {
          if (tx.status === 'CANCELLED' || tx.deletedAt) return;

          tx.items.forEach(item => {
              if (stockMap[item.materialId] === undefined) stockMap[item.materialId] = 0;

              if (tx.type === TransactionType.INBOUND || tx.type === TransactionType.RETURN) {
                  stockMap[item.materialId] += item.quantity;
              } else if (tx.type === TransactionType.OUTBOUND) {
                  stockMap[item.materialId] -= item.quantity;
              }
          });
      });

      if (isCloudConnected) {
          const updates = Object.keys(stockMap).map(id => {
              const mat = materialMap.get(id); // O(1) 조회
              if (mat && mat.quantity !== stockMap[id]) {
                  return SupabaseService.saveMaterialToCloud({ ...mat, quantity: stockMap[id] });
              }
              return Promise.resolve();
          });
          await Promise.all(updates);
      } else {
          setMaterials(prev => prev.map(m => ({
              ...m,
              quantity: stockMap[m.id] !== undefined ? stockMap[m.id] : m.quantity
          })));
      }
      return Object.keys(stockMap).length;
  }, [isCloudConnected, transactions, materials]);

  // --- Full Backup/Restore Logic ---
  const generateBackupData = useCallback((): BackupData => {
      return {
          version: '1.0',
          timestamp: new Date().toISOString(),
          materials,
          transactions,
          suppliers
      };
  }, [materials, transactions, suppliers]);

  const restoreFromBackup = useCallback(async (data: BackupData) => {
      if (isCloudConnected) {
          // Cloud Restore: Clear everything and re-insert
          await SupabaseService.saveBatchData(data.materials, data.transactions, data.suppliers);
      } else {
          // Local Restore
          setMaterials(data.materials);
          setTransactions(data.transactions);
          setSuppliers(data.suppliers);
      }
  }, [isCloudConnected]);

  const getLocalBackups = useCallback(() => {
      const backups: { key: string, date: string, size: number }[] = [];
      for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith(STORAGE_KEYS.AUTO_BACKUP_PREFIX)) {
              const item = localStorage.getItem(key);
              backups.push({
                  key: key,
                  date: key.replace(STORAGE_KEYS.AUTO_BACKUP_PREFIX, ''),
                  size: item ? item.length : 0
              });
          }
      }
      return backups.sort((a, b) => b.key.localeCompare(a.key)); // Newest first
  }, []);

  const restoreFromLocalSnapshot = useCallback((key: string) => {
      const dataStr = localStorage.getItem(key);
      if (dataStr) {
          try {
              const data = JSON.parse(dataStr) as BackupData;
              restoreFromBackup(data);
              return true;
          } catch (e) {
              console.error("Backup file corrupted", e);
              return false;
          }
      }
      return false;
  }, [restoreFromBackup]);

  // --- Cloud Backup Specifics ---
  const uploadCloudBackup = useCallback(async (): Promise<void> => {
      if (!isCloudConnected) throw new Error("클라우드에 연결되어 있지 않습니다.");
      const data = generateBackupData();
      await SupabaseService.uploadBackupToCloud(data);
  }, [isCloudConnected, generateBackupData]);

  const fetchCloudBackups = useCallback(async () => {
      if (!isCloudConnected) return [];
      return await SupabaseService.getCloudBackupsList();
  }, [isCloudConnected]);

  const restoreCloudBackup = useCallback(async (path: string) => {
      if (!isCloudConnected) throw new Error("클라우드에 연결되어 있지 않습니다.");
      const data = await SupabaseService.downloadCloudBackup(path);
      await restoreFromBackup(data);
  }, [isCloudConnected, restoreFromBackup]);

  return {
    materials,
    transactions,
    suppliers,
    isCloudConnected,
    handleCloudConnect,
    handleCloudDisconnect,
    addTransaction,
    updateTransaction,
    receiveOrder,
    cancelOrder,
    addMaterial,
    updateMaterial,
    deleteMaterial,
    deleteTransaction,
    batchDeleteTransactions,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    restoreItem,
    permanentDelete,
    batchUpdateMaterials,
    importData,
    uploadImage,
    recalculateAllStocks,
    revertInboundTransaction,
    generateBackupData,
    restoreFromBackup,
    getLocalBackups,
    restoreFromLocalSnapshot,
    uploadCloudBackup,
    fetchCloudBackups,
    restoreCloudBackup
  };
};
