
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Material, Transaction, Supplier, BackupData } from '../types';
import { logger } from '../utils/logger';

let supabase: SupabaseClient | undefined;

// --- 사용자 설정 영역 (기본값 제거 - 로컬 우선) ---
const DEFAULT_SUPABASE_URL = "";
const DEFAULT_SUPABASE_KEY = "";
// ----------------------

// Helper to strip Supabase system fields that shouldn't be upserted manually
const stripSystemFields = <T extends object>(data: T | null | undefined): Omit<T, 'created_at' | 'user_id'> | null | undefined => {
  if (!data) return data;
  const { created_at, user_id, ...rest } = data as T & { created_at?: unknown; user_id?: unknown };
  return rest as Omit<T, 'created_at' | 'user_id'>;
};

// --- 재연결 설정 ---
const RECONNECT_MAX_RETRIES = 5;
const RECONNECT_INITIAL_DELAY = 1000;
const RECONNECT_MAX_DELAY = 30000;

// --- Initialization ---

export const initSupabase = (url?: string, key?: string) => {
  try {
    const targetUrl = url || DEFAULT_SUPABASE_URL;
    const targetKey = key || DEFAULT_SUPABASE_KEY;

    // URL과 Key가 없으면 초기화하지 않고 로컬 모드 사용
    if (!targetUrl || !targetKey) {
        return false;
    }
    
    // 이미 초기화되어 있더라도, 새로운 설정값이 들어오면 재초기화 (클라우드 연결 설정 변경 시 필요)
    if (!supabase || (url && key)) {
        supabase = createClient(targetUrl, targetKey);
        logger.log("Supabase initialized");
    }
    
    return true;
  } catch (error) {
    logger.error("[Supabase] 초기화 실패:", error);
    return false;
  }
};

export const isSupabaseInitialized = () => !!supabase;

// --- Data Fetching & Sync ---

export const fetchMaterials = async (): Promise<Material[]> => {
  if (!supabase) {
    logger.warn('[Supabase] 미연결 상태에서 자재 데이터 조회 시도');
    return [];
  }
  const { data, error } = await supabase.from('materials').select('*');
  if (error) throw error;
  return data as Material[];
};

export const subscribeToMaterials = (
  callback: (data: Material[]) => void,
  onError?: (error: Error) => void
) => {
  if (!supabase) {
    logger.warn('[Supabase] 미연결 상태에서 자재 구독 시도');
    return () => {};
  }

  const fetchAndCallback = () => {
      fetchMaterials().then(callback).catch(e => onError?.(e instanceof Error ? e : new Error(String(e))));
  };

  // Initial Fetch
  fetchAndCallback();

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let reconnectTimerId: ReturnType<typeof setTimeout> | undefined;
  let retryCount = 0;
  let disposed = false;

  const subscribe = () => {
    if (disposed || !supabase) return;

    const channel = supabase
      .channel(`materials_changes_${Date.now()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'materials' }, () => {
         clearTimeout(timeoutId);
         timeoutId = setTimeout(() => {
             logger.log('Material change detected (debounced), refreshing...');
             fetchAndCallback();
         }, 500);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          logger.log('Realtime connected: Materials');
          retryCount = 0;
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          if (disposed) return;
          supabase?.removeChannel(channel);
          if (retryCount < RECONNECT_MAX_RETRIES) {
            const delay = Math.min(RECONNECT_INITIAL_DELAY * Math.pow(2, retryCount), RECONNECT_MAX_DELAY);
            retryCount++;
            logger.warn(`[Supabase] Materials 채널 에러, ${delay}ms 후 재연결 시도 (${retryCount}/${RECONNECT_MAX_RETRIES})`);
            reconnectTimerId = setTimeout(subscribe, delay);
          } else {
            logger.error(`[Supabase] Materials 재연결 ${RECONNECT_MAX_RETRIES}회 초과, 구독 중단`);
            onError?.(new Error('Supabase 실시간 연결 실패: 최대 재시도 초과'));
          }
        }
      });

    currentChannel = channel;
  };

  let currentChannel: ReturnType<typeof supabase.channel> | undefined;
  subscribe();

  return () => {
    disposed = true;
    clearTimeout(timeoutId);
    clearTimeout(reconnectTimerId);
    if (currentChannel) supabase?.removeChannel(currentChannel);
  };
};

export const fetchTransactions = async (): Promise<Transaction[]> => {
  if (!supabase) {
    logger.warn('[Supabase] 미연결 상태에서 거래 데이터 조회 시도');
    return [];
  }
  const { data, error } = await supabase.from('transactions').select('*').order('date', { ascending: false });
  if (error) throw error;
  return data as Transaction[];
};

export const subscribeToTransactions = (
  callback: (data: Transaction[]) => void,
  onError?: (error: Error) => void
) => {
  if (!supabase) {
    logger.warn('[Supabase] 미연결 상태에서 거래 구독 시도');
    return () => {};
  }

  const fetchAndCallback = () => {
      fetchTransactions().then(callback).catch(e => onError?.(e instanceof Error ? e : new Error(String(e))));
  };

  // Initial Fetch
  fetchAndCallback();

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let reconnectTimerId: ReturnType<typeof setTimeout> | undefined;
  let retryCount = 0;
  let disposed = false;

  const subscribe = () => {
    if (disposed || !supabase) return;

    const channel = supabase
      .channel(`transactions_changes_${Date.now()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => {
          clearTimeout(timeoutId);
          timeoutId = setTimeout(() => {
              logger.log('Transaction change detected (debounced), refreshing...');
              fetchAndCallback();
          }, 500);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          logger.log('Realtime connected: Transactions');
          retryCount = 0;
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          if (disposed) return;
          supabase?.removeChannel(channel);
          if (retryCount < RECONNECT_MAX_RETRIES) {
            const delay = Math.min(RECONNECT_INITIAL_DELAY * Math.pow(2, retryCount), RECONNECT_MAX_DELAY);
            retryCount++;
            logger.warn(`[Supabase] Transactions 채널 에러, ${delay}ms 후 재연결 시도 (${retryCount}/${RECONNECT_MAX_RETRIES})`);
            reconnectTimerId = setTimeout(subscribe, delay);
          } else {
            logger.error(`[Supabase] Transactions 재연결 ${RECONNECT_MAX_RETRIES}회 초과, 구독 중단`);
            onError?.(new Error('Supabase 실시간 연결 실패: 최대 재시도 초과'));
          }
        }
      });

    currentChannel = channel;
  };

  let currentChannel: ReturnType<typeof supabase.channel> | undefined;
  subscribe();

  return () => {
    disposed = true;
    clearTimeout(timeoutId);
    clearTimeout(reconnectTimerId);
    if (currentChannel) supabase?.removeChannel(currentChannel);
  };
};

export const fetchSuppliers = async (): Promise<Supplier[]> => {
  if (!supabase) {
    logger.warn('[Supabase] 미연결 상태에서 거래처 데이터 조회 시도');
    return [];
  }
  const { data, error } = await supabase.from('suppliers').select('*');
  if (error) throw error;
  return data as Supplier[];
};

export const subscribeToSuppliers = (
  callback: (data: Supplier[]) => void,
  onError?: (error: Error) => void
) => {
  if (!supabase) {
    logger.warn('[Supabase] 미연결 상태에서 거래처 구독 시도');
    return () => {};
  }

  const fetchAndCallback = () => {
      fetchSuppliers().then(callback).catch(e => onError?.(e instanceof Error ? e : new Error(String(e))));
  };

  // Initial Fetch
  fetchAndCallback();

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let reconnectTimerId: ReturnType<typeof setTimeout> | undefined;
  let retryCount = 0;
  let disposed = false;

  const subscribe = () => {
    if (disposed || !supabase) return;

    const channel = supabase
      .channel(`suppliers_changes_${Date.now()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'suppliers' }, () => {
         clearTimeout(timeoutId);
         timeoutId = setTimeout(() => {
             logger.log('Supplier change detected (debounced), refreshing...');
             fetchAndCallback();
         }, 500);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          logger.log('Realtime connected: Suppliers');
          retryCount = 0;
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          if (disposed) return;
          supabase?.removeChannel(channel);
          if (retryCount < RECONNECT_MAX_RETRIES) {
            const delay = Math.min(RECONNECT_INITIAL_DELAY * Math.pow(2, retryCount), RECONNECT_MAX_DELAY);
            retryCount++;
            logger.warn(`[Supabase] Suppliers 채널 에러, ${delay}ms 후 재연결 시도 (${retryCount}/${RECONNECT_MAX_RETRIES})`);
            reconnectTimerId = setTimeout(subscribe, delay);
          } else {
            logger.error(`[Supabase] Suppliers 재연결 ${RECONNECT_MAX_RETRIES}회 초과, 구독 중단`);
            onError?.(new Error('Supabase 실시간 연결 실패: 최대 재시도 초과'));
          }
        }
      });

    currentChannel = channel;
  };

  let currentChannel: ReturnType<typeof supabase.channel> | undefined;
  subscribe();

  return () => {
    disposed = true;
    clearTimeout(timeoutId);
    clearTimeout(reconnectTimerId);
    if (currentChannel) supabase?.removeChannel(currentChannel);
  };
};

// --- Write Operations (Soft Delete Implemented) ---

export const saveMaterialToCloud = async (material: Material) => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
  const { error } = await supabase.from('materials').upsert(stripSystemFields(material));
  if (error) throw error;
};

// Soft Delete for Cloud
export const softDeleteMaterialCloud = async (id: string) => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
  const { error } = await supabase.from('materials').update({ deletedAt: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
};

export const restoreMaterialCloud = async (id: string) => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
  const { error } = await supabase.from('materials').update({ deletedAt: null }).eq('id', id);
  if (error) throw error;
};

export const deleteMaterialFromCloud = async (id: string) => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
  const { error } = await supabase.from('materials').delete().eq('id', id);
  if (error) throw error;
};

export const saveTransactionToCloud = async (transaction: Transaction) => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
  const payload = stripSystemFields(transaction);
  const { data, error } = await supabase.from('transactions').upsert(payload).select();
  if (error) throw error;
};

// Soft Delete for Transaction
export const softDeleteTransactionCloud = async (id: string) => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
  const { error } = await supabase.from('transactions').update({ deletedAt: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
};

export const restoreTransactionCloud = async (id: string) => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
  const { error } = await supabase.from('transactions').update({ deletedAt: null }).eq('id', id);
  if (error) throw error;
};

export const deleteTransactionFromCloud = async (id: string) => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
  const { error } = await supabase.from('transactions').delete().eq('id', id);
  if (error) throw error;
};

export const deleteBatchTransactions = async (ids: string[]) => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
  const BATCH_SIZE = 100;
  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
      const chunk = ids.slice(i, i + BATCH_SIZE);
      const { error } = await supabase.from('transactions').delete().in('id', chunk);
      if (error) throw error;
  }
};

export const saveSupplierToCloud = async (supplier: Supplier) => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
  const { error } = await supabase.from('suppliers').upsert(stripSystemFields(supplier));
  if (error) throw error;
};

// Soft Delete for Supplier
export const softDeleteSupplierCloud = async (id: string) => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
  const { error } = await supabase.from('suppliers').update({ deletedAt: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
};

export const restoreSupplierCloud = async (id: string) => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
  const { error } = await supabase.from('suppliers').update({ deletedAt: null }).eq('id', id);
  if (error) throw error;
};

export const deleteSupplierFromCloud = async (id: string) => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
  const { error } = await supabase.from('suppliers').delete().eq('id', id);
  if (error) throw error;
};

export const saveBatchData = async (materials: Material[], transactions: Transaction[], suppliers: Supplier[] = []) => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");

  const BATCH_SIZE = 100;
  const upsertInChunks = async <T extends object>(table: string, data: T[]) => {
      for (let i = 0; i < data.length; i += BATCH_SIZE) {
          const chunk = data.slice(i, i + BATCH_SIZE);
          const { error } = await supabase!.from(table).upsert(chunk.map(item => stripSystemFields(item)));
          if (error) throw error;
      }
  };

  if (materials.length > 0) await upsertInChunks('materials', materials);
  if (transactions.length > 0) await upsertInChunks('transactions', transactions);
  if (suppliers.length > 0) await upsertInChunks('suppliers', suppliers);
};

export const updateBatchMaterials = async (ids: string[], updates: Partial<Material>) => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
  const sanitizedUpdates = stripSystemFields(updates);

  // 배치 크기 제한으로 네트워크 부하 분산 + 에러 처리
  const BATCH_SIZE = 10;
  const errors: Array<{ id: string; error: unknown }> = [];

  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const batch = ids.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map(id => supabase!.from('materials').update(sanitizedUpdates).eq('id', id))
    );

    results.forEach((result, idx) => {
      if (result.status === 'rejected') {
        errors.push({ id: batch[idx], error: result.reason });
      } else if (result.value.error) {
        errors.push({ id: batch[idx], error: result.value.error });
      }
    });
  }

  if (errors.length > 0) {
    console.error('[updateBatchMaterials] 일부 항목 실패:', errors);
    throw new Error(`${errors.length}개 항목 업데이트 실패`);
  }
};

// --- Storage Operations (Backups & Images) ---

export const uploadFileToCloud = async (file: File): Promise<string> => {
  if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
  
  const fileExt = file.name.split('.').pop();
  const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 5)}.${fileExt}`;
  const filePath = `${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from('images') // Can store PDFs too if bucket configuration allows
    .upload(filePath, file);

  if (uploadError) {
    console.error("Upload Error Details:", uploadError);
    if (uploadError.message.includes("Bucket not found") || (uploadError as unknown as { statusCode: string }).statusCode === '404') {
        throw new Error("파일 업로드 실패: 'images' 스토리지 버킷이 없습니다.\nSupabase 대시보드에서 'images' 버킷을 생성해주세요.");
    }
    // RLS Policy 오류 체크
    if (uploadError.message.includes("row-level security policy") || (uploadError as unknown as { statusCode: string }).statusCode === '42501') {
        throw new Error("파일 업로드 권한 오류.\n스토리지 버킷의 Policy를 Public으로 설정해주세요.");
    }
    throw new Error(`파일 업로드 실패: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from('images').getPublicUrl(filePath);
  return data.publicUrl;
};

export const deleteImageFromCloud = async (fullUrl: string) => {
  if (!supabase) {
    logger.warn('[Supabase] 미연결 상태에서 이미지 삭제 시도');
    return;
  }
  try {
      // Extract path from URL. URL format usually: .../storage/v1/object/public/images/filename.ext
      const parts = fullUrl.split('/storage/v1/object/public/images/');
      if (parts.length < 2) return; // Not a Supabase storage URL or weird format
      
      const path = parts[1];
      const { error } = await supabase.storage.from('images').remove([path]);
      
      if (error) {
          console.error("Failed to delete file from storage:", error);
      } else {
          logger.log("File deleted from storage:", path);
      }
  } catch (e) {
      console.error("Error deleting file:", e);
  }
};

// --- Backup Operations ---

export const uploadBackupToCloud = async (backupData: BackupData): Promise<string> => {
    if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");

    const jsonString = JSON.stringify(backupData);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `backup_${timestamp}.json`;

    const { error } = await supabase.storage
        .from('backups')
        .upload(fileName, blob, {
            contentType: 'application/json',
            upsert: true
        });

    if (error) {
        if (error.message.includes("Bucket not found")) {
            throw new Error("백업 실패: 'backups' 스토리지 버킷이 없습니다. DB 초기화 스크립트를 다시 실행해주세요.");
        }
        throw error;
    }

    return fileName;
};

export const getCloudBackupsList = async () => {
    if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");
    
    const { data, error } = await supabase.storage.from('backups').list('', {
        limit: 100,
        offset: 0,
        sortBy: { column: 'created_at', order: 'desc' },
    });

    if (error) throw error;
    return data;
};

export const downloadCloudBackup = async (path: string): Promise<BackupData> => {
    if (!supabase) throw new Error("SUPABASE_NOT_INITIALIZED");

    const { data, error } = await supabase.storage.from('backups').download(path);
    if (error) throw error;

    const text = await data.text();
    return JSON.parse(text) as BackupData;
};
