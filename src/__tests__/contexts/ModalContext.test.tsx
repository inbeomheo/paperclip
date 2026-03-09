import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React, { ReactNode } from 'react';
import {
  ModalProvider,
  useModal,
  useSpecificModal,
  useTransactionModal,
  useMaterialHistoryModal,
  useOrderReceiveModal,
  type ModalType,
  type TransactionModalData,
  type MaterialHistoryModalData,
  type OrderReceiveModalData,
} from '@/contexts/ModalContext';
import { TransactionType, MaterialCategory } from '@/types';
import type { Material, Transaction } from '@/types';

// --- 테스트 헬퍼 ---

const wrapper = ({ children }: { children: ReactNode }) => (
  <ModalProvider>{children}</ModalProvider>
);

/** 테스트용 Material 모킹 데이터 */
const mockMaterial: Material = {
  id: 'mat-1',
  name: '탄소강 파이프',
  spec: 'DN50 Sch40',
  category: MaterialCategory.PIPE,
  quantity: 100,
  unit: 'EA',
  minStockLevel: 10,
  maxStockLevel: 500,
  location: 'A-1',
  note: '테스트용',
};

/** 테스트용 Transaction 모킹 데이터 */
const mockTransaction: Transaction = {
  id: 'txn-1',
  date: '2025-12-01',
  type: TransactionType.ORDER,
  items: [{ materialId: 'mat-1', quantity: 50 }],
  note: '발주 테스트',
  status: 'PENDING',
  supplierId: 'sup-1',
};

const mockInboundTransaction: Transaction = {
  id: 'txn-2',
  date: '2025-12-05',
  type: TransactionType.INBOUND,
  items: [{ materialId: 'mat-1', quantity: 50 }],
  note: '입고 테스트',
  relatedTransactionId: 'txn-1',
};

// =============================================================
// 1. ModalProvider
// =============================================================

describe('ModalProvider', () => {
  it('자식 컴포넌트를 정상 렌더링해야 함', () => {
    const { result } = renderHook(() => useModal(), { wrapper });

    // Provider 안에서 useModal이 정상 반환
    expect(result.current).toBeDefined();
    expect(result.current.modals).toBeDefined();
    expect(typeof result.current.openModal).toBe('function');
    expect(typeof result.current.closeModal).toBe('function');
    expect(typeof result.current.closeAllModals).toBe('function');
    expect(typeof result.current.isAnyModalOpen).toBe('function');
    expect(typeof result.current.getModalData).toBe('function');
  });

  it('Provider 없이 useModal 호출 시 에러를 던져야 함', () => {
    // renderHook에 wrapper를 제공하지 않음
    expect(() => {
      renderHook(() => useModal());
    }).toThrow('useModal must be used within a ModalProvider');
  });
});

// =============================================================
// 2. useModal()
// =============================================================

describe('useModal', () => {
  it('초기 상태에서 모든 모달이 닫혀 있어야 함', () => {
    const { result } = renderHook(() => useModal(), { wrapper });

    const allModalTypes: ModalType[] = [
      'transaction', 'material', 'import', 'export', 'cloud',
      'trash', 'guide', 'commandPalette', 'backup',
      'keyboardShortcuts', 'orderReceive', 'materialHistory',
    ];

    for (const type of allModalTypes) {
      expect(result.current.modals[type].isOpen).toBe(false);
      expect(result.current.modals[type].data).toBeNull();
    }
    expect(result.current.isAnyModalOpen()).toBe(false);
  });

  describe('openModal', () => {
    it('데이터 없이 모달을 열 수 있어야 함', () => {
      const { result } = renderHook(() => useModal(), { wrapper });

      act(() => {
        result.current.openModal('guide');
      });

      expect(result.current.modals.guide.isOpen).toBe(true);
      expect(result.current.modals.guide.data).toBeNull();
      expect(result.current.isAnyModalOpen()).toBe(true);
    });

    it('데이터를 포함하여 모달을 열 수 있어야 함', () => {
      const { result } = renderHook(() => useModal(), { wrapper });
      const data: TransactionModalData = {
        initialData: { type: TransactionType.INBOUND, materials: [mockMaterial] },
        editData: null,
        customDate: null,
      };

      act(() => {
        result.current.openModal('transaction', data);
      });

      expect(result.current.modals.transaction.isOpen).toBe(true);
      expect(result.current.modals.transaction.data).toEqual(data);
    });
  });

  describe('closeModal', () => {
    it('열린 모달을 닫을 수 있어야 함', () => {
      const { result } = renderHook(() => useModal(), { wrapper });

      act(() => {
        result.current.openModal('cloud');
      });
      expect(result.current.modals.cloud.isOpen).toBe(true);

      act(() => {
        result.current.closeModal('cloud');
      });
      expect(result.current.modals.cloud.isOpen).toBe(false);
      expect(result.current.modals.cloud.data).toBeNull();
    });

    it('닫힌 모달을 다시 닫아도 에러가 발생하지 않아야 함', () => {
      const { result } = renderHook(() => useModal(), { wrapper });

      act(() => {
        result.current.closeModal('cloud');
      });
      expect(result.current.modals.cloud.isOpen).toBe(false);
    });
  });

  describe('closeAllModals', () => {
    it('열린 모달이 여러 개일 때 모두 닫아야 함', () => {
      const { result } = renderHook(() => useModal(), { wrapper });

      // 단일 활성 모달 정책이므로 마지막에 연 모달만 열림
      // 하지만 closeAllModals는 모든 모달을 초기 상태로 되돌림
      act(() => {
        result.current.openModal('guide');
      });
      expect(result.current.isAnyModalOpen()).toBe(true);

      act(() => {
        result.current.closeAllModals();
      });

      expect(result.current.isAnyModalOpen()).toBe(false);
      expect(result.current.modals.guide.isOpen).toBe(false);
    });
  });

  describe('isAnyModalOpen', () => {
    it('모달이 하나도 열리지 않았을 때 false 반환', () => {
      const { result } = renderHook(() => useModal(), { wrapper });
      expect(result.current.isAnyModalOpen()).toBe(false);
    });

    it('모달이 하나라도 열리면 true 반환', () => {
      const { result } = renderHook(() => useModal(), { wrapper });

      act(() => {
        result.current.openModal('trash');
      });
      expect(result.current.isAnyModalOpen()).toBe(true);
    });
  });

  describe('getModalData', () => {
    it('데이터를 가진 모달에서 해당 데이터를 반환해야 함', () => {
      const { result } = renderHook(() => useModal(), { wrapper });
      const historyData: MaterialHistoryModalData = { material: mockMaterial };

      act(() => {
        result.current.openModal('materialHistory', historyData);
      });

      const retrieved = result.current.getModalData<MaterialHistoryModalData>('materialHistory');
      expect(retrieved).toEqual(historyData);
      expect(retrieved?.material.id).toBe('mat-1');
    });

    it('데이터가 없는 모달에서 null을 반환해야 함', () => {
      const { result } = renderHook(() => useModal(), { wrapper });

      const retrieved = result.current.getModalData<TransactionModalData>('transaction');
      expect(retrieved).toBeNull();
    });
  });

  describe('단일 활성 모달 정책', () => {
    it('새 모달을 열면 기존 열린 모달이 자동으로 닫혀야 함', () => {
      const { result } = renderHook(() => useModal(), { wrapper });

      act(() => {
        result.current.openModal('guide');
      });
      expect(result.current.modals.guide.isOpen).toBe(true);

      act(() => {
        result.current.openModal('cloud');
      });
      expect(result.current.modals.cloud.isOpen).toBe(true);
      expect(result.current.modals.guide.isOpen).toBe(false);
    });

    it('기존 모달의 데이터도 초기화되어야 함', () => {
      const { result } = renderHook(() => useModal(), { wrapper });

      const txData: TransactionModalData = {
        initialData: { type: TransactionType.ORDER, materials: [] },
        editData: null,
        customDate: null,
      };

      act(() => {
        result.current.openModal('transaction', txData);
      });
      expect(result.current.modals.transaction.data).toEqual(txData);

      act(() => {
        result.current.openModal('cloud');
      });
      expect(result.current.modals.transaction.isOpen).toBe(false);
      expect(result.current.modals.transaction.data).toBeNull();
    });

    it('같은 모달을 다른 데이터로 다시 열 수 있어야 함', () => {
      const { result } = renderHook(() => useModal(), { wrapper });

      act(() => {
        result.current.openModal('transaction', {
          initialData: null,
          editData: null,
          customDate: '2025-12-01',
        } as TransactionModalData);
      });

      act(() => {
        result.current.openModal('transaction', {
          initialData: null,
          editData: mockTransaction,
          customDate: null,
        } as TransactionModalData);
      });

      expect(result.current.modals.transaction.isOpen).toBe(true);
      const data = result.current.modals.transaction.data as TransactionModalData;
      expect(data.editData).toEqual(mockTransaction);
      expect(data.customDate).toBeNull();
    });
  });
});

// =============================================================
// 3. useSpecificModal(type)
// =============================================================

describe('useSpecificModal', () => {
  it('isOpen: 해당 모달 타입의 열림 상태를 반환해야 함', () => {
    const { result } = renderHook(() => useSpecificModal('backup'), { wrapper });

    expect(result.current.isOpen).toBe(false);
  });

  it('data: 해당 모달의 데이터를 반환해야 함', () => {
    const { result } = renderHook(() => useSpecificModal('backup'), { wrapper });

    expect(result.current.data).toBeNull();
  });

  it('open: 해당 모달을 열 수 있어야 함', () => {
    const { result } = renderHook(() => useSpecificModal('export'), { wrapper });

    act(() => {
      result.current.open();
    });

    expect(result.current.isOpen).toBe(true);
  });

  it('open: 데이터와 함께 모달을 열 수 있어야 함', () => {
    const { result } = renderHook(() => useSpecificModal('materialHistory'), { wrapper });
    const data: MaterialHistoryModalData = { material: mockMaterial };

    act(() => {
      result.current.open(data);
    });

    expect(result.current.isOpen).toBe(true);
    expect(result.current.data).toEqual(data);
  });

  it('close: 해당 모달을 닫을 수 있어야 함', () => {
    const { result } = renderHook(() => useSpecificModal('import'), { wrapper });

    act(() => {
      result.current.open();
    });
    expect(result.current.isOpen).toBe(true);

    act(() => {
      result.current.close();
    });
    expect(result.current.isOpen).toBe(false);
  });

  it('getData: 타입별 데이터를 조회할 수 있어야 함', () => {
    const { result } = renderHook(() => useSpecificModal('materialHistory'), { wrapper });
    const data: MaterialHistoryModalData = { material: mockMaterial };

    act(() => {
      result.current.open(data);
    });

    const retrieved = result.current.getData<MaterialHistoryModalData>();
    expect(retrieved?.material.name).toBe('탄소강 파이프');
  });

  it('Provider 없이 호출 시 에러를 던져야 함', () => {
    expect(() => {
      renderHook(() => useSpecificModal('guide'));
    }).toThrow('useModal must be used within a ModalProvider');
  });
});

// =============================================================
// 4. useTransactionModal()
// =============================================================

describe('useTransactionModal', () => {
  describe('openNew', () => {
    it('빈 상태로 트랜잭션 모달을 열어야 함', () => {
      const { result } = renderHook(() => useTransactionModal(), { wrapper });

      act(() => {
        result.current.openNew();
      });

      expect(result.current.isOpen).toBe(true);
      expect(result.current.getInitialData()).toBeNull();
      expect(result.current.getEditData()).toBeNull();
      expect(result.current.getCustomDate()).toBeNull();
    });
  });

  describe('openWithType', () => {
    it('거래 유형을 지정하여 모달을 열어야 함', () => {
      const { result } = renderHook(() => useTransactionModal(), { wrapper });

      act(() => {
        result.current.openWithType(TransactionType.INBOUND);
      });

      expect(result.current.isOpen).toBe(true);
      const initialData = result.current.getInitialData();
      expect(initialData?.type).toBe(TransactionType.INBOUND);
      expect(initialData?.materials).toEqual([]);
    });

    it('거래 유형과 자재 목록을 함께 전달할 수 있어야 함', () => {
      const { result } = renderHook(() => useTransactionModal(), { wrapper });
      const materials = [mockMaterial];

      act(() => {
        result.current.openWithType(TransactionType.OUTBOUND, materials);
      });

      const initialData = result.current.getInitialData();
      expect(initialData?.type).toBe(TransactionType.OUTBOUND);
      expect(initialData?.materials).toHaveLength(1);
      expect(initialData?.materials[0].id).toBe('mat-1');
    });
  });

  describe('openEdit', () => {
    it('기존 거래를 편집 모드로 열어야 함', () => {
      const { result } = renderHook(() => useTransactionModal(), { wrapper });

      act(() => {
        result.current.openEdit(mockTransaction);
      });

      expect(result.current.isOpen).toBe(true);
      const editData = result.current.getEditData();
      expect(editData?.id).toBe('txn-1');
      expect(editData?.type).toBe(TransactionType.ORDER);
      expect(result.current.getInitialData()).toBeNull();
    });
  });

  describe('openWithDate', () => {
    it('커스텀 날짜를 지정하여 모달을 열어야 함', () => {
      const { result } = renderHook(() => useTransactionModal(), { wrapper });

      act(() => {
        result.current.openWithDate('2025-12-25');
      });

      expect(result.current.isOpen).toBe(true);
      expect(result.current.getCustomDate()).toBe('2025-12-25');
      expect(result.current.getInitialData()).toBeNull();
      expect(result.current.getEditData()).toBeNull();
    });
  });

  describe('getInitialData / getEditData / getCustomDate', () => {
    it('모달이 닫혀 있을 때 모두 null을 반환해야 함', () => {
      const { result } = renderHook(() => useTransactionModal(), { wrapper });

      expect(result.current.getInitialData()).toBeNull();
      expect(result.current.getEditData()).toBeNull();
      expect(result.current.getCustomDate()).toBeNull();
    });

    it('openNew 후 close 하면 데이터가 초기화되어야 함', () => {
      const { result } = renderHook(() => useTransactionModal(), { wrapper });

      act(() => {
        result.current.openWithType(TransactionType.ORDER, [mockMaterial]);
      });
      expect(result.current.getInitialData()).not.toBeNull();

      act(() => {
        result.current.close();
      });
      expect(result.current.getInitialData()).toBeNull();
      expect(result.current.getEditData()).toBeNull();
      expect(result.current.getCustomDate()).toBeNull();
    });
  });
});

// =============================================================
// 5. useMaterialHistoryModal()
// =============================================================

describe('useMaterialHistoryModal', () => {
  describe('openFor', () => {
    it('자재를 지정하여 이력 모달을 열어야 함', () => {
      const { result } = renderHook(() => useMaterialHistoryModal(), { wrapper });

      act(() => {
        result.current.openFor(mockMaterial);
      });

      expect(result.current.isOpen).toBe(true);
    });
  });

  describe('getMaterial', () => {
    it('열린 모달에서 자재 정보를 반환해야 함', () => {
      const { result } = renderHook(() => useMaterialHistoryModal(), { wrapper });

      act(() => {
        result.current.openFor(mockMaterial);
      });

      const material = result.current.getMaterial();
      expect(material).not.toBeNull();
      expect(material?.id).toBe('mat-1');
      expect(material?.name).toBe('탄소강 파이프');
      expect(material?.category).toBe(MaterialCategory.PIPE);
    });

    it('모달이 닫혀 있을 때 null을 반환해야 함', () => {
      const { result } = renderHook(() => useMaterialHistoryModal(), { wrapper });

      expect(result.current.getMaterial()).toBeNull();
    });

    it('close 후 null을 반환해야 함', () => {
      const { result } = renderHook(() => useMaterialHistoryModal(), { wrapper });

      act(() => {
        result.current.openFor(mockMaterial);
      });
      expect(result.current.getMaterial()).not.toBeNull();

      act(() => {
        result.current.close();
      });
      expect(result.current.getMaterial()).toBeNull();
    });
  });
});

// =============================================================
// 6. useOrderReceiveModal()
// =============================================================

describe('useOrderReceiveModal', () => {
  describe('openFor', () => {
    it('발주 거래를 지정하여 입고 모달을 열어야 함', () => {
      const { result } = renderHook(() => useOrderReceiveModal(), { wrapper });

      act(() => {
        result.current.openFor(mockTransaction);
      });

      expect(result.current.isOpen).toBe(true);
    });

    it('초기 데이터 없이 열 수 있어야 함', () => {
      const { result } = renderHook(() => useOrderReceiveModal(), { wrapper });

      act(() => {
        result.current.openFor(mockTransaction);
      });

      expect(result.current.getOrder()?.id).toBe('txn-1');
      expect(result.current.getInitialData()).toBeNull();
    });

    it('초기 데이터와 함께 열 수 있어야 함', () => {
      const { result } = renderHook(() => useOrderReceiveModal(), { wrapper });

      const initialData: OrderReceiveModalData['initialData'] = {
        quantities: { 'mat-1': 30 },
        note: '부분 입고',
        imageUrl: null,
        documentUrl: null,
      };

      act(() => {
        result.current.openFor(mockTransaction, initialData);
      });

      expect(result.current.getOrder()?.id).toBe('txn-1');
      const data = result.current.getInitialData();
      expect(data?.quantities['mat-1']).toBe(30);
      expect(data?.note).toBe('부분 입고');
    });
  });

  describe('getOrder', () => {
    it('열린 모달에서 발주 거래 정보를 반환해야 함', () => {
      const { result } = renderHook(() => useOrderReceiveModal(), { wrapper });

      act(() => {
        result.current.openFor(mockTransaction);
      });

      const order = result.current.getOrder();
      expect(order).not.toBeNull();
      expect(order?.id).toBe('txn-1');
      expect(order?.type).toBe(TransactionType.ORDER);
      expect(order?.status).toBe('PENDING');
    });

    it('모달이 닫혀 있을 때 null을 반환해야 함', () => {
      const { result } = renderHook(() => useOrderReceiveModal(), { wrapper });

      expect(result.current.getOrder()).toBeNull();
    });
  });

  describe('getInitialData', () => {
    it('초기 데이터가 설정되었을 때 반환해야 함', () => {
      const { result } = renderHook(() => useOrderReceiveModal(), { wrapper });

      const initialData: OrderReceiveModalData['initialData'] = {
        quantities: { 'mat-1': 50 },
        note: '전량 입고',
        imageUrl: 'https://example.com/img.jpg',
        documentUrl: 'https://example.com/doc.pdf',
      };

      act(() => {
        result.current.openFor(mockTransaction, initialData);
      });

      const data = result.current.getInitialData();
      expect(data?.quantities['mat-1']).toBe(50);
      expect(data?.note).toBe('전량 입고');
      expect(data?.imageUrl).toBe('https://example.com/img.jpg');
      expect(data?.documentUrl).toBe('https://example.com/doc.pdf');
    });

    it('모달이 닫혀 있을 때 null을 반환해야 함', () => {
      const { result } = renderHook(() => useOrderReceiveModal(), { wrapper });

      expect(result.current.getInitialData()).toBeNull();
    });
  });
});
