import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useInventoryData } from '@/hooks/useInventoryData';
import { MaterialCategory, TransactionType } from '@/types';

// Mock Supabase service to prevent cloud connections
vi.mock('@/services/supabase', () => ({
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
}));

// Mock logger
vi.mock('@/utils/logger', () => ({
  logger: {
    log: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  },
}));

describe('useInventoryData', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    // Ensure no cloud credentials
    localStorage.removeItem('supabaseUrl');
    localStorage.removeItem('supabaseKey');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('초기화', () => {
    it('빈 상태로 초기화되어야 함', async () => {
      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toEqual([]);
        expect(result.current.transactions).toEqual([]);
        expect(result.current.suppliers).toEqual([]);
        expect(result.current.isCloudConnected).toBe(false);
      });
    });

    it('localStorage에서 데이터를 로드해야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test Pipe',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 100,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(1);
        expect(result.current.materials[0].name).toBe('Test Pipe');
      });
    });
  });

  describe('Material CRUD', () => {
    it('addMaterial: 새 자재를 추가해야 함', async () => {
      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      await act(async () => {
        await result.current.addMaterial({
          name: 'New Pipe',
          spec: 'DN50',
          category: MaterialCategory.PIPE,
          quantity: 50,
          unit: 'ea',
          minStockLevel: 5,
          maxStockLevel: 100,
        });
      });

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(1);
        expect(result.current.materials[0].name).toBe('New Pipe');
        expect(result.current.materials[0].id).toMatch(/^mat-/);
      });
    });

    it('updateMaterial: 자재를 수정해야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Old Name',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 100,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(1);
      });

      await act(async () => {
        await result.current.updateMaterial('mat-1', { name: 'New Name', quantity: 150 });
      });

      await waitFor(() => {
        expect(result.current.materials[0].name).toBe('New Name');
        expect(result.current.materials[0].quantity).toBe(150);
      });
    });

    it('deleteMaterial: 자재를 소프트 삭제해야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'To Delete',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 100,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(1);
      });

      await act(async () => {
        await result.current.deleteMaterial('mat-1');
      });

      await waitFor(() => {
        expect(result.current.materials[0].deletedAt).toBeTruthy();
      });
    });
  });

  describe('Transaction 처리', () => {
    it('입고(INBOUND) 시 재고가 증가해야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test Pipe',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 100,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(1);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '테스트 입고',
        });
      });

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
        expect(result.current.transactions[0].type).toBe(TransactionType.INBOUND);
        expect(result.current.materials[0].quantity).toBe(150);
      });
    });

    it('출고(OUTBOUND) 시 재고가 감소해야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test Pipe',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 100,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(1);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 30 }],
          note: '테스트 출고',
          projectName: '프로젝트A',
        });
      });

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
        expect(result.current.materials[0].quantity).toBe(70);
      });
    });

    it('발주(ORDER) 시 재고가 변경되지 않아야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test Pipe',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 100,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(1);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.ORDER,
          items: [{ materialId: 'mat-1', quantity: 200 }],
          note: '테스트 발주',
          supplierId: 'supplier-1',
          expectedDate: '2026-02-01',
        });
      });

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
        expect(result.current.transactions[0].status).toBe('PENDING');
        expect(result.current.materials[0].quantity).toBe(100); // 변경 없음
      });
    });

    it('반납(RETURN) 시 재고가 증가해야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test Pipe',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 50,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(1);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.RETURN,
          items: [{ materialId: 'mat-1', quantity: 20 }],
          note: '반납 테스트',
        });
      });

      await waitFor(() => {
        expect(result.current.materials[0].quantity).toBe(70);
      });
    });
  });

  describe('발주 입고 처리', () => {
    it('receiveOrder: 발주 입고 시 재고 증가 및 상태 변경', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test Pipe',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 0,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      const savedTransactions = [
        {
          id: 'order-1',
          date: new Date().toISOString(),
          type: TransactionType.ORDER,
          items: [{ materialId: 'mat-1', quantity: 100, receivedQuantity: 0 }],
          note: '발주 테스트',
          status: 'PENDING' as const,
          supplierId: 'sup-1',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      const order = result.current.transactions[0];

      await act(async () => {
        await result.current.receiveOrder(
          order,
          [{ materialId: 'mat-1', quantity: 100 }],
          '입고 처리'
        );
      });

      await waitFor(() => {
        // 입고 거래가 추가됨
        expect(result.current.transactions).toHaveLength(2);
        // 발주 상태가 COMPLETED로 변경
        const updatedOrder = result.current.transactions.find(t => t.id === 'order-1');
        expect(updatedOrder?.status).toBe('COMPLETED');
        // 재고 증가
        expect(result.current.materials[0].quantity).toBe(100);
      });
    });

    it('부분 입고 시 PARTIAL 상태로 변경', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test Pipe',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 0,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      const savedTransactions = [
        {
          id: 'order-1',
          date: new Date().toISOString(),
          type: TransactionType.ORDER,
          items: [{ materialId: 'mat-1', quantity: 100, receivedQuantity: 0 }],
          note: '발주 테스트',
          status: 'PENDING' as const,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      const order = result.current.transactions[0];

      await act(async () => {
        await result.current.receiveOrder(
          order,
          [{ materialId: 'mat-1', quantity: 50 }], // 절반만 입고
          '부분 입고'
        );
      });

      await waitFor(() => {
        const updatedOrder = result.current.transactions.find(t => t.id === 'order-1');
        expect(updatedOrder?.status).toBe('PARTIAL');
        expect(result.current.materials[0].quantity).toBe(50);
      });
    });
  });

  describe('재고 재계산', () => {
    it('recalculateAllStocks: 모든 거래를 기반으로 재고 재계산', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test Pipe',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 999, // 잘못된 수량
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      const savedTransactions = [
        {
          id: 'tx-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 100 }],
          note: '입고1',
        },
        {
          id: 'tx-2',
          date: '2026-01-02T10:00:00.000Z',
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 30 }],
          note: '출고1',
        },
        {
          id: 'tx-3',
          date: '2026-01-03T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '입고2',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(1);
        expect(result.current.transactions).toHaveLength(3);
      });

      await act(async () => {
        await result.current.recalculateAllStocks();
      });

      await waitFor(() => {
        // 100 - 30 + 50 = 120
        expect(result.current.materials[0].quantity).toBe(120);
      });
    });

    it('취소된 거래는 재고 계산에서 제외', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test Pipe',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 0,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      const savedTransactions = [
        {
          id: 'tx-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 100 }],
          note: '입고',
        },
        {
          id: 'tx-2',
          date: '2026-01-02T10:00:00.000Z',
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '취소된 출고',
          status: 'CANCELLED' as const,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(2);
      });

      await act(async () => {
        await result.current.recalculateAllStocks();
      });

      await waitFor(() => {
        // 취소된 출고는 무시 → 100
        expect(result.current.materials[0].quantity).toBe(100);
      });
    });
  });

  describe('Supplier CRUD', () => {
    it('addSupplier: 거래처 추가', async () => {
      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.suppliers).toEqual([]);
      });

      await act(async () => {
        await result.current.addSupplier({
          id: 'sup-new',
          name: '테스트 업체',
          contactPerson: '홍길동',
          phone: '010-1234-5678',
          email: 'test@example.com',
          address: '서울시 강남구',
          registrationNumber: '123-45-67890',
        });
      });

      await waitFor(() => {
        expect(result.current.suppliers).toHaveLength(1);
        expect(result.current.suppliers[0].name).toBe('테스트 업체');
      });
    });
  });

  describe('백업 및 복원', () => {
    it('generateBackupData: 백업 데이터 생성', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 100,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(1);
      });

      const backup = result.current.generateBackupData();

      expect(backup.version).toBe('1.0');
      expect(backup.timestamp).toBeTruthy();
      expect(backup.materials).toHaveLength(1);
      expect(backup.transactions).toEqual([]);
      expect(backup.suppliers).toEqual([]);
    });

    it('restoreFromBackup: 백업 복원', async () => {
      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toEqual([]);
      });

      const backupData = {
        version: '1.0',
        timestamp: new Date().toISOString(),
        materials: [
          {
            id: 'mat-backup',
            name: 'Restored',
            spec: 'DN25',
            category: MaterialCategory.PIPE,
            quantity: 50,
            unit: 'ea',
            minStockLevel: 5,
            maxStockLevel: 100,
          },
        ],
        transactions: [],
        suppliers: [],
      };

      await act(async () => {
        await result.current.restoreFromBackup(backupData);
      });

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(1);
        expect(result.current.materials[0].name).toBe('Restored');
      });
    });
  });

  describe('localStorage 동기화', () => {
    it('자재 변경 시 localStorage에 저장', async () => {
      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      await act(async () => {
        await result.current.addMaterial({
          name: 'Persist Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 100,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        });
      });

      await waitFor(() => {
        const stored = localStorage.getItem('pipeMaster_materials');
        expect(stored).toBeTruthy();
        const parsed = JSON.parse(stored!);
        expect(parsed).toHaveLength(1);
        expect(parsed[0].name).toBe('Persist Test');
      });
    });
  });
});
