import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useImportData } from '@/hooks/inventory/useImportData';
import { Material, Transaction, Supplier, TransactionType, MaterialCategory } from '@/types';
import { ImportRow, ImportMode } from '@/components/import/types';

// Mock Supabase service
vi.mock('@/services/supabase', () => ({
  saveBatchData: vi.fn().mockResolvedValue(undefined),
  saveMaterialToCloud: vi.fn().mockResolvedValue(undefined),
}));

import * as SupabaseService from '@/services/supabase';

// ─── 헬퍼 ─────────────────────────────────────────────

/** 기본 ImportRow 생성 (필수 필드만 채움, 나머지는 오버라이드) */
function createImportRow(overrides: Partial<ImportRow> = {}): ImportRow {
  return {
    id: `row-${crypto.randomUUID()}`,
    date: '2025-01-15',
    type: TransactionType.INBOUND,
    materialId: '',
    quantity: 10,
    note: '',
    originalName: '테스트 자재',
    originalSpec: '100A',
    status: 'valid' as const,
    ...overrides,
  };
}

/** 기본 Material 생성 */
function createMaterial(overrides: Partial<Material> = {}): Material {
  return {
    id: 'mat-1',
    name: '기존 자재',
    spec: '50A',
    category: MaterialCategory.PIPE,
    quantity: 100,
    unit: 'ea',
    minStockLevel: 10,
    maxStockLevel: 500,
    location: '창고A',
    ...overrides,
  };
}

/** renderHook 래퍼: props 기본값 제공 */
function renderImportHook(overrides: {
  materials?: Material[];
  suppliers?: Supplier[];
  isCloudConnected?: boolean;
} = {}) {
  const setMaterials = vi.fn();
  const setTransactions = vi.fn();
  const setSuppliers = vi.fn();

  const props = {
    materials: overrides.materials ?? [],
    suppliers: overrides.suppliers ?? [],
    isCloudConnected: overrides.isCloudConnected ?? false,
    setMaterials,
    setTransactions,
    setSuppliers,
  };

  const hookResult = renderHook(() => useImportData(props));

  return { ...hookResult, setMaterials, setTransactions, setSuppliers, props };
}

// ─── 테스트 ───────────────────────────────────────────

describe('useImportData', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ========================================
  // 1. 거래처(supplier) 모드
  // ========================================
  describe('supplier 모드', () => {
    it('로컬 모드: 새 거래처를 setSuppliers로 추가한다', async () => {
      const { result, setSuppliers } = renderImportHook();

      const rows: ImportRow[] = [
        createImportRow({
          supplierName: '거래처A',
          supplierContact: '홍길동',
          supplierPhone: '010-1234-5678',
          supplierEmail: 'a@test.com',
          supplierAddress: '서울시 강남구',
          supplierRegNum: '123-45-67890',
        }),
        createImportRow({
          supplierName: '거래처B',
          supplierContact: '김철수',
          supplierPhone: '010-9999-8888',
          supplierEmail: 'b@test.com',
          supplierAddress: '부산시 해운대구',
          supplierRegNum: '987-65-43210',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'supplier', false);
      });

      expect(setSuppliers).toHaveBeenCalledTimes(1);
      // setSuppliers에 전달된 updater 함수를 실행해서 결과 확인
      const updater = setSuppliers.mock.calls[0][0];
      const newState = updater([]);
      expect(newState).toHaveLength(2);
      expect(newState[0].name).toBe('거래처A');
      expect(newState[0].contactPerson).toBe('홍길동');
      expect(newState[0].phone).toBe('010-1234-5678');
      expect(newState[0].email).toBe('a@test.com');
      expect(newState[0].address).toBe('서울시 강남구');
      expect(newState[0].registrationNumber).toBe('123-45-67890');
      expect(newState[0].id).toMatch(/^sup-imp-/);
      expect(newState[1].name).toBe('거래처B');
    });

    it('로컬 모드: 기존 거래처에 추가된다 (prev 보존)', async () => {
      const { result, setSuppliers } = renderImportHook();

      const rows: ImportRow[] = [
        createImportRow({ supplierName: '신규 거래처' }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'supplier', false);
      });

      const updater = setSuppliers.mock.calls[0][0];
      const existingSupplier: Supplier = {
        id: 'sup-existing',
        name: '기존 거래처',
        contactPerson: '',
        phone: '',
        email: '',
        address: '',
        registrationNumber: '',
      };
      const newState = updater([existingSupplier]);
      expect(newState).toHaveLength(2);
      expect(newState[0].id).toBe('sup-existing');
      expect(newState[1].name).toBe('신규 거래처');
    });

    it('클라우드 모드: saveBatchData를 호출한다', async () => {
      const { result, setSuppliers } = renderImportHook({ isCloudConnected: true });

      const rows: ImportRow[] = [
        createImportRow({
          supplierName: '클라우드 거래처',
          supplierContact: '이영희',
          supplierPhone: '010-0000-0000',
          supplierEmail: 'cloud@test.com',
          supplierAddress: '대전시',
          supplierRegNum: '111-22-33333',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'supplier', false);
      });

      expect(SupabaseService.saveBatchData).toHaveBeenCalledTimes(1);
      const call = vi.mocked(SupabaseService.saveBatchData).mock.calls[0];
      // saveBatchData(materials=[], transactions=[], suppliers=[...])
      expect(call[0]).toEqual([]); // materials
      expect(call[1]).toEqual([]); // transactions
      expect(call[2]).toHaveLength(1);
      expect(call[2]![0].name).toBe('클라우드 거래처');
      // 로컬 setter는 호출되지 않아야 함
      expect(setSuppliers).not.toHaveBeenCalled();
    });

    it('supplier 모드에서 setMaterials/setTransactions는 호출되지 않는다', async () => {
      const { result, setMaterials, setTransactions } = renderImportHook();

      await act(async () => {
        await result.current.importData(
          [createImportRow({ supplierName: 'X' })],
          'supplier',
          false,
        );
      });

      expect(setMaterials).not.toHaveBeenCalled();
      expect(setTransactions).not.toHaveBeenCalled();
    });
  });

  // ========================================
  // 2. 자재(material) 모드 - 신규 자재
  // ========================================
  describe('material 모드 - 신규 자재 생성', () => {
    it('isNewMaterial=true인 행에서 새 자재를 생성한다', async () => {
      const { result, setMaterials } = renderImportHook();

      const rows: ImportRow[] = [
        createImportRow({
          isNewMaterial: true,
          originalName: '새 파이프',
          originalSpec: '200A SCH40',
          newCategory: MaterialCategory.PIPE,
          newUnit: 'm',
          quantity: 50,
          targetLocation: '야적장',
          note: '신규 입고',
          minStock: 5,
          maxStock: 200,
          defaultSupplierId: 'sup-1',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'material', false);
      });

      expect(setMaterials).toHaveBeenCalledTimes(1);
      const updater = setMaterials.mock.calls[0][0];
      const newState = updater([]);
      expect(newState).toHaveLength(1);

      const mat = newState[0];
      expect(mat.id).toMatch(/^mat-imp-/);
      expect(mat.name).toBe('새 파이프');
      expect(mat.spec).toBe('200A SCH40');
      expect(mat.category).toBe(MaterialCategory.PIPE);
      expect(mat.unit).toBe('m');
      expect(mat.quantity).toBe(50); // material 모드에서는 row.quantity 사용
      expect(mat.location).toBe('야적장');
      expect(mat.note).toBe('신규 입고');
      expect(mat.minStockLevel).toBe(5);
      expect(mat.maxStockLevel).toBe(200);
      expect(mat.defaultSupplierId).toBe('sup-1');
    });

    it('카테고리/단위 미지정 시 기본값(OTHER, ea)을 사용한다', async () => {
      const { result, setMaterials } = renderImportHook();

      const rows: ImportRow[] = [
        createImportRow({
          isNewMaterial: true,
          originalName: '미분류 자재',
          originalSpec: '',
          // newCategory, newUnit 생략
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'material', false);
      });

      const updater = setMaterials.mock.calls[0][0];
      const mat = updater([])[0];
      expect(mat.category).toBe(MaterialCategory.OTHER);
      expect(mat.unit).toBe('ea');
    });

    it('클라우드 모드에서 신규 자재는 saveBatchData로 저장된다', async () => {
      const { result } = renderImportHook({ isCloudConnected: true });

      const rows: ImportRow[] = [
        createImportRow({
          isNewMaterial: true,
          originalName: '클라우드 자재',
          originalSpec: '150A',
          quantity: 30,
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'material', false);
      });

      expect(SupabaseService.saveBatchData).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ name: '클라우드 자재', quantity: 30 }),
        ]),
        [], // transactions 빈 배열
      );
    });
  });

  // ========================================
  // 3. 자재(material) 모드 - 업데이트 모드
  // ========================================
  describe('material 모드 - 업데이트(isUpdateMode)', () => {
    it('기존 자재의 속성을 업데이트한다', async () => {
      const existingMat = createMaterial({ id: 'mat-existing', quantity: 100 });
      const { result, setMaterials } = renderImportHook({ materials: [existingMat] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-existing',
          quantity: 200,
          targetLocation: '창고B',
          note: '수량 변경',
          defaultSupplierId: 'sup-2',
          minStock: 20,
          maxStock: 1000,
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'material', true);
      });

      expect(setMaterials).toHaveBeenCalledTimes(1);
      const updater = setMaterials.mock.calls[0][0];
      const newState = updater([existingMat]);

      expect(newState).toHaveLength(1);
      expect(newState[0].quantity).toBe(200);
      expect(newState[0].location).toBe('창고B');
      expect(newState[0].note).toBe('수량 변경');
      expect(newState[0].defaultSupplierId).toBe('sup-2');
      expect(newState[0].minStockLevel).toBe(20);
      expect(newState[0].maxStockLevel).toBe(1000);
    });

    it('isUpdateMode=false이면 기존 자재를 업데이트하지 않는다', async () => {
      const existingMat = createMaterial({ id: 'mat-existing', quantity: 100 });
      const { result, setMaterials } = renderImportHook({ materials: [existingMat] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-existing',
          quantity: 999,
          // isNewMaterial은 undefined (기본값)
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'material', false);
      });

      const updater = setMaterials.mock.calls[0][0];
      const newState = updater([existingMat]);
      // 업데이트가 되지 않으므로 기존 수량 유지
      expect(newState[0].quantity).toBe(100);
    });

    it('materialId가 없는 행은 업데이트를 건너뛴다', async () => {
      const { result, setMaterials } = renderImportHook();

      const rows: ImportRow[] = [
        createImportRow({
          materialId: '', // 빈 문자열
          quantity: 50,
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'material', true);
      });

      const updater = setMaterials.mock.calls[0][0];
      const newState = updater([]);
      // 업데이트 대상도, 신규 자재도 아니므로 빈 배열
      expect(newState).toHaveLength(0);
    });

    it('클라우드 모드에서 업데이트는 saveMaterialToCloud를 호출한다', async () => {
      const existingMat = createMaterial({ id: 'mat-cloud', quantity: 50 });
      const { result } = renderImportHook({
        isCloudConnected: true,
        materials: [existingMat],
      });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-cloud',
          quantity: 150,
          targetLocation: '2층',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'material', true);
      });

      expect(SupabaseService.saveMaterialToCloud).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'mat-cloud',
          quantity: 150,
          location: '2층',
        }),
      );
    });

    it('transaction 모드에서는 material 업데이트 로직이 실행되지 않는다', async () => {
      const existingMat = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result, setMaterials } = renderImportHook({ materials: [existingMat] });

      // isUpdateMode=true이지만 mode가 transaction이면 updates 객체가 비어야 함
      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 10,
          targetLocation: '현장',
          note: '출고 메모',
          type: TransactionType.OUTBOUND,
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', true);
      });

      // setMaterials는 호출되지만 updatedMaterialsMap은 비어있어야 함
      // (transaction 모드에서는 mode === 'material' 조건을 통과하지 못함)
      const updater = setMaterials.mock.calls[0][0];
      const newState = updater([existingMat]);
      // 출고로 인한 수량 감소만 발생, material update 로직은 아님
      expect(newState[0].quantity).toBe(90); // 100 - 10
    });
  });

  // ========================================
  // 4. 거래(transaction) 모드 - 그룹핑
  // ========================================
  describe('transaction 모드 - 그룹핑', () => {
    it('같은 date-type-note-location-supplier를 하나의 거래로 묶는다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const mat2 = createMaterial({ id: 'mat-2', quantity: 200 });
      const { result, setTransactions } = renderImportHook({ materials: [mat1, mat2] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 5,
          date: '2025-03-01',
          type: TransactionType.INBOUND,
          note: '일괄입고',
          targetLocation: '창고A',
          defaultSupplierId: 'sup-1',
        }),
        createImportRow({
          materialId: 'mat-2',
          quantity: 3,
          date: '2025-03-01',
          type: TransactionType.INBOUND,
          note: '일괄입고',
          targetLocation: '창고A',
          defaultSupplierId: 'sup-1',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const updater = setTransactions.mock.calls[0][0];
      const txs = updater([]);
      expect(txs).toHaveLength(1); // 두 행이 하나의 거래로 묶임
      expect(txs[0].items).toHaveLength(2);
      expect(txs[0].items[0]).toEqual({ materialId: 'mat-1', quantity: 5 });
      expect(txs[0].items[1]).toEqual({ materialId: 'mat-2', quantity: 3 });
      expect(txs[0].type).toBe(TransactionType.INBOUND);
      expect(txs[0].note).toBe('일괄입고');
    });

    it('다른 날짜/타입의 행은 별도의 거래로 분리된다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result, setTransactions } = renderImportHook({ materials: [mat1] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 10,
          date: '2025-03-01',
          type: TransactionType.INBOUND,
          note: 'A',
        }),
        createImportRow({
          materialId: 'mat-1',
          quantity: 5,
          date: '2025-03-02', // 다른 날짜
          type: TransactionType.INBOUND,
          note: 'A',
        }),
        createImportRow({
          materialId: 'mat-1',
          quantity: 7,
          date: '2025-03-01',
          type: TransactionType.OUTBOUND, // 다른 타입
          note: 'A',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const updater = setTransactions.mock.calls[0][0];
      const txs = updater([]);
      expect(txs).toHaveLength(3); // 각각 별도 거래
    });

    it('note가 비어있으면 "일괄 가져오기"가 기본 note로 사용된다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result, setTransactions } = renderImportHook({ materials: [mat1] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 10,
          date: '2025-06-01',
          type: TransactionType.INBOUND,
          note: '', // 빈 note
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const updater = setTransactions.mock.calls[0][0];
      const txs = updater([]);
      expect(txs[0].note).toBe('일괄 가져오기');
    });
  });

  // ========================================
  // 5. 거래 모드 - quantity <= 0 스킵
  // ========================================
  describe('transaction 모드 - quantity 필터링', () => {
    it('quantity <= 0인 행은 건너뛴다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result, setTransactions } = renderImportHook({ materials: [mat1] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 0, // 스킵
          date: '2025-01-01',
          type: TransactionType.INBOUND,
          note: 'skip',
        }),
        createImportRow({
          materialId: 'mat-1',
          quantity: -5, // 스킵
          date: '2025-01-01',
          type: TransactionType.INBOUND,
          note: 'skip-neg',
        }),
        createImportRow({
          materialId: 'mat-1',
          quantity: 10, // 유효
          date: '2025-01-01',
          type: TransactionType.INBOUND,
          note: 'valid',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const updater = setTransactions.mock.calls[0][0];
      const txs = updater([]);
      // quantity <= 0 두 행은 스킵, 유효한 1행만 거래 생성
      expect(txs).toHaveLength(1);
      expect(txs[0].items[0].quantity).toBe(10);
    });

    it('모든 행이 quantity <= 0이면 거래가 생성되지 않는다', async () => {
      const { result, setTransactions } = renderImportHook();

      const rows: ImportRow[] = [
        createImportRow({ materialId: 'mat-1', quantity: 0 }),
        createImportRow({ materialId: 'mat-2', quantity: -1 }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const updater = setTransactions.mock.calls[0][0];
      const txs = updater([]);
      expect(txs).toHaveLength(0);
    });
  });

  // ========================================
  // 6. 거래 모드 - ORDER 상태 & 수량 미변경
  // ========================================
  describe('transaction 모드 - ORDER(발주)', () => {
    it('ORDER 타입은 status가 PENDING으로 설정된다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result, setTransactions } = renderImportHook({ materials: [mat1] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 50,
          date: '2025-04-01',
          type: TransactionType.ORDER,
          note: '발주건',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const txUpdater = setTransactions.mock.calls[0][0];
      const txs = txUpdater([]);
      expect(txs[0].status).toBe('PENDING');
      expect(txs[0].type).toBe(TransactionType.ORDER);
    });

    it('ORDER 타입은 자재 수량을 변경하지 않는다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result, setMaterials } = renderImportHook({ materials: [mat1] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 50,
          date: '2025-04-01',
          type: TransactionType.ORDER,
          note: '발주건',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const updater = setMaterials.mock.calls[0][0];
      const newState = updater([mat1]);
      // ORDER는 수량에 영향 없음
      expect(newState[0].quantity).toBe(100);
    });

    it('ORDER가 아닌 타입은 status가 undefined이다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result, setTransactions } = renderImportHook({ materials: [mat1] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 10,
          date: '2025-04-01',
          type: TransactionType.INBOUND,
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const txUpdater = setTransactions.mock.calls[0][0];
      const txs = txUpdater([]);
      expect(txs[0].status).toBeUndefined();
    });
  });

  // ========================================
  // 7. 거래 모드 - INBOUND(입고) 수량 증가
  // ========================================
  describe('transaction 모드 - INBOUND(입고)', () => {
    it('로컬 모드: 입고 시 자재 수량이 증가한다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result, setMaterials } = renderImportHook({ materials: [mat1] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 25,
          date: '2025-05-01',
          type: TransactionType.INBOUND,
          note: '입고',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const updater = setMaterials.mock.calls[0][0];
      const newState = updater([mat1]);
      expect(newState[0].quantity).toBe(125); // 100 + 25
    });

    it('클라우드 모드: 입고 시 saveMaterialToCloud로 수량을 업데이트한다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result } = renderImportHook({
        isCloudConnected: true,
        materials: [mat1],
      });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 30,
          date: '2025-05-01',
          type: TransactionType.INBOUND,
          note: '클라우드 입고',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      // saveBatchData로 거래 저장
      expect(SupabaseService.saveBatchData).toHaveBeenCalledWith(
        [],
        expect.arrayContaining([
          expect.objectContaining({ type: TransactionType.INBOUND }),
        ]),
      );

      // saveMaterialToCloud로 수량 업데이트
      expect(SupabaseService.saveMaterialToCloud).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'mat-1',
          quantity: 130, // 100 + 30
        }),
      );
    });
  });

  // ========================================
  // 8. 거래 모드 - OUTBOUND(출고) 수량 감소
  // ========================================
  describe('transaction 모드 - OUTBOUND(출고)', () => {
    it('로컬 모드: 출고 시 자재 수량이 감소한다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result, setMaterials } = renderImportHook({ materials: [mat1] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 40,
          date: '2025-05-01',
          type: TransactionType.OUTBOUND,
          note: '출고',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const updater = setMaterials.mock.calls[0][0];
      const newState = updater([mat1]);
      expect(newState[0].quantity).toBe(60); // 100 - 40
    });

    it('클라우드 모드: 출고 시 saveMaterialToCloud로 수량을 업데이트한다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 200 });
      const { result } = renderImportHook({
        isCloudConnected: true,
        materials: [mat1],
      });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 50,
          date: '2025-05-01',
          type: TransactionType.OUTBOUND,
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      expect(SupabaseService.saveMaterialToCloud).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'mat-1',
          quantity: 150, // 200 - 50
        }),
      );
    });
  });

  // ========================================
  // 9. 거래 모드 - RETURN(반납) 수량 증가
  // ========================================
  describe('transaction 모드 - RETURN(반납)', () => {
    it('로컬 모드: 반납 시 자재 수량이 증가한다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 50 });
      const { result, setMaterials } = renderImportHook({ materials: [mat1] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 15,
          date: '2025-06-01',
          type: TransactionType.RETURN,
          note: '반납',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const updater = setMaterials.mock.calls[0][0];
      const newState = updater([mat1]);
      expect(newState[0].quantity).toBe(65); // 50 + 15
    });
  });

  // ========================================
  // 10. 거래 모드 - 복합 시나리오
  // ========================================
  describe('transaction 모드 - 복합 시나리오', () => {
    it('여러 자재에 대한 입고/출고가 동시에 처리된다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const mat2 = createMaterial({ id: 'mat-2', quantity: 200 });
      const { result, setMaterials, setTransactions } = renderImportHook({
        materials: [mat1, mat2],
      });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 20,
          date: '2025-07-01',
          type: TransactionType.INBOUND,
          note: '입고',
        }),
        createImportRow({
          materialId: 'mat-2',
          quantity: 30,
          date: '2025-07-01',
          type: TransactionType.OUTBOUND,
          note: '출고',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const matUpdater = setMaterials.mock.calls[0][0];
      const newMats = matUpdater([mat1, mat2]);
      expect(newMats[0].quantity).toBe(120); // mat-1: 100 + 20
      expect(newMats[1].quantity).toBe(170); // mat-2: 200 - 30

      const txUpdater = setTransactions.mock.calls[0][0];
      const txs = txUpdater([]);
      expect(txs).toHaveLength(2); // 서로 다른 type이므로 별도 거래
    });

    it('신규 자재 생성 + 거래가 동시에 처리된다', async () => {
      const { result, setMaterials, setTransactions } = renderImportHook();

      const rows: ImportRow[] = [
        createImportRow({
          isNewMaterial: true,
          originalName: '완전 신규 자재',
          originalSpec: '300A',
          quantity: 50,
          date: '2025-08-01',
          type: TransactionType.INBOUND,
          note: '신규 + 입고',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      // 자재가 생성되어야 함
      const matUpdater = setMaterials.mock.calls[0][0];
      const newMats = matUpdater([]);
      expect(newMats).toHaveLength(1);
      expect(newMats[0].name).toBe('완전 신규 자재');
      // transaction 모드에서 신규 자재의 초기 수량은 0
      // 그 후 입고로 +50
      expect(newMats[0].quantity).toBe(50); // 0 + 50

      // 거래도 생성되어야 함
      const txUpdater = setTransactions.mock.calls[0][0];
      const txs = txUpdater([]);
      expect(txs).toHaveLength(1);
      // 거래의 materialId가 신규 생성된 mat의 id와 일치해야 함
      expect(txs[0].items[0].materialId).toBe(newMats[0].id);
    });

    it('클라우드 모드: 신규 자재 + 거래 + 수량 업데이트 모두 처리된다', async () => {
      const existingMat = createMaterial({ id: 'mat-existing', quantity: 100 });
      const { result } = renderImportHook({
        isCloudConnected: true,
        materials: [existingMat],
      });

      const rows: ImportRow[] = [
        createImportRow({
          isNewMaterial: true,
          originalName: '클라우드 신규',
          originalSpec: '50A',
          quantity: 20,
          date: '2025-08-15',
          type: TransactionType.INBOUND,
          note: '신규입고',
        }),
        createImportRow({
          materialId: 'mat-existing',
          quantity: 10,
          date: '2025-08-15',
          type: TransactionType.OUTBOUND,
          note: '기존출고',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      // 1) saveBatchData - 신규 자재
      expect(SupabaseService.saveBatchData).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ name: '클라우드 신규' }),
        ]),
        [],
      );
      // 2) saveBatchData - 거래들
      expect(SupabaseService.saveBatchData).toHaveBeenCalledWith(
        [],
        expect.arrayContaining([
          expect.objectContaining({ type: TransactionType.INBOUND }),
          expect.objectContaining({ type: TransactionType.OUTBOUND }),
        ]),
      );
      // 3) saveMaterialToCloud - 수량 업데이트 (기존 자재: 100-10=90, 신규: 0+20=20)
      expect(SupabaseService.saveMaterialToCloud).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'mat-existing', quantity: 90 }),
      );
      // 신규 자재도 수량 업데이트 대상
      expect(SupabaseService.saveMaterialToCloud).toHaveBeenCalledWith(
        expect.objectContaining({ name: '클라우드 신규', quantity: 20 }),
      );
    });
  });

  // ========================================
  // 11. 거래 ID 형식 및 날짜 처리
  // ========================================
  describe('거래 생성 - ID 및 날짜', () => {
    it('거래 ID는 tx-imp- 접두사를 갖는다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result, setTransactions } = renderImportHook({ materials: [mat1] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 5,
          date: '2025-12-25',
          type: TransactionType.INBOUND,
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const txUpdater = setTransactions.mock.calls[0][0];
      const txs = txUpdater([]);
      expect(txs[0].id).toMatch(/^tx-imp-/);
    });

    it('날짜 문자열(YYYY-MM-DD)이 ISO 문자열로 변환된다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result, setTransactions } = renderImportHook({ materials: [mat1] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 5,
          date: '2025-07-04',
          type: TransactionType.INBOUND,
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const txUpdater = setTransactions.mock.calls[0][0];
      const txs = txUpdater([]);
      const dateObj = new Date(txs[0].date);
      expect(dateObj.getFullYear()).toBe(2025);
      expect(dateObj.getMonth()).toBe(6); // 0-indexed, July = 6
      expect(dateObj.getDate()).toBe(4);
    });
  });

  // ========================================
  // 12. 거래 모드 - supplierId / targetLocation 전달
  // ========================================
  describe('transaction 모드 - 메타데이터 전달', () => {
    it('supplierId와 targetLocation이 거래에 포함된다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result, setTransactions } = renderImportHook({ materials: [mat1] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 10,
          date: '2025-09-01',
          type: TransactionType.INBOUND,
          defaultSupplierId: 'sup-abc',
          targetLocation: '3층 창고',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const txUpdater = setTransactions.mock.calls[0][0];
      const txs = txUpdater([]);
      expect(txs[0].supplierId).toBe('sup-abc');
      expect(txs[0].targetLocation).toBe('3층 창고');
    });
  });

  // ========================================
  // 13. 클라우드 모드: 빈 배열일 때 saveBatchData 미호출
  // ========================================
  describe('클라우드 모드 - 빈 데이터 처리', () => {
    it('신규 자재가 없으면 자재 saveBatchData를 호출하지 않는다', async () => {
      const existingMat = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result } = renderImportHook({
        isCloudConnected: true,
        materials: [existingMat],
      });

      // 기존 자재 업데이트만 (신규 없음)
      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 200,
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'material', true);
      });

      // saveBatchData는 newMaterials가 비어있으므로 호출되지 않음
      // saveMaterialToCloud만 호출됨
      const batchCalls = vi.mocked(SupabaseService.saveBatchData).mock.calls;
      // material 모드에서는 saveBatchData(newMaterials, [])만 조건부 호출
      // newMaterials가 없으므로 호출 안 됨
      expect(batchCalls).toHaveLength(0);
      expect(SupabaseService.saveMaterialToCloud).toHaveBeenCalledTimes(1);
    });

    it('거래가 없으면 거래 saveBatchData를 호출하지 않는다', async () => {
      const { result } = renderImportHook({ isCloudConnected: true });

      // 모든 행의 quantity가 0이면 거래 생성 안 됨
      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 0,
          date: '2025-01-01',
          type: TransactionType.INBOUND,
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      // 거래 saveBatchData 호출 안 됨
      const batchCalls = vi.mocked(SupabaseService.saveBatchData).mock.calls;
      expect(batchCalls).toHaveLength(0);
    });
  });

  // ========================================
  // 14. 클라우드: ORDER는 수량 업데이트 제외
  // ========================================
  describe('클라우드 모드 - ORDER 수량 업데이트 제외', () => {
    it('ORDER 타입 거래는 클라우드에서도 자재 수량을 변경하지 않는다', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result } = renderImportHook({
        isCloudConnected: true,
        materials: [mat1],
      });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 50,
          date: '2025-10-01',
          type: TransactionType.ORDER,
          note: '발주',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      // saveBatchData로 거래는 저장되지만
      expect(SupabaseService.saveBatchData).toHaveBeenCalledWith(
        [],
        expect.arrayContaining([
          expect.objectContaining({ type: TransactionType.ORDER, status: 'PENDING' }),
        ]),
      );
      // saveMaterialToCloud로 수량 변경은 하지 않음
      expect(SupabaseService.saveMaterialToCloud).not.toHaveBeenCalled();
    });
  });

  // ========================================
  // 15. 여러 동일 자재에 대한 누적 수량 변경
  // ========================================
  describe('transaction 모드 - 동일 자재 누적 처리', () => {
    it('같은 자재에 대한 여러 거래의 수량이 누적 반영된다 (로컬)', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result, setMaterials } = renderImportHook({ materials: [mat1] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 20,
          date: '2025-11-01',
          type: TransactionType.INBOUND,
          note: '1차 입고',
        }),
        createImportRow({
          materialId: 'mat-1',
          quantity: 10,
          date: '2025-11-02',
          type: TransactionType.INBOUND,
          note: '2차 입고',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const updater = setMaterials.mock.calls[0][0];
      const newState = updater([mat1]);
      expect(newState[0].quantity).toBe(130); // 100 + 20 + 10
    });

    it('같은 자재 입고 + 출고 혼합 시 올바르게 계산된다 (로컬)', async () => {
      const mat1 = createMaterial({ id: 'mat-1', quantity: 100 });
      const { result, setMaterials } = renderImportHook({ materials: [mat1] });

      const rows: ImportRow[] = [
        createImportRow({
          materialId: 'mat-1',
          quantity: 50,
          date: '2025-11-01',
          type: TransactionType.INBOUND,
          note: '입고',
        }),
        createImportRow({
          materialId: 'mat-1',
          quantity: 30,
          date: '2025-11-01',
          type: TransactionType.OUTBOUND,
          note: '출고',
        }),
      ];

      await act(async () => {
        await result.current.importData(rows, 'transaction', false);
      });

      const updater = setMaterials.mock.calls[0][0];
      const newState = updater([mat1]);
      expect(newState[0].quantity).toBe(120); // 100 + 50 - 30
    });
  });
});
