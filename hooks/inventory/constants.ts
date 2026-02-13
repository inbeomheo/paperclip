/**
 * 인벤토리 관련 상수 정의
 */

export const STORAGE_KEYS = {
  MATERIALS: 'pipeMaster_materials',
  TRANSACTIONS: 'pipeMaster_transactions',
  SUPPLIERS: 'pipeMaster_suppliers',
  AUTO_BACKUP_PREFIX: 'pipeMaster_backup_',
  SUPABASE_URL: 'supabaseUrl',
  SUPABASE_KEY: 'supabaseKey',
} as const;

export type StorageKey = typeof STORAGE_KEYS[keyof typeof STORAGE_KEYS];
