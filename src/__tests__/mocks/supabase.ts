import { vi } from 'vitest';

// Mock Supabase service functions
export const mockSupabaseService = {
  initSupabase: vi.fn(() => false),
  subscribeToMaterials: vi.fn(() => () => {}),
  subscribeToTransactions: vi.fn(() => () => {}),
  subscribeToSuppliers: vi.fn(() => () => {}),
  saveMaterialToCloud: vi.fn(),
  saveTransactionToCloud: vi.fn(),
  saveSupplierToCloud: vi.fn(),
  softDeleteMaterialCloud: vi.fn(),
  softDeleteTransactionCloud: vi.fn(),
  softDeleteSupplierCloud: vi.fn(),
  restoreMaterialCloud: vi.fn(),
  restoreTransactionCloud: vi.fn(),
  restoreSupplierCloud: vi.fn(),
  deleteMaterialFromCloud: vi.fn(),
  deleteTransactionFromCloud: vi.fn(),
  deleteSupplierFromCloud: vi.fn(),
  saveBatchData: vi.fn(),
  updateBatchMaterials: vi.fn(),
  uploadFileToCloud: vi.fn(),
  uploadBackupToCloud: vi.fn(),
  getCloudBackupsList: vi.fn(() => []),
  downloadCloudBackup: vi.fn(),
};

// Apply mock to the module
vi.mock('@/services/supabase', () => mockSupabaseService);
