
import { useState, useEffect, useCallback, useRef } from 'react';
import { Material, Transaction, Supplier, TransactionType, TransactionItem, TransactionStatus, TransactionMetadata, TransactionCreateParams } from '../types';
import * as SupabaseService from '../services/supabase';
import { logger } from '../utils/logger';
import { showToast } from '../utils/toast';
import { useDebouncedLocalStorage } from './useDebouncedLocalStorage';
import { useBackup } from './inventory/useBackup';
import { useImportData } from './inventory/useImportData';

const STORAGE_KEYS = {
  MATERIALS: 'pipeMaster_materials',
  TRANSACTIONS: 'pipeMaster_transactions',
  SUPPLIERS: 'pipeMaster_suppliers',
  AUTO_BACKUP_PREFIX: 'pipeMaster_backup_',
};

// 기존 데이터의 영문 enum 키("ORDER","INBOUND")를 enum 값("발주","입고")으로 정규화
const ENUM_KEY_MAP: Record<string, TransactionType> = {
  INBOUND: TransactionType.INBOUND,
  OUTBOUND: TransactionType.OUTBOUND,
  ORDER: TransactionType.ORDER,
  TRANSFER: TransactionType.TRANSFER,
  RETURN: TransactionType.RETURN,
};

const normalizeTransactions = (txs: Transaction[]): Transaction[] =>
  txs.map(tx => {
    const mapped = ENUM_KEY_MAP[tx.type as string];
    return mapped && mapped !== tx.type ? { ...tx, type: mapped } : tx;
  });

export const useInventoryData = () => {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isCloudConnected, setIsCloudConnected] = useState(false);

  // Ref로 최신 상태 추적 — 클라우드 모드 콜백에서 stale closure 방지
  const materialsRef = useRef(materials);
  materialsRef.current = materials;
  const transactionsRef = useRef(transactions);
  transactionsRef.current = transactions;

  // Undo Stack (Max 3 levels)
  const [undoStack, setUndoStack] = useState<Material[][]>([]);

  // --- Initialization & Data Source Switching ---
  useEffect(() => {
    setMaterials([]);
    setTransactions([]);
    setSuppliers([]);
    setUndoStack([]); 

    const savedUrl = localStorage.getItem('supabaseUrl');
    const savedKey = localStorage.getItem('supabaseKey');
    let unsubMat = () => {};
    let unsubTx = () => {};
    let unsubSup = () => {};

    const loadLocalData = () => {
      try { setMaterials(JSON.parse(localStorage.getItem(STORAGE_KEYS.MATERIALS) || '[]')); }
      catch (e) { console.error("Failed to load materials", e); }
      try { setTransactions(normalizeTransactions(JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS) || '[]'))); }
      catch (e) { console.error("Failed to load transactions", e); }
      try { setSuppliers(JSON.parse(localStorage.getItem(STORAGE_KEYS.SUPPLIERS) || '[]')); }
      catch (e) { console.error("Failed to load suppliers", e); }
      setIsCloudConnected(false);
    };

    if (savedUrl && savedKey) {
      const success = SupabaseService.initSupabase(savedUrl, savedKey);
      if (success) {
        logger.log("Connecting to Cloud...");
        setIsCloudConnected(true);

        const handleSubscriptionError = (error: Error) => {
          logger.error('[클라우드] 데이터 동기화 실패:', error);
          showToast.error('클라우드 데이터 동기화에 실패했습니다. 연결 설정을 확인해주세요.');
        };

        unsubMat = SupabaseService.subscribeToMaterials(setMaterials, handleSubscriptionError);
        unsubTx = SupabaseService.subscribeToTransactions(
          (txs) => setTransactions(normalizeTransactions(txs)),
          handleSubscriptionError
        );
        unsubSup = SupabaseService.subscribeToSuppliers(setSuppliers, handleSubscriptionError);
      } else {
        logger.warn('[클라우드] Supabase 초기화 실패 — 로컬 모드로 전환');
        showToast.warning('클라우드 연결에 실패하여 로컬 모드로 전환합니다.');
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

  // --- Persistence for Local Mode (debounced to batch rapid state changes) ---
  useDebouncedLocalStorage(STORAGE_KEYS.MATERIALS, materials, !isCloudConnected, 500);
  useDebouncedLocalStorage(STORAGE_KEYS.TRANSACTIONS, transactions, !isCloudConnected, 500);
  useDebouncedLocalStorage(STORAGE_KEYS.SUPPLIERS, suppliers, !isCloudConnected, 500);

  // --- Multi-tab sync: 다른 탭의 localStorage 변경 감지 ---
  useEffect(() => {
    if (isCloudConnected) return;
    const handler = (e: StorageEvent) => {
      if (!e.newValue) return;
      try {
        if (e.key === STORAGE_KEYS.MATERIALS) {
          setMaterials(JSON.parse(e.newValue));
        } else if (e.key === STORAGE_KEYS.TRANSACTIONS) {
          setTransactions(normalizeTransactions(JSON.parse(e.newValue)));
        } else if (e.key === STORAGE_KEYS.SUPPLIERS) {
          setSuppliers(JSON.parse(e.newValue));
        }
      } catch (err) {
        console.error("Failed to sync from other tab", err);
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, [isCloudConnected]);

  // --- Backup Logic (extracted to useBackup hook, includes auto backup interval) ---
  const {
    generateBackupData,
    restoreFromBackup,
    getLocalBackups,
    restoreFromLocalSnapshot,
    uploadCloudBackup,
    fetchCloudBackups,
    restoreCloudBackup,
  } = useBackup({
    isCloudConnected,
    materials,
    transactions,
    suppliers,
    setMaterials,
    setTransactions,
    setSuppliers,
  });

  // --- Import Logic (extracted to useImportData hook) ---
  const { importData } = useImportData({
    materials,
    suppliers,
    isCloudConnected,
    setMaterials,
    setTransactions,
    setSuppliers,
  });

  // --- Actions ---

  const handleCloudConnect = useCallback((config: { url: string; apiKey: string }) => {
    localStorage.setItem('supabaseUrl', config.url);
    localStorage.setItem('supabaseKey', config.apiKey);
    window.location.reload();
  }, []);

  const handleCloudDisconnect = useCallback(() => {
    localStorage.removeItem('supabaseUrl');
    localStorage.removeItem('supabaseKey');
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

  const addTransaction = useCallback(async (params: TransactionCreateParams) => {
    const {
      type,
      items,
      note,
      imageUrl,
      projectName,
      targetLocation,
      supplierId,
      expectedDate,
      customDate,
      documentUrl,
      attachmentUrls,
    } = params;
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
      id: `tx-${crypto.randomUUID()}`,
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
      if (isCloudConnected) {
        // 클라우드 모드: 최신 materials 스냅샷 기반으로 업데이트
        const materialUpdates: Record<string, Partial<Material>> = {};
        items.forEach(item => {
          const material = materialsRef.current.find(m => m.id === item.materialId);
          if (material) {
            let updates: Partial<Material>;
            if (type === TransactionType.TRANSFER && targetLocation) {
              updates = { location: targetLocation };
            } else {
              let newQuantity = material.quantity;
              if (type === TransactionType.INBOUND || type === TransactionType.RETURN) {
                newQuantity += item.quantity;
              } else if (type === TransactionType.OUTBOUND) {
                newQuantity = Math.max(0, newQuantity - item.quantity);
              }
              updates = { quantity: newQuantity };
            }
            materialUpdates[material.id] = updates;
          }
        });
        for (const [id, updates] of Object.entries(materialUpdates)) {
          const mat = materialsRef.current.find(m => m.id === id);
          if (mat) await SupabaseService.saveMaterialToCloud({ ...mat, ...updates });
        }
      } else {
        // 로컬 모드: prev 기반으로 stale closure 방지
        setMaterials(prev => {
          const deltaMap: Record<string, Partial<Material>> = {};
          items.forEach(item => {
            const material = prev.find(m => m.id === item.materialId);
            if (material) {
              if (type === TransactionType.TRANSFER && targetLocation) {
                deltaMap[material.id] = { location: targetLocation };
              } else {
                const currentQty = (deltaMap[material.id]?.quantity as number | undefined) ?? material.quantity;
                let newQuantity = currentQty;
                if (type === TransactionType.INBOUND || type === TransactionType.RETURN) {
                  newQuantity += item.quantity;
                } else if (type === TransactionType.OUTBOUND) {
                  newQuantity = Math.max(0, newQuantity - item.quantity);
                }
                deltaMap[material.id] = { quantity: newQuantity };
              }
            }
          });
          return prev.map(m => deltaMap[m.id] ? { ...m, ...deltaMap[m.id] } : m);
        });
      }
    }
  }, [isCloudConnected]);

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
    const tx = transactionsRef.current.find(t => t.id === id);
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
  }, [isCloudConnected]);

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
      id: `tx-in-${crypto.randomUUID()}`,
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
        // 순차 처리: 부분 실패 시 어떤 단계에서 실패했는지 추적 가능
        try {
            await SupabaseService.saveTransactionToCloud(inboundTx);
            await SupabaseService.saveTransactionToCloud({ ...order, ...orderUpdates });
            for (const item of inboundItems) {
                const mat = materialsRef.current.find(m => m.id === item.materialId);
                if (mat) {
                    await SupabaseService.saveMaterialToCloud({ ...mat, quantity: mat.quantity + item.quantity });
                }
            }
        } catch (error) {
            console.error('[receiveOrder] 클라우드 저장 부분 실패 — 재고 재계산 필요:', error);
            throw error;
        }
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
  }, [isCloudConnected]);

  const revertInboundTransaction = useCallback(async (inboundTxId: string) => {
      const inboundTx = transactionsRef.current.find(t => t.id === inboundTxId);
      if (!inboundTx || inboundTx.type !== TransactionType.INBOUND || !inboundTx.relatedTransactionId) {
          throw new Error("유효하지 않은 입고 기록입니다.");
      }

      const order = transactionsRef.current.find(t => t.id === inboundTx.relatedTransactionId);
      if (!order) {
          throw new Error("원본 발주 내역을 찾을 수 없습니다.");
      }

      const materialUpdates: Record<string, Partial<Material>> = {};
      const updatedOrderItems = order.items.map(orderItem => {
          const inboundItem = inboundTx.items.find(i => i.materialId === orderItem.materialId);
          const revertQty = inboundItem ? inboundItem.quantity : 0;
          
          const mat = materialsRef.current.find(m => m.id === orderItem.materialId);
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
              const mat = materialsRef.current.find(m => m.id === id);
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

  }, [isCloudConnected]);

  const cancelOrder = useCallback(async (orderId: string) => {
      if (isCloudConnected) {
          const tx = transactionsRef.current.find(t => t.id === orderId);
          if (tx) await SupabaseService.saveTransactionToCloud({ ...tx, status: 'CANCELLED' });
      } else {
          setTransactions(prev => prev.map(t => t.id === orderId ? { ...t, status: 'CANCELLED' } : t));
      }
  }, [isCloudConnected]);

  const addMaterial = useCallback(async (material: Omit<Material, 'id'>) => {
    const newMaterial: Material = {
      id: `mat-${crypto.randomUUID()}`,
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
        const mat = materialsRef.current.find(m => m.id === id);
        if (mat) await SupabaseService.saveMaterialToCloud({ ...mat, ...updates });
    } else {
        setMaterials(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m));
    }
  }, [isCloudConnected]);

  const deleteMaterial = useCallback(async (id: string) => {
    if (isCloudConnected) {
        await SupabaseService.softDeleteMaterialCloud(id);
    } else {
        setMaterials(prev => prev.map(m => m.id === id ? { ...m, deletedAt: new Date().toISOString() } : m));
    }
  }, [isCloudConnected]);

  /** 거래 삭제 시 재고 효과를 되돌리는 헬퍼 */
  const reverseStockEffects = useCallback(async (txs: Transaction[]) => {
    const stockTxs = txs.filter(tx =>
      tx.type !== TransactionType.ORDER &&
      tx.type !== TransactionType.TRANSFER &&
      tx.status !== 'CANCELLED' &&
      !tx.deletedAt
    );
    if (stockTxs.length === 0) return;

    if (isCloudConnected) {
      const qtyMap: Record<string, number> = {};
      stockTxs.forEach(tx => {
        tx.items.forEach(item => {
          const mat = materialsRef.current.find(m => m.id === item.materialId);
          if (mat) {
            const base = qtyMap[mat.id] ?? mat.quantity;
            if (tx.type === TransactionType.INBOUND || tx.type === TransactionType.RETURN) {
              qtyMap[mat.id] = base - item.quantity;
            } else if (tx.type === TransactionType.OUTBOUND) {
              qtyMap[mat.id] = base + item.quantity;
            }
          }
        });
      });
      for (const [matId, newQty] of Object.entries(qtyMap)) {
        const mat = materialsRef.current.find(m => m.id === matId);
        if (mat) await SupabaseService.saveMaterialToCloud({ ...mat, quantity: newQty });
      }
    } else {
      setMaterials(prev => {
        const deltaMap: Record<string, number> = {};
        stockTxs.forEach(tx => {
          tx.items.forEach(item => {
            const mat = prev.find(m => m.id === item.materialId);
            if (mat) {
              const cur = deltaMap[mat.id] ?? mat.quantity;
              if (tx.type === TransactionType.INBOUND || tx.type === TransactionType.RETURN) {
                deltaMap[mat.id] = cur - item.quantity;
              } else if (tx.type === TransactionType.OUTBOUND) {
                deltaMap[mat.id] = cur + item.quantity;
              }
            }
          });
        });
        return prev.map(m => deltaMap[m.id] !== undefined ? { ...m, quantity: deltaMap[m.id] } : m);
      });
    }
  }, [isCloudConnected]);

  const deleteTransaction = useCallback(async (id: string) => {
    const tx = transactionsRef.current.find(t => t.id === id);
    if (tx) await reverseStockEffects([tx]);

    if (isCloudConnected) {
        await SupabaseService.softDeleteTransactionCloud(id);
    } else {
        setTransactions(prev => prev.map(t => t.id === id ? { ...t, deletedAt: new Date().toISOString() } : t));
    }
  }, [isCloudConnected, reverseStockEffects]);

  const batchDeleteTransactions = useCallback(async (ids: string[]) => {
      const txsToDelete = transactionsRef.current.filter(t => ids.includes(t.id));
      await reverseStockEffects(txsToDelete);

      if (isCloudConnected) {
          await Promise.all(ids.map(id => SupabaseService.softDeleteTransactionCloud(id)));
      } else {
          const now = new Date().toISOString();
          setTransactions(prev => prev.map(t => ids.includes(t.id) ? { ...t, deletedAt: now } : t));
      }
  }, [isCloudConnected, reverseStockEffects]);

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
      const currentMaterials = materialsRef.current;
      const currentTransactions = transactionsRef.current;
      // O(1) 조회를 위한 Map 생성 (기존: O(n) find 반복 → O(m²))
      const materialMap = new Map(currentMaterials.map(m => [m.id, m]));
      currentMaterials.forEach(m => stockMap[m.id] = 0);

      const sortedTx = [...currentTransactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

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
  }, [isCloudConnected]);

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
