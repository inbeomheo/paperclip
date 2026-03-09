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

  // ============================================================
  // 추가 테스트: 커버리지 확대
  // ============================================================

  describe('updateTransaction', () => {
    it('로컬 모드에서 거래를 수정해야 함', async () => {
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
      const savedTransactions = [
        {
          id: 'tx-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '원래 메모',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      await act(async () => {
        await result.current.updateTransaction('tx-1', { note: '수정된 메모' });
      });

      await waitFor(() => {
        expect(result.current.transactions[0].note).toBe('수정된 메모');
      });
    });

    it('발주 아이템 변경 시 상태가 자동 계산되어야 함 (PENDING)', async () => {
      const savedTransactions = [
        {
          id: 'order-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.ORDER,
          items: [{ materialId: 'mat-1', quantity: 100, receivedQuantity: 0 }],
          note: '발주',
          status: 'PARTIAL' as const,
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      // receivedQuantity가 0인 아이템으로 업데이트 → PENDING
      await act(async () => {
        await result.current.updateTransaction('order-1', {
          items: [{ materialId: 'mat-1', quantity: 100, receivedQuantity: 0 }],
        });
      });

      await waitFor(() => {
        const order = result.current.transactions.find(t => t.id === 'order-1');
        expect(order?.status).toBe('PENDING');
      });
    });

    it('발주 아이템 변경 시 상태가 COMPLETED로 계산되어야 함', async () => {
      const savedTransactions = [
        {
          id: 'order-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.ORDER,
          items: [{ materialId: 'mat-1', quantity: 100, receivedQuantity: 0 }],
          note: '발주',
          status: 'PENDING' as const,
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      // receivedQuantity >= quantity → COMPLETED
      await act(async () => {
        await result.current.updateTransaction('order-1', {
          items: [{ materialId: 'mat-1', quantity: 100, receivedQuantity: 100 }],
        });
      });

      await waitFor(() => {
        const order = result.current.transactions.find(t => t.id === 'order-1');
        expect(order?.status).toBe('COMPLETED');
      });
    });

    it('발주 아이템 변경 시 상태가 PARTIAL로 계산되어야 함', async () => {
      const savedTransactions = [
        {
          id: 'order-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.ORDER,
          items: [{ materialId: 'mat-1', quantity: 100, receivedQuantity: 0 }],
          note: '발주',
          status: 'PENDING' as const,
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      await act(async () => {
        await result.current.updateTransaction('order-1', {
          items: [{ materialId: 'mat-1', quantity: 100, receivedQuantity: 50 }],
        });
      });

      await waitFor(() => {
        const order = result.current.transactions.find(t => t.id === 'order-1');
        expect(order?.status).toBe('PARTIAL');
      });
    });

    it('존재하지 않는 거래 수정 시 아무 변화 없어야 함', async () => {
      const savedTransactions = [
        {
          id: 'tx-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '원래',
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      await act(async () => {
        await result.current.updateTransaction('nonexistent', { note: '변경' });
      });

      await waitFor(() => {
        expect(result.current.transactions[0].note).toBe('원래');
      });
    });

    it('attachmentUrls가 있으면 imageUrl과 metadata로 분리되어야 함', async () => {
      const savedTransactions = [
        {
          id: 'tx-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '테스트',
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      await act(async () => {
        await result.current.updateTransaction('tx-1', {
          attachmentUrls: ['img1.jpg', 'img2.jpg', 'img3.jpg'],
        });
      });

      await waitFor(() => {
        const tx = result.current.transactions[0];
        expect(tx.imageUrl).toBe('img1.jpg');
        expect(tx.metadata?.additionalImages).toEqual(['img2.jpg', 'img3.jpg']);
      });
    });
  });

  describe('batchDeleteTransactions', () => {
    it('여러 거래를 한 번에 소프트 삭제해야 함', async () => {
      const savedTransactions = [
        {
          id: 'tx-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '입고1',
        },
        {
          id: 'tx-2',
          date: '2026-01-02T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 30 }],
          note: '입고2',
        },
        {
          id: 'tx-3',
          date: '2026-01-03T10:00:00.000Z',
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 10 }],
          note: '출고1',
        },
      ];
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test Pipe',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 70, // 50+30-10
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(3);
      });

      await act(async () => {
        await result.current.batchDeleteTransactions(['tx-1', 'tx-2']);
      });

      await waitFor(() => {
        const tx1 = result.current.transactions.find(t => t.id === 'tx-1');
        const tx2 = result.current.transactions.find(t => t.id === 'tx-2');
        const tx3 = result.current.transactions.find(t => t.id === 'tx-3');
        expect(tx1?.deletedAt).toBeTruthy();
        expect(tx2?.deletedAt).toBeTruthy();
        expect(tx3?.deletedAt).toBeFalsy();
      });
    });

    it('삭제 시 재고 효과가 되돌려져야 함 (입고 삭제 → 재고 감소)', async () => {
      const savedTransactions = [
        {
          id: 'tx-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '입고',
        },
      ];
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
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
        expect(result.current.materials[0].quantity).toBe(50);
      });

      await act(async () => {
        await result.current.batchDeleteTransactions(['tx-1']);
      });

      await waitFor(() => {
        // 입고 50이 되돌려져서 재고 0
        expect(result.current.materials[0].quantity).toBe(0);
      });
    });

    it('삭제 시 출고 거래의 재고 효과 되돌림 (출고 삭제 → 재고 증가)', async () => {
      const savedTransactions = [
        {
          id: 'tx-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 30 }],
          note: '출고',
        },
      ];
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test Pipe',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 70,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      await act(async () => {
        await result.current.batchDeleteTransactions(['tx-1']);
      });

      await waitFor(() => {
        // 출고 30이 되돌려져서 재고 100
        expect(result.current.materials[0].quantity).toBe(100);
      });
    });

    it('발주(ORDER) 삭제 시 재고에 영향 없어야 함', async () => {
      const savedTransactions = [
        {
          id: 'order-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.ORDER,
          items: [{ materialId: 'mat-1', quantity: 100 }],
          note: '발주',
          status: 'PENDING' as const,
        },
      ];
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
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      await act(async () => {
        await result.current.batchDeleteTransactions(['order-1']);
      });

      await waitFor(() => {
        // 발주는 재고에 영향 없음
        expect(result.current.materials[0].quantity).toBe(50);
      });
    });
  });

  describe('cancelOrder', () => {
    it('발주를 CANCELLED 상태로 변경해야 함', async () => {
      const savedTransactions = [
        {
          id: 'order-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.ORDER,
          items: [{ materialId: 'mat-1', quantity: 100 }],
          note: '발주 테스트',
          status: 'PENDING' as const,
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      await act(async () => {
        await result.current.cancelOrder('order-1');
      });

      await waitFor(() => {
        const order = result.current.transactions.find(t => t.id === 'order-1');
        expect(order?.status).toBe('CANCELLED');
      });
    });

    it('PARTIAL 상태의 발주도 CANCELLED로 변경 가능해야 함', async () => {
      const savedTransactions = [
        {
          id: 'order-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.ORDER,
          items: [{ materialId: 'mat-1', quantity: 100, receivedQuantity: 30 }],
          note: '부분입고된 발주',
          status: 'PARTIAL' as const,
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
        expect(result.current.transactions[0].status).toBe('PARTIAL');
      });

      await act(async () => {
        await result.current.cancelOrder('order-1');
      });

      await waitFor(() => {
        expect(result.current.transactions[0].status).toBe('CANCELLED');
      });
    });
  });

  describe('revertInboundTransaction', () => {
    it('입고 취소 시 재고 감소 및 발주 상태 복원', async () => {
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
      const savedTransactions = [
        {
          id: 'order-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.ORDER,
          items: [{ materialId: 'mat-1', quantity: 100, receivedQuantity: 100 }],
          note: '발주',
          status: 'COMPLETED' as const,
        },
        {
          id: 'inbound-1',
          date: '2026-01-02T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 100 }],
          note: '입고',
          relatedTransactionId: 'order-1',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(2);
        expect(result.current.materials[0].quantity).toBe(100);
      });

      await act(async () => {
        await result.current.revertInboundTransaction('inbound-1');
      });

      await waitFor(() => {
        // 재고 100 → 0 (입고 100 되돌림)
        expect(result.current.materials[0].quantity).toBe(0);
        // 입고 거래가 소프트 삭제됨
        const inbound = result.current.transactions.find(t => t.id === 'inbound-1');
        expect(inbound?.deletedAt).toBeTruthy();
        // 발주 상태가 PENDING으로 복원
        const order = result.current.transactions.find(t => t.id === 'order-1');
        expect(order?.status).toBe('PENDING');
        // 발주의 receivedQuantity가 0으로 복원
        expect(order?.items[0].receivedQuantity).toBe(0);
      });
    });

    it('부분 입고 취소 시 발주 상태가 PENDING으로 복원', async () => {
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
      const savedTransactions = [
        {
          id: 'order-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.ORDER,
          items: [{ materialId: 'mat-1', quantity: 100, receivedQuantity: 50 }],
          note: '발주',
          status: 'PARTIAL' as const,
        },
        {
          id: 'inbound-1',
          date: '2026-01-02T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '부분 입고',
          relatedTransactionId: 'order-1',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(2);
      });

      await act(async () => {
        await result.current.revertInboundTransaction('inbound-1');
      });

      await waitFor(() => {
        expect(result.current.materials[0].quantity).toBe(0);
        const order = result.current.transactions.find(t => t.id === 'order-1');
        expect(order?.status).toBe('PENDING');
        expect(order?.items[0].receivedQuantity).toBe(0);
      });
    });

    it('입고가 아닌 거래를 취소하려 하면 에러가 발생해야 함', async () => {
      const savedTransactions = [
        {
          id: 'tx-outbound',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '출고',
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      await expect(
        act(async () => {
          await result.current.revertInboundTransaction('tx-outbound');
        })
      ).rejects.toThrow('유효하지 않은 입고 기록입니다.');
    });

    it('relatedTransactionId 없는 입고 거래 취소 시 에러 발생', async () => {
      const savedTransactions = [
        {
          id: 'inbound-no-rel',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '입고 (발주 연결 없음)',
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      await expect(
        act(async () => {
          await result.current.revertInboundTransaction('inbound-no-rel');
        })
      ).rejects.toThrow('유효하지 않은 입고 기록입니다.');
    });

    it('존재하지 않는 입고 거래 취소 시 에러 발생', async () => {
      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      await expect(
        act(async () => {
          await result.current.revertInboundTransaction('nonexistent');
        })
      ).rejects.toThrow('유효하지 않은 입고 기록입니다.');
    });
  });

  describe('batchUpdateMaterials', () => {
    it('여러 자재를 한 번에 업데이트해야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Pipe A',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 100,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
          location: '창고A',
        },
        {
          id: 'mat-2',
          name: 'Pipe B',
          spec: 'DN50',
          category: MaterialCategory.PIPE,
          quantity: 200,
          unit: 'ea',
          minStockLevel: 20,
          maxStockLevel: 300,
          location: '창고A',
        },
        {
          id: 'mat-3',
          name: 'Valve C',
          spec: 'DN100',
          category: MaterialCategory.VALVE,
          quantity: 30,
          unit: 'ea',
          minStockLevel: 5,
          maxStockLevel: 50,
          location: '창고A',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(3);
      });

      await act(async () => {
        await result.current.batchUpdateMaterials(['mat-1', 'mat-2'], { location: '창고B' });
      });

      await waitFor(() => {
        expect(result.current.materials.find(m => m.id === 'mat-1')?.location).toBe('창고B');
        expect(result.current.materials.find(m => m.id === 'mat-2')?.location).toBe('창고B');
        // mat-3는 변경되지 않음
        expect(result.current.materials.find(m => m.id === 'mat-3')?.location).toBe('창고A');
      });
    });
  });

  describe('recalculateAllStocks (복합 시나리오)', () => {
    it('여러 자재에 대한 재고 재계산', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Pipe A',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 999,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
        {
          id: 'mat-2',
          name: 'Pipe B',
          spec: 'DN50',
          category: MaterialCategory.PIPE,
          quantity: 888,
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
          items: [
            { materialId: 'mat-1', quantity: 100 },
            { materialId: 'mat-2', quantity: 200 },
          ],
          note: '입고',
        },
        {
          id: 'tx-2',
          date: '2026-01-02T10:00:00.000Z',
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 40 }],
          note: '출고',
        },
        {
          id: 'tx-3',
          date: '2026-01-03T10:00:00.000Z',
          type: TransactionType.RETURN,
          items: [{ materialId: 'mat-2', quantity: 15 }],
          note: '반납',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(2);
        expect(result.current.transactions).toHaveLength(3);
      });

      let count: number | undefined;
      await act(async () => {
        count = await result.current.recalculateAllStocks();
      });

      await waitFor(() => {
        // mat-1: 100 - 40 = 60
        expect(result.current.materials.find(m => m.id === 'mat-1')?.quantity).toBe(60);
        // mat-2: 200 + 15 = 215
        expect(result.current.materials.find(m => m.id === 'mat-2')?.quantity).toBe(215);
      });
      expect(count).toBe(2);
    });

    it('소프트 삭제된 거래는 재계산에서 제외', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 999,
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
          items: [{ materialId: 'mat-1', quantity: 80 }],
          note: '삭제된 출고',
          deletedAt: '2026-01-05T00:00:00.000Z',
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
        // 삭제된 출고 80은 무시 → 100
        expect(result.current.materials[0].quantity).toBe(100);
      });
    });

    it('발주(ORDER)는 재고 계산에 포함되지 않아야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 999,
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
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '입고',
        },
        {
          id: 'order-1',
          date: '2026-01-02T10:00:00.000Z',
          type: TransactionType.ORDER,
          items: [{ materialId: 'mat-1', quantity: 500 }],
          note: '발주 (재고에 영향 없음)',
          status: 'PENDING' as const,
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
        // 발주 500은 재고에 영향 없음 → 50
        expect(result.current.materials[0].quantity).toBe(50);
      });
    });
  });

  describe('restoreItem', () => {
    it('소프트 삭제된 자재를 복원해야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Deleted Pipe',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 100,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
          deletedAt: '2026-01-01T00:00:00.000Z',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(1);
        expect(result.current.materials[0].deletedAt).toBeTruthy();
      });

      await act(async () => {
        await result.current.restoreItem('material', 'mat-1');
      });

      await waitFor(() => {
        expect(result.current.materials[0].deletedAt).toBeNull();
      });
    });

    it('소프트 삭제된 거래를 복원해야 함', async () => {
      const savedTransactions = [
        {
          id: 'tx-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '삭제된 입고',
          deletedAt: '2026-01-05T00:00:00.000Z',
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
        expect(result.current.transactions[0].deletedAt).toBeTruthy();
      });

      await act(async () => {
        await result.current.restoreItem('transaction', 'tx-1');
      });

      await waitFor(() => {
        expect(result.current.transactions[0].deletedAt).toBeNull();
      });
    });

    it('소프트 삭제된 거래처를 복원해야 함', async () => {
      const savedSuppliers = [
        {
          id: 'sup-1',
          name: '삭제된 업체',
          contactPerson: '홍길동',
          phone: '010-1234-5678',
          email: 'test@test.com',
          address: '서울',
          registrationNumber: '123-45-67890',
          deletedAt: '2026-01-01T00:00:00.000Z',
        },
      ];
      localStorage.setItem('pipeMaster_suppliers', JSON.stringify(savedSuppliers));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.suppliers).toHaveLength(1);
        expect(result.current.suppliers[0].deletedAt).toBeTruthy();
      });

      await act(async () => {
        await result.current.restoreItem('supplier', 'sup-1');
      });

      await waitFor(() => {
        expect(result.current.suppliers[0].deletedAt).toBeNull();
      });
    });
  });

  describe('permanentDelete', () => {
    it('자재를 영구 삭제해야 함 (배열에서 완전 제거)', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'To Permanently Delete',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 100,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
          deletedAt: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 'mat-2',
          name: 'Keep This',
          spec: 'DN50',
          category: MaterialCategory.PIPE,
          quantity: 50,
          unit: 'ea',
          minStockLevel: 5,
          maxStockLevel: 100,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(2);
      });

      await act(async () => {
        await result.current.permanentDelete('material', 'mat-1');
      });

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(1);
        expect(result.current.materials[0].id).toBe('mat-2');
      });
    });

    it('거래를 영구 삭제해야 함', async () => {
      const savedTransactions = [
        {
          id: 'tx-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '삭제 대상',
          deletedAt: '2026-01-05T00:00:00.000Z',
        },
        {
          id: 'tx-2',
          date: '2026-01-02T10:00:00.000Z',
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 20 }],
          note: '유지',
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(2);
      });

      await act(async () => {
        await result.current.permanentDelete('transaction', 'tx-1');
      });

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
        expect(result.current.transactions[0].id).toBe('tx-2');
      });
    });

    it('거래처를 영구 삭제해야 함', async () => {
      const savedSuppliers = [
        {
          id: 'sup-1',
          name: '삭제 대상 업체',
          contactPerson: '홍길동',
          phone: '010-1234-5678',
          email: 'test@test.com',
          address: '서울',
          registrationNumber: '123-45-67890',
          deletedAt: '2026-01-01T00:00:00.000Z',
        },
      ];
      localStorage.setItem('pipeMaster_suppliers', JSON.stringify(savedSuppliers));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.suppliers).toHaveLength(1);
      });

      await act(async () => {
        await result.current.permanentDelete('supplier', 'sup-1');
      });

      await waitFor(() => {
        expect(result.current.suppliers).toHaveLength(0);
      });
    });
  });

  describe('generateBackupData (추가 시나리오)', () => {
    it('자재, 거래, 거래처를 모두 포함한 백업 데이터 생성', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Pipe A',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 100,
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
      ];
      const savedSuppliers = [
        {
          id: 'sup-1',
          name: '업체A',
          contactPerson: '홍길동',
          phone: '010-1234-5678',
          email: 'a@b.com',
          address: '서울',
          registrationNumber: '123-45-67890',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));
      localStorage.setItem('pipeMaster_suppliers', JSON.stringify(savedSuppliers));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(1);
        expect(result.current.transactions).toHaveLength(1);
        expect(result.current.suppliers).toHaveLength(1);
      });

      const backup = result.current.generateBackupData();

      expect(backup.version).toBe('1.0');
      expect(backup.timestamp).toBeTruthy();
      expect(backup.materials).toHaveLength(1);
      expect(backup.materials[0].name).toBe('Pipe A');
      expect(backup.transactions).toHaveLength(1);
      expect(backup.transactions[0].id).toBe('tx-1');
      expect(backup.suppliers).toHaveLength(1);
      expect(backup.suppliers[0].name).toBe('업체A');
    });
  });

  describe('로컬 모드 동작', () => {
    it('클라우드 미연결 시 isCloudConnected가 false', async () => {
      localStorage.removeItem('supabaseUrl');
      localStorage.removeItem('supabaseKey');

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });
    });

    it('로컬 모드에서 addTransaction 후 localStorage에 저장', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 0,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 25 }],
          note: '로컬 입고',
        });
      });

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
        expect(result.current.materials[0].quantity).toBe(25);
        // localStorage에도 저장되어야 함 (debounce 이후)
        const storedTx = localStorage.getItem('pipeMaster_transactions');
        expect(storedTx).toBeTruthy();
      });
    });

    it('로컬 모드에서 이동(TRANSFER) 시 위치만 변경되고 수량 불변', async () => {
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
          location: '창고A',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(1);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.TRANSFER,
          items: [{ materialId: 'mat-1', quantity: 100 }],
          note: '이동',
          targetLocation: '창고B',
        });
      });

      await waitFor(() => {
        expect(result.current.materials[0].quantity).toBe(100); // 수량 불변
        expect(result.current.materials[0].location).toBe('창고B'); // 위치 변경
      });
    });
  });

  describe('삭제된 데이터 필터링', () => {
    it('소프트 삭제된 자재는 deletedAt 필드를 가져야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Active',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 100,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
        {
          id: 'mat-2',
          name: 'Deleted',
          spec: 'DN50',
          category: MaterialCategory.PIPE,
          quantity: 50,
          unit: 'ea',
          minStockLevel: 5,
          maxStockLevel: 100,
          deletedAt: '2026-01-01T00:00:00.000Z',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(2);
        // 삭제된 것과 활성인 것 모두 배열에 존재 (UI에서 필터링)
        const active = result.current.materials.filter(m => !m.deletedAt);
        const deleted = result.current.materials.filter(m => m.deletedAt);
        expect(active).toHaveLength(1);
        expect(active[0].name).toBe('Active');
        expect(deleted).toHaveLength(1);
        expect(deleted[0].name).toBe('Deleted');
      });
    });

    it('소프트 삭제된 거래는 deletedAt 필드를 가져야 함', async () => {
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
      const savedTransactions = [
        {
          id: 'tx-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '활성 거래',
        },
        {
          id: 'tx-2',
          date: '2026-01-02T10:00:00.000Z',
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 20 }],
          note: '삭제된 거래',
          deletedAt: '2026-01-05T00:00:00.000Z',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(2);
        const active = result.current.transactions.filter(t => !t.deletedAt);
        const deleted = result.current.transactions.filter(t => t.deletedAt);
        expect(active).toHaveLength(1);
        expect(active[0].note).toBe('활성 거래');
        expect(deleted).toHaveLength(1);
        expect(deleted[0].note).toBe('삭제된 거래');
      });
    });
  });

  describe('deleteTransaction', () => {
    it('단일 거래를 소프트 삭제하고 재고를 되돌려야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 80,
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
          items: [{ materialId: 'mat-1', quantity: 80 }],
          note: '입고',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      await act(async () => {
        await result.current.deleteTransaction('tx-1');
      });

      await waitFor(() => {
        expect(result.current.transactions[0].deletedAt).toBeTruthy();
        // 입고 80 되돌림 → 재고 0
        expect(result.current.materials[0].quantity).toBe(0);
      });
    });
  });

  describe('Supplier CRUD (추가)', () => {
    it('updateSupplier: 거래처 정보 수정', async () => {
      const savedSuppliers = [
        {
          id: 'sup-1',
          name: '원래 업체',
          contactPerson: '홍길동',
          phone: '010-1234-5678',
          email: 'old@test.com',
          address: '서울',
          registrationNumber: '123-45-67890',
        },
      ];
      localStorage.setItem('pipeMaster_suppliers', JSON.stringify(savedSuppliers));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.suppliers).toHaveLength(1);
      });

      await act(async () => {
        await result.current.updateSupplier('sup-1', { name: '수정된 업체', email: 'new@test.com' });
      });

      await waitFor(() => {
        expect(result.current.suppliers[0].name).toBe('수정된 업체');
        expect(result.current.suppliers[0].email).toBe('new@test.com');
        // 변경하지 않은 필드는 유지
        expect(result.current.suppliers[0].phone).toBe('010-1234-5678');
      });
    });

    it('deleteSupplier: 거래처 소프트 삭제', async () => {
      const savedSuppliers = [
        {
          id: 'sup-1',
          name: '삭제 대상',
          contactPerson: '홍길동',
          phone: '010-1234-5678',
          email: 'test@test.com',
          address: '서울',
          registrationNumber: '123-45-67890',
        },
      ];
      localStorage.setItem('pipeMaster_suppliers', JSON.stringify(savedSuppliers));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.suppliers).toHaveLength(1);
      });

      await act(async () => {
        await result.current.deleteSupplier('sup-1');
      });

      await waitFor(() => {
        expect(result.current.suppliers[0].deletedAt).toBeTruthy();
      });
    });
  });

  describe('addTransaction (추가 시나리오)', () => {
    it('customDate가 YYYY-MM-DD 형식이면 현재 시간과 결합', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 0,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 10 }],
          note: '날짜 지정 입고',
          customDate: '2026-06-15',
        });
      });

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
        const txDate = result.current.transactions[0].date;
        // 날짜가 2026-06-15를 포함해야 함
        expect(txDate).toContain('2026');
        // ISO 형식이어야 함
        expect(new Date(txDate).toISOString()).toBeTruthy();
      });
    });

    it('출고 시 재고가 0 이하로 내려가지 않아야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 10,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials[0].quantity).toBe(10);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 100 }], // 재고보다 많은 출고
          note: '초과 출고',
        });
      });

      await waitFor(() => {
        // Math.max(0, 10-100) = 0
        expect(result.current.materials[0].quantity).toBe(0);
      });
    });
  });

  describe('normalizeTransactions (영문 enum 키 → 한글 값 변환)', () => {
    it('localStorage에서 영문 키(INBOUND)로 저장된 거래를 한글(입고)로 변환', async () => {
      const savedTransactions = [
        {
          id: 'tx-1',
          date: '2026-01-01T10:00:00.000Z',
          type: 'INBOUND', // 영문 키
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '영문키 테스트',
        },
        {
          id: 'tx-2',
          date: '2026-01-02T10:00:00.000Z',
          type: 'ORDER', // 영문 키
          items: [{ materialId: 'mat-1', quantity: 100 }],
          note: '영문 발주',
          status: 'PENDING',
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(2);
        // 영문 INBOUND → 한글 입고
        expect(result.current.transactions.find(t => t.id === 'tx-1')?.type).toBe(TransactionType.INBOUND);
        // 영문 ORDER → 한글 발주
        expect(result.current.transactions.find(t => t.id === 'tx-2')?.type).toBe(TransactionType.ORDER);
      });
    });
  });

  // ============================================================
  // 추가 커버리지 테스트: attachmentUrls, splitImagesForSave, uploadImage 등
  // ============================================================

  describe('addTransaction with attachmentUrls', () => {
    it('attachmentUrls가 제공되면 imageUrl은 첫 번째, metadata.additionalImages에 나머지', async () => {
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
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 10 }],
          note: 'attachmentUrls 테스트',
          attachmentUrls: ['img-a.jpg', 'img-b.jpg', 'img-c.jpg'],
        });
      });

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
        const tx = result.current.transactions[0];
        expect(tx.imageUrl).toBe('img-a.jpg');
        expect(tx.metadata?.additionalImages).toEqual(['img-b.jpg', 'img-c.jpg']);
      });
    });

    it('imageUrl과 attachmentUrls 둘 다 제공되면 imageUrl이 앞에 합쳐짐', async () => {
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
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 5 }],
          note: 'imageUrl + attachmentUrls',
          imageUrl: 'main-img.jpg',
          attachmentUrls: ['extra-1.jpg', 'extra-2.jpg'],
        });
      });

      await waitFor(() => {
        const tx = result.current.transactions[0];
        // imageUrl이 imagesToProcess 앞에 추가됨 → [main-img.jpg, extra-1.jpg, extra-2.jpg]
        expect(tx.imageUrl).toBe('main-img.jpg');
        expect(tx.metadata?.additionalImages).toEqual(['extra-1.jpg', 'extra-2.jpg']);
      });
    });

    it('imageUrl이 attachmentUrls에 이미 포함되어 있으면 중복 추가하지 않음', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 0,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 5 }],
          note: '중복 imageUrl',
          imageUrl: 'img-a.jpg',
          attachmentUrls: ['img-a.jpg', 'img-b.jpg'],
        });
      });

      await waitFor(() => {
        const tx = result.current.transactions[0];
        // imageUrl이 attachmentUrls에 이미 있으므로 중복 추가 안됨
        expect(tx.imageUrl).toBe('img-a.jpg');
        expect(tx.metadata?.additionalImages).toEqual(['img-b.jpg']);
      });
    });
  });

  describe('splitImagesForSave edge cases', () => {
    it('attachmentUrls가 빈 배열이면 imageUrl은 null, additionalImages는 빈 배열', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 0,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 5 }],
          note: '빈 attachmentUrls',
          attachmentUrls: [],
        });
      });

      await waitFor(() => {
        const tx = result.current.transactions[0];
        expect(tx.imageUrl).toBeNull();
        expect(tx.metadata?.additionalImages).toEqual([]);
      });
    });

    it('attachmentUrls가 이미지 1개면 imageUrl만 설정되고 additionalImages는 빈 배열', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 0,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 5 }],
          note: '단일 이미지',
          attachmentUrls: ['single-img.jpg'],
        });
      });

      await waitFor(() => {
        const tx = result.current.transactions[0];
        expect(tx.imageUrl).toBe('single-img.jpg');
        expect(tx.metadata?.additionalImages).toEqual([]);
      });
    });

    it('attachmentUrls 없이 imageUrl만 제공하면 imageUrl이 설정됨', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 0,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 5 }],
          note: 'imageUrl만',
          imageUrl: 'only-main.jpg',
        });
      });

      await waitFor(() => {
        const tx = result.current.transactions[0];
        expect(tx.imageUrl).toBe('only-main.jpg');
        expect(tx.metadata?.additionalImages).toEqual([]);
      });
    });

    it('imageUrl도 attachmentUrls도 없으면 imageUrl은 null', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 0,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 5 }],
          note: '이미지 없음',
        });
      });

      await waitFor(() => {
        const tx = result.current.transactions[0];
        expect(tx.imageUrl).toBeNull();
        expect(tx.metadata?.additionalImages).toEqual([]);
      });
    });
  });

  describe('uploadImage (로컬 모드)', () => {
    const OriginalFileReader = globalThis.FileReader;

    afterEach(() => {
      // FileReader mock이 다른 테스트에 영향을 주지 않도록 항상 복원
      globalThis.FileReader = OriginalFileReader;
    });

    it('로컬 모드에서 FileReader.readAsDataURL로 data URL을 반환해야 함', async () => {
      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      const mockDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';
      let capturedReadAsDataURL: ReturnType<typeof vi.fn> | undefined;
      globalThis.FileReader = class MockFileReader {
        onload: (() => void) | null = null;
        onerror: ((err: unknown) => void) | null = null;
        result: string | null = mockDataUrl;
        readAsDataURL = vi.fn(() => {
          capturedReadAsDataURL = this.readAsDataURL;
          setTimeout(() => { if (this.onload) this.onload(); }, 0);
        });
      } as unknown as typeof FileReader;

      const testFile = new File(['test'], 'test.png', { type: 'image/png' });

      let uploadResult: string | undefined;
      await act(async () => {
        uploadResult = await result.current.uploadImage(testFile);
      });

      expect(uploadResult).toBe(mockDataUrl);
      expect(capturedReadAsDataURL).toHaveBeenCalledWith(testFile);
    });

    it('FileReader 에러 시 reject되어야 함', async () => {
      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      const mockError = new Error('FileReader failed');
      globalThis.FileReader = class MockFileReader {
        onload: (() => void) | null = null;
        onerror: ((err: unknown) => void) | null = null;
        result: string | null = null;
        readAsDataURL = vi.fn(() => {
          setTimeout(() => { if (this.onerror) this.onerror(mockError); }, 0);
        });
      } as unknown as typeof FileReader;

      const testFile = new File(['test'], 'test.png', { type: 'image/png' });

      let caughtError: unknown;
      await act(async () => {
        try {
          await result.current.uploadImage(testFile);
        } catch (e) {
          caughtError = e;
        }
      });

      expect(caughtError).toBeInstanceOf(Error);
      expect((caughtError as Error).message).toBe('FileReader failed');
    });
  });

  describe('deleteTransaction for OUTBOUND', () => {
    it('출고 거래 삭제 시 재고가 원래대로 증가해야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test Pipe',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 70,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      const savedTransactions = [
        {
          id: 'tx-out-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 30 }],
          note: '출고',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
        expect(result.current.materials[0].quantity).toBe(70);
      });

      await act(async () => {
        await result.current.deleteTransaction('tx-out-1');
      });

      await waitFor(() => {
        // 출고 30 되돌림 → 70 + 30 = 100
        expect(result.current.materials[0].quantity).toBe(100);
        expect(result.current.transactions[0].deletedAt).toBeTruthy();
      });
    });
  });

  describe('Multiple items in a single transaction', () => {
    it('3개 이상의 아이템이 포함된 입고 거래가 각각 재고에 반영되어야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Pipe A',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 10,
          unit: 'ea',
          minStockLevel: 5,
          maxStockLevel: 100,
        },
        {
          id: 'mat-2',
          name: 'Pipe B',
          spec: 'DN50',
          category: MaterialCategory.PIPE,
          quantity: 20,
          unit: 'ea',
          minStockLevel: 5,
          maxStockLevel: 100,
        },
        {
          id: 'mat-3',
          name: 'Valve C',
          spec: 'DN100',
          category: MaterialCategory.VALVE,
          quantity: 30,
          unit: 'ea',
          minStockLevel: 5,
          maxStockLevel: 100,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(3);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.INBOUND,
          items: [
            { materialId: 'mat-1', quantity: 5 },
            { materialId: 'mat-2', quantity: 15 },
            { materialId: 'mat-3', quantity: 25 },
          ],
          note: '다중 아이템 입고',
        });
      });

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
        expect(result.current.transactions[0].items).toHaveLength(3);
        expect(result.current.materials.find(m => m.id === 'mat-1')?.quantity).toBe(15);
        expect(result.current.materials.find(m => m.id === 'mat-2')?.quantity).toBe(35);
        expect(result.current.materials.find(m => m.id === 'mat-3')?.quantity).toBe(55);
      });
    });

    it('3개 아이템 출고 시 각각 재고 감소', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Pipe A',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 100,
          unit: 'ea',
          minStockLevel: 5,
          maxStockLevel: 200,
        },
        {
          id: 'mat-2',
          name: 'Pipe B',
          spec: 'DN50',
          category: MaterialCategory.PIPE,
          quantity: 200,
          unit: 'ea',
          minStockLevel: 5,
          maxStockLevel: 300,
        },
        {
          id: 'mat-3',
          name: 'Valve C',
          spec: 'DN100',
          category: MaterialCategory.VALVE,
          quantity: 50,
          unit: 'ea',
          minStockLevel: 5,
          maxStockLevel: 100,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(3);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.OUTBOUND,
          items: [
            { materialId: 'mat-1', quantity: 10 },
            { materialId: 'mat-2', quantity: 50 },
            { materialId: 'mat-3', quantity: 20 },
          ],
          note: '다중 아이템 출고',
          projectName: '프로젝트X',
        });
      });

      await waitFor(() => {
        expect(result.current.materials.find(m => m.id === 'mat-1')?.quantity).toBe(90);
        expect(result.current.materials.find(m => m.id === 'mat-2')?.quantity).toBe(150);
        expect(result.current.materials.find(m => m.id === 'mat-3')?.quantity).toBe(30);
      });
    });

    it('같은 자재가 한 거래에서 여러 번 나오면 누적 적용', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Pipe A',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 100,
          unit: 'ea',
          minStockLevel: 5,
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
          items: [
            { materialId: 'mat-1', quantity: 10 },
            { materialId: 'mat-1', quantity: 20 },
            { materialId: 'mat-1', quantity: 30 },
          ],
          note: '같은 자재 다중 입고',
        });
      });

      await waitFor(() => {
        // 100 + 10 + 20 + 30 = 160
        expect(result.current.materials[0].quantity).toBe(160);
      });
    });
  });

  describe('addTransaction with TRANSFER type', () => {
    it('TRANSFER 시 수량 불변, 위치만 변경 (여러 자재)', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Pipe A',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 50,
          unit: 'ea',
          minStockLevel: 5,
          maxStockLevel: 100,
          location: '1층 창고',
        },
        {
          id: 'mat-2',
          name: 'Pipe B',
          spec: 'DN50',
          category: MaterialCategory.PIPE,
          quantity: 80,
          unit: 'ea',
          minStockLevel: 5,
          maxStockLevel: 100,
          location: '1층 창고',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.materials).toHaveLength(2);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.TRANSFER,
          items: [
            { materialId: 'mat-1', quantity: 50 },
            { materialId: 'mat-2', quantity: 80 },
          ],
          note: '다중 자재 이동',
          targetLocation: '2층 창고',
        });
      });

      await waitFor(() => {
        // 수량 불변
        expect(result.current.materials.find(m => m.id === 'mat-1')?.quantity).toBe(50);
        expect(result.current.materials.find(m => m.id === 'mat-2')?.quantity).toBe(80);
        // 위치 변경
        expect(result.current.materials.find(m => m.id === 'mat-1')?.location).toBe('2층 창고');
        expect(result.current.materials.find(m => m.id === 'mat-2')?.location).toBe('2층 창고');
      });
    });

    it('TRANSFER 거래의 status는 undefined (PENDING이 아님)', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 10,
          unit: 'ea',
          minStockLevel: 5,
          maxStockLevel: 100,
          location: 'A',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.TRANSFER,
          items: [{ materialId: 'mat-1', quantity: 10 }],
          note: 'TRANSFER status check',
          targetLocation: 'B',
        });
      });

      await waitFor(() => {
        const tx = result.current.transactions[0];
        expect(tx.type).toBe(TransactionType.TRANSFER);
        // TRANSFER는 ORDER가 아니므로 status가 undefined
        expect(tx.status).toBeUndefined();
      });
    });
  });

  describe('updateTransaction with attachmentUrls', () => {
    it('attachmentUrls 업데이트 시 imageUrl과 metadata로 분리되어야 함', async () => {
      const savedTransactions = [
        {
          id: 'tx-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '원래 거래',
          imageUrl: 'old-img.jpg',
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      await act(async () => {
        await result.current.updateTransaction('tx-1', {
          attachmentUrls: ['new-1.jpg', 'new-2.jpg', 'new-3.jpg', 'new-4.jpg'],
        });
      });

      await waitFor(() => {
        const tx = result.current.transactions[0];
        expect(tx.imageUrl).toBe('new-1.jpg');
        expect(tx.metadata?.additionalImages).toEqual(['new-2.jpg', 'new-3.jpg', 'new-4.jpg']);
      });
    });

    it('빈 attachmentUrls로 업데이트 시 imageUrl은 null, additionalImages는 빈 배열', async () => {
      const savedTransactions = [
        {
          id: 'tx-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '이미지 있던 거래',
          imageUrl: 'old-img.jpg',
          metadata: { additionalImages: ['extra-1.jpg', 'extra-2.jpg'] },
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      await act(async () => {
        await result.current.updateTransaction('tx-1', {
          attachmentUrls: [],
        });
      });

      await waitFor(() => {
        const tx = result.current.transactions[0];
        expect(tx.imageUrl).toBeNull();
        expect(tx.metadata?.additionalImages).toEqual([]);
      });
    });

    it('attachmentUrls 1개로 업데이트 시 imageUrl만 설정, additionalImages는 빈 배열', async () => {
      const savedTransactions = [
        {
          id: 'tx-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '테스트',
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      await act(async () => {
        await result.current.updateTransaction('tx-1', {
          attachmentUrls: ['single.jpg'],
        });
      });

      await waitFor(() => {
        const tx = result.current.transactions[0];
        expect(tx.imageUrl).toBe('single.jpg');
        expect(tx.metadata?.additionalImages).toEqual([]);
      });
    });

    it('발주(ORDER) 거래에 attachmentUrls와 items를 동시 업데이트', async () => {
      const savedTransactions = [
        {
          id: 'order-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.ORDER,
          items: [{ materialId: 'mat-1', quantity: 100, receivedQuantity: 50 }],
          note: '발주',
          status: 'PARTIAL' as const,
        },
      ];
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      await act(async () => {
        await result.current.updateTransaction('order-1', {
          items: [{ materialId: 'mat-1', quantity: 100, receivedQuantity: 100 }],
          attachmentUrls: ['doc-a.pdf', 'doc-b.pdf'],
        });
      });

      await waitFor(() => {
        const order = result.current.transactions[0];
        expect(order.status).toBe('COMPLETED');
        expect(order.imageUrl).toBe('doc-a.pdf');
        expect(order.metadata?.additionalImages).toEqual(['doc-b.pdf']);
      });
    });
  });

  describe('addTransaction date handling', () => {
    it('customDate가 ISO 형식(YYYY-MM-DDTHH:mm:ss)이면 그대로 사용', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 0,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      const isoDate = '2026-03-15T14:30:00.000Z';
      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 10 }],
          note: 'ISO 날짜',
          customDate: isoDate,
        });
      });

      await waitFor(() => {
        // ISO 형식은 YYYY-MM-DD 패턴에 매칭되지 않으므로 그대로 사용
        expect(result.current.transactions[0].date).toBe(isoDate);
      });
    });

    it('customDate가 없으면 현재 시간의 ISO 문자열 사용', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 0,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      const beforeTime = new Date().toISOString();
      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 10 }],
          note: '날짜 미지정',
        });
      });

      await waitFor(() => {
        const txDate = result.current.transactions[0].date;
        expect(new Date(txDate).toISOString()).toBe(txDate);
        // 현재 시점 근처여야 함
        expect(new Date(txDate).getTime()).toBeGreaterThanOrEqual(new Date(beforeTime).getTime() - 1000);
      });
    });
  });

  describe('deleteTransaction (RETURN 거래)', () => {
    it('반납 거래 삭제 시 재고 감소 (반납 효과 되돌림)', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test Pipe',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 70,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      const savedTransactions = [
        {
          id: 'tx-ret-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.RETURN,
          items: [{ materialId: 'mat-1', quantity: 20 }],
          note: '반납',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
        expect(result.current.materials[0].quantity).toBe(70);
      });

      await act(async () => {
        await result.current.deleteTransaction('tx-ret-1');
      });

      await waitFor(() => {
        // 반납 20 되돌림 → 70 - 20 = 50
        expect(result.current.materials[0].quantity).toBe(50);
        expect(result.current.transactions[0].deletedAt).toBeTruthy();
      });
    });
  });

  describe('batchDeleteTransactions (혼합 거래)', () => {
    it('입고+출고+반납을 한 번에 삭제 시 재고가 올바르게 되돌려져야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 140, // 100 입고 - 30 출고 + 20 반납 + 50 입고 = 140
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      const savedTransactions = [
        {
          id: 'tx-in-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 100 }],
          note: '입고 1',
        },
        {
          id: 'tx-out-1',
          date: '2026-01-02T10:00:00.000Z',
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 30 }],
          note: '출고 1',
        },
        {
          id: 'tx-ret-1',
          date: '2026-01-03T10:00:00.000Z',
          type: TransactionType.RETURN,
          items: [{ materialId: 'mat-1', quantity: 20 }],
          note: '반납 1',
        },
        {
          id: 'tx-in-2',
          date: '2026-01-04T10:00:00.000Z',
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '입고 2',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(4);
      });

      // 입고1(100), 출고1(30), 반납1(20)을 삭제
      await act(async () => {
        await result.current.batchDeleteTransactions(['tx-in-1', 'tx-out-1', 'tx-ret-1']);
      });

      await waitFor(() => {
        // 되돌림: 입고100 제거(-100), 출고30 제거(+30), 반납20 제거(-20)
        // 140 - 100 + 30 - 20 = 50
        expect(result.current.materials[0].quantity).toBe(50);
        expect(result.current.transactions.find(t => t.id === 'tx-in-1')?.deletedAt).toBeTruthy();
        expect(result.current.transactions.find(t => t.id === 'tx-out-1')?.deletedAt).toBeTruthy();
        expect(result.current.transactions.find(t => t.id === 'tx-ret-1')?.deletedAt).toBeTruthy();
        expect(result.current.transactions.find(t => t.id === 'tx-in-2')?.deletedAt).toBeFalsy();
      });
    });

    it('TRANSFER 거래 삭제 시 재고에 영향 없어야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 50,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
          location: '창고B',
        },
      ];
      const savedTransactions = [
        {
          id: 'tx-transfer-1',
          date: '2026-01-01T10:00:00.000Z',
          type: TransactionType.TRANSFER,
          items: [{ materialId: 'mat-1', quantity: 50 }],
          note: '이동',
          targetLocation: '창고B',
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));
      localStorage.setItem('pipeMaster_transactions', JSON.stringify(savedTransactions));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.transactions).toHaveLength(1);
      });

      await act(async () => {
        await result.current.batchDeleteTransactions(['tx-transfer-1']);
      });

      await waitFor(() => {
        // TRANSFER는 reverseStockEffects에서 제외됨 → 재고 불변
        expect(result.current.materials[0].quantity).toBe(50);
        expect(result.current.transactions[0].deletedAt).toBeTruthy();
      });
    });
  });

  describe('addTransaction with documentUrl', () => {
    it('documentUrl이 제공되면 거래에 포함되어야 함', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 0,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 10 }],
          note: '문서 포함 입고',
          documentUrl: 'https://example.com/doc.pdf',
        });
      });

      await waitFor(() => {
        const tx = result.current.transactions[0];
        expect(tx.documentUrl).toBe('https://example.com/doc.pdf');
      });
    });

    it('documentUrl이 없으면 null로 설정', async () => {
      const savedMaterials = [
        {
          id: 'mat-1',
          name: 'Test',
          spec: 'DN25',
          category: MaterialCategory.PIPE,
          quantity: 0,
          unit: 'ea',
          minStockLevel: 10,
          maxStockLevel: 200,
        },
      ];
      localStorage.setItem('pipeMaster_materials', JSON.stringify(savedMaterials));

      const { result } = renderHook(() => useInventoryData());

      await waitFor(() => {
        expect(result.current.isCloudConnected).toBe(false);
      });

      await act(async () => {
        await result.current.addTransaction({
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 10 }],
          note: '문서 없음',
        });
      });

      await waitFor(() => {
        const tx = result.current.transactions[0];
        expect(tx.documentUrl).toBeNull();
      });
    });
  });
});
