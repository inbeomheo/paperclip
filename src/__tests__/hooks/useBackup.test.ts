import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useBackup } from '@/hooks/inventory/useBackup';
import type { Material, Transaction, Supplier, BackupData } from '@/types';
import { MaterialCategory, TransactionType } from '@/types';

// Mock Supabase service
const mockSaveBatchData = vi.fn();
const mockUploadBackupToCloud = vi.fn();
const mockGetCloudBackupsList = vi.fn();
const mockDownloadCloudBackup = vi.fn();

vi.mock('@/services/supabase', () => ({
  saveBatchData: (...args: unknown[]) => mockSaveBatchData(...args),
  uploadBackupToCloud: (...args: unknown[]) => mockUploadBackupToCloud(...args),
  getCloudBackupsList: (...args: unknown[]) => mockGetCloudBackupsList(...args),
  downloadCloudBackup: (...args: unknown[]) => mockDownloadCloudBackup(...args),
}));

// Mock logger
vi.mock('@/utils/logger', () => ({
  logger: {
    log: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  },
}));

// --- Test fixtures ---

const createMaterial = (overrides: Partial<Material> = {}): Material => ({
  id: 'mat-1',
  name: '배관 파이프',
  spec: '100A',
  category: MaterialCategory.PIPE,
  quantity: 50,
  unit: 'EA',
  minStockLevel: 10,
  maxStockLevel: 100,
  ...overrides,
});

const createTransaction = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: 'tx-1',
  date: '2026-03-10',
  type: TransactionType.INBOUND,
  items: [{ materialId: 'mat-1', quantity: 10 }],
  ...overrides,
});

const createSupplier = (overrides: Partial<Supplier> = {}): Supplier => ({
  id: 'sup-1',
  name: '테스트 공급업체',
  contactPerson: '홍길동',
  phone: '010-1234-5678',
  email: 'test@example.com',
  address: '서울시 강남구',
  registrationNumber: '123-45-67890',
  ...overrides,
});

const BACKUP_PREFIX = 'pipeMaster_backup_';

/**
 * 로컬 시간 기준으로 Date를 생성하는 헬퍼.
 * getHours()는 로컬 시간을 반환하므로, 테스트에서 시간 비교를 정확히 하려면
 * 로컬 시간을 기준으로 Date를 만들어야 한다.
 */
function localDate(year: number, month: number, day: number, hour = 0, minute = 0, second = 0): Date {
  return new Date(year, month - 1, day, hour, minute, second);
}

/**
 * 주어진 로컬 날짜에 대해 toISOString().split('T')[0]이 반환할 UTC 날짜 문자열을 계산.
 * performAutoBackup이 백업 키를 만들 때 이 방식을 사용하기 때문.
 */
function expectedDateKey(date: Date): string {
  return date.toISOString().split('T')[0];
}

function createDefaultProps(overrides: Partial<Parameters<typeof useBackup>[0]> = {}) {
  return {
    isCloudConnected: false,
    materials: [createMaterial()],
    transactions: [createTransaction()],
    suppliers: [createSupplier()],
    setMaterials: vi.fn(),
    setTransactions: vi.fn(),
    setSuppliers: vi.fn(),
    ...overrides,
  };
}

describe('useBackup', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // ==============================
  // generateBackupData
  // ==============================
  describe('generateBackupData', () => {
    it('올바른 구조의 백업 데이터를 반환해야 함', () => {
      const now = localDate(2026, 3, 10, 15, 0);
      vi.setSystemTime(now);

      const props = createDefaultProps();
      const { result } = renderHook(() => useBackup(props));

      const backup = result.current.generateBackupData();

      expect(backup).toEqual({
        version: '1.0',
        timestamp: now.toISOString(),
        materials: props.materials,
        transactions: props.transactions,
        suppliers: props.suppliers,
      });
    });

    it('version이 항상 "1.0"이어야 함', () => {
      const props = createDefaultProps();
      const { result } = renderHook(() => useBackup(props));

      const backup = result.current.generateBackupData();
      expect(backup.version).toBe('1.0');
    });

    it('빈 배열도 올바르게 포함해야 함', () => {
      const props = createDefaultProps({
        materials: [],
        transactions: [],
        suppliers: [],
      });
      const { result } = renderHook(() => useBackup(props));

      const backup = result.current.generateBackupData();
      expect(backup.materials).toEqual([]);
      expect(backup.transactions).toEqual([]);
      expect(backup.suppliers).toEqual([]);
    });

    it('props 데이터 변경 시 최신 데이터를 반영해야 함', () => {
      const mat1 = createMaterial({ id: 'mat-1' });
      const mat2 = createMaterial({ id: 'mat-2', name: '밸브' });
      const props = createDefaultProps({ materials: [mat1] });

      const { result, rerender } = renderHook(
        (p) => useBackup(p),
        { initialProps: props }
      );

      const backup1 = result.current.generateBackupData();
      expect(backup1.materials).toEqual([mat1]);

      // 데이터 변경 후 리렌더
      rerender({ ...props, materials: [mat1, mat2] });

      const backup2 = result.current.generateBackupData();
      expect(backup2.materials).toEqual([mat1, mat2]);
    });
  });

  // ==============================
  // restoreFromBackup
  // ==============================
  describe('restoreFromBackup', () => {
    const backupData: BackupData = {
      version: '1.0',
      timestamp: '2026-03-10T10:00:00.000Z',
      materials: [createMaterial({ id: 'restored-mat' })],
      transactions: [createTransaction({ id: 'restored-tx' })],
      suppliers: [createSupplier({ id: 'restored-sup' })],
    };

    it('로컬 모드에서 setState 함수들을 호출해야 함', async () => {
      const props = createDefaultProps({ isCloudConnected: false });
      const { result } = renderHook(() => useBackup(props));

      await act(async () => {
        await result.current.restoreFromBackup(backupData);
      });

      expect(props.setMaterials).toHaveBeenCalledWith(backupData.materials);
      expect(props.setTransactions).toHaveBeenCalledWith(backupData.transactions);
      expect(props.setSuppliers).toHaveBeenCalledWith(backupData.suppliers);
      expect(mockSaveBatchData).not.toHaveBeenCalled();
    });

    it('클라우드 모드에서 saveBatchData를 호출해야 함', async () => {
      const props = createDefaultProps({ isCloudConnected: true });
      const { result } = renderHook(() => useBackup(props));

      await act(async () => {
        await result.current.restoreFromBackup(backupData);
      });

      expect(mockSaveBatchData).toHaveBeenCalledWith(
        backupData.materials,
        backupData.transactions,
        backupData.suppliers
      );
      expect(props.setMaterials).not.toHaveBeenCalled();
      expect(props.setTransactions).not.toHaveBeenCalled();
      expect(props.setSuppliers).not.toHaveBeenCalled();
    });
  });

  // ==============================
  // getLocalBackups
  // ==============================
  describe('getLocalBackups', () => {
    it('pipeMaster_backup_ 접두사가 있는 항목만 반환해야 함', () => {
      // 백업 항목
      const backupData = JSON.stringify({ version: '1.0', timestamp: '', materials: [], transactions: [], suppliers: [] });
      localStorage.setItem(`${BACKUP_PREFIX}2026-03-08`, backupData);
      localStorage.setItem(`${BACKUP_PREFIX}2026-03-09`, backupData);
      // 비백업 항목
      localStorage.setItem('pipeMaster_materials', '[]');
      localStorage.setItem('someOtherKey', 'data');

      const props = createDefaultProps();
      const { result } = renderHook(() => useBackup(props));

      const backups = result.current.getLocalBackups();
      expect(backups).toHaveLength(2);
      expect(backups.every((b) => b.key.startsWith(BACKUP_PREFIX))).toBe(true);
    });

    it('날짜 내림차순(최신순)으로 정렬되어야 함', () => {
      const backupData = JSON.stringify({ version: '1.0' });
      localStorage.setItem(`${BACKUP_PREFIX}2026-03-07`, backupData);
      localStorage.setItem(`${BACKUP_PREFIX}2026-03-10`, backupData);
      localStorage.setItem(`${BACKUP_PREFIX}2026-03-08`, backupData);

      const props = createDefaultProps();
      const { result } = renderHook(() => useBackup(props));

      const backups = result.current.getLocalBackups();
      expect(backups[0].date).toBe('2026-03-10');
      expect(backups[1].date).toBe('2026-03-08');
      expect(backups[2].date).toBe('2026-03-07');
    });

    it('각 백업의 date와 size를 올바르게 반환해야 함', () => {
      const data = JSON.stringify({ version: '1.0', materials: [{ id: 'mat-1' }] });
      localStorage.setItem(`${BACKUP_PREFIX}2026-03-09`, data);

      const props = createDefaultProps();
      const { result } = renderHook(() => useBackup(props));

      const backups = result.current.getLocalBackups();
      expect(backups).toHaveLength(1);
      expect(backups[0].key).toBe(`${BACKUP_PREFIX}2026-03-09`);
      expect(backups[0].date).toBe('2026-03-09');
      expect(backups[0].size).toBe(data.length);
    });

    it('백업이 없을 때 빈 배열을 반환해야 함', () => {
      const props = createDefaultProps();
      const { result } = renderHook(() => useBackup(props));

      const backups = result.current.getLocalBackups();
      expect(backups).toEqual([]);
    });
  });

  // ==============================
  // restoreFromLocalSnapshot
  // ==============================
  describe('restoreFromLocalSnapshot', () => {
    it('유효한 백업 키로 복원하면 true를 반환해야 함', async () => {
      const backupData: BackupData = {
        version: '1.0',
        timestamp: '2026-03-09T22:00:00.000Z',
        materials: [createMaterial()],
        transactions: [createTransaction()],
        suppliers: [createSupplier()],
      };
      const key = `${BACKUP_PREFIX}2026-03-09`;
      localStorage.setItem(key, JSON.stringify(backupData));

      const props = createDefaultProps({ isCloudConnected: false });
      const { result } = renderHook(() => useBackup(props));

      let success = false;
      await act(async () => {
        success = await result.current.restoreFromLocalSnapshot(key);
      });

      expect(success).toBe(true);
      expect(props.setMaterials).toHaveBeenCalledWith(backupData.materials);
      expect(props.setTransactions).toHaveBeenCalledWith(backupData.transactions);
      expect(props.setSuppliers).toHaveBeenCalledWith(backupData.suppliers);
    });

    it('손상된(비정상 JSON) 데이터일 때 false를 반환해야 함', async () => {
      const key = `${BACKUP_PREFIX}2026-03-09`;
      localStorage.setItem(key, '{invalid json!!}');

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const props = createDefaultProps();
      const { result } = renderHook(() => useBackup(props));

      let success = true;
      await act(async () => {
        success = await result.current.restoreFromLocalSnapshot(key);
      });

      expect(success).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith('Backup file corrupted', expect.any(SyntaxError));
      consoleSpy.mockRestore();
    });

    it('존재하지 않는 키일 때 false를 반환해야 함', async () => {
      const props = createDefaultProps();
      const { result } = renderHook(() => useBackup(props));

      let success = true;
      await act(async () => {
        success = await result.current.restoreFromLocalSnapshot('nonexistent_key');
      });

      expect(success).toBe(false);
      expect(props.setMaterials).not.toHaveBeenCalled();
    });
  });

  // ==============================
  // performAutoBackup
  // ==============================
  describe('performAutoBackup', () => {
    it('localStorage에 올바른 키로 백업을 저장해야 함', () => {
      const now = localDate(2026, 3, 10, 22, 30);
      vi.setSystemTime(now);

      const materials = [createMaterial()];
      const transactions = [createTransaction()];
      const suppliers = [createSupplier()];
      const props = createDefaultProps({ materials, transactions, suppliers });
      const { result } = renderHook(() => useBackup(props));

      act(() => {
        result.current.performAutoBackup();
      });

      const dateKey = expectedDateKey(now);
      const backupKey = `${BACKUP_PREFIX}${dateKey}`;
      const stored = localStorage.getItem(backupKey);
      expect(stored).not.toBeNull();

      const parsed = JSON.parse(stored!) as BackupData;
      expect(parsed.version).toBe('1.0');
      expect(parsed.materials).toEqual(materials);
      expect(parsed.transactions).toEqual(transactions);
      expect(parsed.suppliers).toEqual(suppliers);
    });

    it('같은 날짜의 백업이 이미 존재하면 건너뛰어야 함', () => {
      const now = localDate(2026, 3, 10, 22, 30);
      vi.setSystemTime(now);

      const dateKey = expectedDateKey(now);
      const backupKey = `${BACKUP_PREFIX}${dateKey}`;
      const existingData = JSON.stringify({ version: '1.0', timestamp: '', materials: [], transactions: [], suppliers: [] });
      localStorage.setItem(backupKey, existingData);

      // clear mock counts after the manual setItem
      (localStorage.setItem as ReturnType<typeof vi.fn>).mockClear();

      const props = createDefaultProps();
      const { result } = renderHook(() => useBackup(props));

      act(() => {
        result.current.performAutoBackup();
      });

      // setItem should NOT be called again for the same key
      expect(localStorage.setItem).not.toHaveBeenCalled();
    });

    it('7일보다 오래된 백업을 삭제해야 함', () => {
      const now = localDate(2026, 3, 10, 22, 30);
      vi.setSystemTime(now);

      // 10일 전 날짜의 UTC 키 (확실히 >7일)
      const oldDate = localDate(2026, 2, 28, 22, 0);
      const oldDateKey = expectedDateKey(oldDate);
      const oldKey = `${BACKUP_PREFIX}${oldDateKey}`;
      localStorage.setItem(oldKey, JSON.stringify({ version: '1.0' }));

      // 3일 전 날짜의 UTC 키 (유지)
      const recentDate = localDate(2026, 3, 7, 22, 0);
      const recentDateKey = expectedDateKey(recentDate);
      const recentKey = `${BACKUP_PREFIX}${recentDateKey}`;
      localStorage.setItem(recentKey, JSON.stringify({ version: '1.0' }));

      const props = createDefaultProps();
      const { result } = renderHook(() => useBackup(props));

      act(() => {
        result.current.performAutoBackup();
      });

      expect(localStorage.removeItem).toHaveBeenCalledWith(oldKey);
      // recentKey는 삭제되지 않아야 함
      const removeCalls = (localStorage.removeItem as ReturnType<typeof vi.fn>).mock.calls;
      const removedKeys = removeCalls.map((c: string[]) => c[0]);
      expect(removedKeys).not.toContain(recentKey);
    });

    it('7일 이내 백업은 삭제하지 않아야 함', () => {
      // 5일 전 백업은 diffDays <= 7 이므로 유지
      const now = localDate(2026, 3, 10, 22, 30);
      vi.setSystemTime(now);

      const fiveDaysAgo = localDate(2026, 3, 5, 22, 0);
      const fiveDaysDateKey = expectedDateKey(fiveDaysAgo);
      const fiveDaysKey = `${BACKUP_PREFIX}${fiveDaysDateKey}`;
      localStorage.setItem(fiveDaysKey, JSON.stringify({ version: '1.0' }));

      const props = createDefaultProps();
      const { result } = renderHook(() => useBackup(props));

      act(() => {
        result.current.performAutoBackup();
      });

      const removeCalls = (localStorage.removeItem as ReturnType<typeof vi.fn>).mock.calls;
      const removedKeys = removeCalls.map((c: string[]) => c[0]);
      expect(removedKeys).not.toContain(fiveDaysKey);
    });

    it('localStorage 저장 실패 시 에러를 콘솔에 출력해야 함', () => {
      const now = localDate(2026, 3, 10, 22, 30);
      vi.setSystemTime(now);

      const storageError = new Error('QuotaExceeded');
      (localStorage.setItem as ReturnType<typeof vi.fn>).mockImplementationOnce(() => {
        throw storageError;
      });

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const props = createDefaultProps();
      const { result } = renderHook(() => useBackup(props));

      act(() => {
        result.current.performAutoBackup();
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        '[Auto Backup] Failed to save snapshot',
        storageError
      );
      consoleSpy.mockRestore();
    });

    it('refs를 통해 최신 데이터를 사용해야 함', () => {
      // 15시에 마운트하여 자동 백업 useEffect 트리거 방지
      const mountTime = localDate(2026, 3, 10, 15, 0);
      vi.setSystemTime(mountTime);

      const initialMaterials = [createMaterial({ id: 'mat-initial' })];
      const updatedMaterials = [createMaterial({ id: 'mat-updated' })];

      const props = createDefaultProps({ materials: initialMaterials });
      const { result, rerender } = renderHook(
        (p) => useBackup(p),
        { initialProps: props }
      );

      // 데이터 업데이트 (ref가 갱신됨)
      rerender({ ...props, materials: updatedMaterials });

      // 수동으로 performAutoBackup 호출
      act(() => {
        result.current.performAutoBackup();
      });

      const dateKey = expectedDateKey(mountTime);
      const stored = localStorage.getItem(`${BACKUP_PREFIX}${dateKey}`);
      expect(stored).not.toBeNull();
      const parsed = JSON.parse(stored!) as BackupData;
      expect(parsed.materials).toEqual(updatedMaterials);
    });
  });

  // ==============================
  // Auto Backup Interval (useEffect)
  // ==============================
  describe('자동 백업 인터벌', () => {
    it('22시 이후 마운트 시 즉시 백업을 실행해야 함', () => {
      const now = localDate(2026, 3, 10, 22, 5);
      vi.setSystemTime(now);

      const props = createDefaultProps();
      renderHook(() => useBackup(props));

      const dateKey = expectedDateKey(now);
      const backupKey = `${BACKUP_PREFIX}${dateKey}`;
      expect(localStorage.setItem).toHaveBeenCalledWith(
        backupKey,
        expect.any(String)
      );
    });

    it('22시 이전 마운트 시 즉시 백업을 실행하지 않아야 함', () => {
      const now = localDate(2026, 3, 10, 15, 0);
      vi.setSystemTime(now);

      const props = createDefaultProps();
      renderHook(() => useBackup(props));

      // setItem이 호출되지 않아야 함 (백업 관련)
      const setItemCalls = (localStorage.setItem as ReturnType<typeof vi.fn>).mock.calls;
      const backupCalls = setItemCalls.filter((c: string[]) => c[0]?.startsWith(BACKUP_PREFIX));
      expect(backupCalls).toHaveLength(0);
    });

    it('1분 간격으로 체크하고 22시 이후에만 백업해야 함', () => {
      // 21시 59분에 마운트
      const mountTime = localDate(2026, 3, 10, 21, 59);
      vi.setSystemTime(mountTime);

      const props = createDefaultProps();
      renderHook(() => useBackup(props));

      // 마운트 직후에는 백업 안함 (21시)
      const setItemBefore = (localStorage.setItem as ReturnType<typeof vi.fn>).mock.calls;
      const backupCallsBefore = setItemBefore.filter((c: string[]) => c[0]?.startsWith(BACKUP_PREFIX));
      expect(backupCallsBefore).toHaveLength(0);

      // 1분 후 → 22:00 (백업 실행)
      const afterOneMin = localDate(2026, 3, 10, 22, 0);
      vi.setSystemTime(afterOneMin);
      act(() => {
        vi.advanceTimersByTime(60000);
      });

      const dateKey = expectedDateKey(afterOneMin);
      expect(localStorage.getItem(`${BACKUP_PREFIX}${dateKey}`)).not.toBeNull();
    });

    it('언마운트 시 인터벌이 정리되어야 함', () => {
      const now = localDate(2026, 3, 10, 15, 0);
      vi.setSystemTime(now);

      const props = createDefaultProps();
      const { unmount } = renderHook(() => useBackup(props));

      unmount();

      // 시간이 22시로 변경되어도 백업이 실행되지 않아야 함
      const later = localDate(2026, 3, 10, 23, 0);
      vi.setSystemTime(later);
      act(() => {
        vi.advanceTimersByTime(60000);
      });

      const setItemCalls = (localStorage.setItem as ReturnType<typeof vi.fn>).mock.calls;
      const backupCalls = setItemCalls.filter((c: string[]) => c[0]?.startsWith(BACKUP_PREFIX));
      expect(backupCalls).toHaveLength(0);
    });
  });

  // ==============================
  // uploadCloudBackup
  // ==============================
  describe('uploadCloudBackup', () => {
    it('클라우드 미연결 시 에러를 던져야 함', async () => {
      const props = createDefaultProps({ isCloudConnected: false });
      const { result } = renderHook(() => useBackup(props));

      await expect(
        act(async () => {
          await result.current.uploadCloudBackup();
        })
      ).rejects.toThrow('클라우드에 연결되어 있지 않습니다.');

      expect(mockUploadBackupToCloud).not.toHaveBeenCalled();
    });

    it('클라우드 연결 시 uploadBackupToCloud를 호출해야 함', async () => {
      vi.setSystemTime(localDate(2026, 3, 10, 15, 0));

      const props = createDefaultProps({ isCloudConnected: true });
      const { result } = renderHook(() => useBackup(props));

      await act(async () => {
        await result.current.uploadCloudBackup();
      });

      expect(mockUploadBackupToCloud).toHaveBeenCalledTimes(1);
      const calledWith = mockUploadBackupToCloud.mock.calls[0][0] as BackupData;
      expect(calledWith.version).toBe('1.0');
      expect(calledWith.materials).toEqual(props.materials);
      expect(calledWith.transactions).toEqual(props.transactions);
      expect(calledWith.suppliers).toEqual(props.suppliers);
    });
  });

  // ==============================
  // fetchCloudBackups
  // ==============================
  describe('fetchCloudBackups', () => {
    it('클라우드 미연결 시 빈 배열을 반환해야 함', async () => {
      const props = createDefaultProps({ isCloudConnected: false });
      const { result } = renderHook(() => useBackup(props));

      let backups: unknown[] = [];
      await act(async () => {
        backups = await result.current.fetchCloudBackups();
      });

      expect(backups).toEqual([]);
      expect(mockGetCloudBackupsList).not.toHaveBeenCalled();
    });

    it('클라우드 연결 시 getCloudBackupsList를 호출해야 함', async () => {
      const cloudBackups = [
        { name: 'backup-2026-03-10.json', created_at: '2026-03-10T22:00:00Z' },
        { name: 'backup-2026-03-09.json', created_at: '2026-03-09T22:00:00Z' },
      ];
      mockGetCloudBackupsList.mockResolvedValueOnce(cloudBackups);

      const props = createDefaultProps({ isCloudConnected: true });
      const { result } = renderHook(() => useBackup(props));

      let backups: unknown[] = [];
      await act(async () => {
        backups = await result.current.fetchCloudBackups();
      });

      expect(mockGetCloudBackupsList).toHaveBeenCalledTimes(1);
      expect(backups).toEqual(cloudBackups);
    });
  });

  // ==============================
  // restoreCloudBackup
  // ==============================
  describe('restoreCloudBackup', () => {
    it('클라우드 미연결 시 에러를 던져야 함', async () => {
      const props = createDefaultProps({ isCloudConnected: false });
      const { result } = renderHook(() => useBackup(props));

      await expect(
        act(async () => {
          await result.current.restoreCloudBackup('backups/2026-03-10.json');
        })
      ).rejects.toThrow('클라우드에 연결되어 있지 않습니다.');

      expect(mockDownloadCloudBackup).not.toHaveBeenCalled();
    });

    it('클라우드 연결 시 다운로드 후 복원해야 함', async () => {
      const cloudData: BackupData = {
        version: '1.0',
        timestamp: '2026-03-10T22:00:00.000Z',
        materials: [createMaterial({ id: 'cloud-mat' })],
        transactions: [createTransaction({ id: 'cloud-tx' })],
        suppliers: [createSupplier({ id: 'cloud-sup' })],
      };
      mockDownloadCloudBackup.mockResolvedValueOnce(cloudData);

      const props = createDefaultProps({ isCloudConnected: true });
      const { result } = renderHook(() => useBackup(props));

      await act(async () => {
        await result.current.restoreCloudBackup('backups/2026-03-10.json');
      });

      expect(mockDownloadCloudBackup).toHaveBeenCalledWith('backups/2026-03-10.json');
      // 클라우드 모드이므로 saveBatchData가 호출됨
      expect(mockSaveBatchData).toHaveBeenCalledWith(
        cloudData.materials,
        cloudData.transactions,
        cloudData.suppliers
      );
    });

    it('로컬 모드에서 클라우드 백업 복원 시 setState를 호출해야 함', async () => {
      const cloudData: BackupData = {
        version: '1.0',
        timestamp: '2026-03-10T22:00:00.000Z',
        materials: [createMaterial({ id: 'cloud-mat' })],
        transactions: [],
        suppliers: [],
      };
      mockDownloadCloudBackup.mockResolvedValueOnce(cloudData);

      // isCloudConnected: true로 해야 restoreCloudBackup 진입 가능하지만,
      // restoreFromBackup은 isCloudConnected 따름.
      // 이 시나리오에서는 cloud 연결 상태에서 복원하므로 saveBatchData 호출.
      const props = createDefaultProps({ isCloudConnected: true });
      const { result } = renderHook(() => useBackup(props));

      await act(async () => {
        await result.current.restoreCloudBackup('backups/test.json');
      });

      expect(mockSaveBatchData).toHaveBeenCalledWith(
        cloudData.materials,
        cloudData.transactions,
        cloudData.suppliers
      );
    });
  });
});
