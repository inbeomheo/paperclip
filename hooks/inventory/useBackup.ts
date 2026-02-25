/**
 * useBackup - 백업/복구 훅
 * useInventoryData에서 분리된 백업 관련 로직
 */

import { useCallback, useEffect, useRef } from 'react';
import { Material, Transaction, Supplier, BackupData } from '../../types';
import * as SupabaseService from '../../services/supabase';
import { STORAGE_KEYS } from './constants';
import { logger } from '../../utils/logger';

interface UseBackupProps {
  isCloudConnected: boolean;
  materials: Material[];
  transactions: Transaction[];
  suppliers: Supplier[];
  setMaterials: React.Dispatch<React.SetStateAction<Material[]>>;
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>;
}

interface UseBackupReturn {
  generateBackupData: () => BackupData;
  restoreFromBackup: (data: BackupData) => Promise<void>;
  getLocalBackups: () => { key: string; date: string; size: number }[];
  restoreFromLocalSnapshot: (key: string) => Promise<boolean>;
  performAutoBackup: () => void;
  uploadCloudBackup: () => Promise<void>;
  fetchCloudBackups: () => Promise<{ name: string; created_at: string; metadata?: { size?: number } }[]>;
  restoreCloudBackup: (path: string) => Promise<void>;
}

export function useBackup({
  isCloudConnected,
  materials,
  transactions,
  suppliers,
  setMaterials,
  setTransactions,
  setSuppliers,
}: UseBackupProps): UseBackupReturn {

  // Refs로 최신 데이터를 참조하여 interval 재생성 방지
  const materialsRef = useRef(materials);
  const transactionsRef = useRef(transactions);
  const suppliersRef = useRef(suppliers);

  useEffect(() => {
    materialsRef.current = materials;
    transactionsRef.current = transactions;
    suppliersRef.current = suppliers;
  });

  const generateBackupData = useCallback((): BackupData => {
    return {
      version: '1.0',
      timestamp: new Date().toISOString(),
      materials,
      transactions,
      suppliers,
    };
  }, [materials, transactions, suppliers]);

  const restoreFromBackup = useCallback(async (data: BackupData) => {
    if (isCloudConnected) {
      await SupabaseService.saveBatchData(data.materials, data.transactions, data.suppliers);
    } else {
      setMaterials(data.materials);
      setTransactions(data.transactions);
      setSuppliers(data.suppliers);
    }
  }, [isCloudConnected, setMaterials, setTransactions, setSuppliers]);

  const getLocalBackups = useCallback(() => {
    const backups: { key: string; date: string; size: number }[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(STORAGE_KEYS.AUTO_BACKUP_PREFIX)) {
        const item = localStorage.getItem(key);
        backups.push({
          key,
          date: key.replace(STORAGE_KEYS.AUTO_BACKUP_PREFIX, ''),
          size: item ? item.length : 0,
        });
      }
    }
    return backups.sort((a, b) => b.key.localeCompare(a.key));
  }, []);

  const restoreFromLocalSnapshot = useCallback(async (key: string) => {
    const dataStr = localStorage.getItem(key);
    if (dataStr) {
      try {
        const data = JSON.parse(dataStr) as BackupData;
        await restoreFromBackup(data);
        return true;
      } catch (e) {
        console.error('Backup file corrupted', e);
        return false;
      }
    }
    return false;
  }, [restoreFromBackup]);

  const performAutoBackup = useCallback(() => {
    const now = new Date();
    const dateKey = now.toISOString().split('T')[0];
    const backupKey = `${STORAGE_KEYS.AUTO_BACKUP_PREFIX}${dateKey}`;

    if (localStorage.getItem(backupKey)) return;

    const backupData: BackupData = {
      version: '1.0',
      timestamp: now.toISOString(),
      materials: materialsRef.current,
      transactions: transactionsRef.current,
      suppliers: suppliersRef.current,
    };

    try {
      // 오래된 백업 정리 (7일 이상)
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
      console.error('[Auto Backup] Failed to save snapshot', e);
    }
  }, []); // 의존성 없음 - refs에서 최신 데이터 읽음

  const uploadCloudBackup = useCallback(async () => {
    if (!isCloudConnected) throw new Error('클라우드에 연결되어 있지 않습니다.');
    const data = generateBackupData();
    await SupabaseService.uploadBackupToCloud(data);
  }, [isCloudConnected, generateBackupData]);

  const fetchCloudBackups = useCallback(async (): Promise<{ name: string; created_at: string; metadata?: { size?: number } }[]> => {
    if (!isCloudConnected) return [];
    return await SupabaseService.getCloudBackupsList() as { name: string; created_at: string; metadata?: { size?: number } }[];
  }, [isCloudConnected]);

  const restoreCloudBackup = useCallback(async (path: string) => {
    if (!isCloudConnected) throw new Error('클라우드에 연결되어 있지 않습니다.');
    const data = await SupabaseService.downloadCloudBackup(path);
    await restoreFromBackup(data);
  }, [isCloudConnected, restoreFromBackup]);

  // --- Auto Backup Interval (매분 체크, 22시 이후 자동 백업) ---
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      if (now.getHours() >= 22) {
        performAutoBackup();
      }
    }, 60000); // 1분

    // 마운트 시 이미 22시 이후이면 즉시 실행
    if (new Date().getHours() >= 22) {
      performAutoBackup();
    }

    return () => clearInterval(interval);
  }, [performAutoBackup]);

  return {
    generateBackupData,
    restoreFromBackup,
    getLocalBackups,
    restoreFromLocalSnapshot,
    performAutoBackup,
    uploadCloudBackup,
    fetchCloudBackups,
    restoreCloudBackup,
  };
}
