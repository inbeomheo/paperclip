/**
 * ModalContext - 모달 상태 통합 관리
 * App.tsx의 15+ 개 모달 상태를 하나의 Context로 통합
 */

import React, { createContext, useContext, useState, useCallback, useMemo, ReactNode } from 'react';
import { Material, Transaction, TransactionType } from '../types';

// 모달 타입 정의
export type ModalType =
  | 'transaction'
  | 'material'
  | 'import'
  | 'export'
  | 'cloud'
  | 'trash'
  | 'guide'
  | 'commandPalette'
  | 'backup'
  | 'keyboardShortcuts'
  | 'orderReceive'
  | 'materialHistory';

// 모달별 데이터 타입
export interface TransactionModalData {
  initialData?: { type: TransactionType; materials: Material[] } | null;
  editData?: Transaction | null;
  customDate?: string | null;
}

export interface OrderReceiveModalData {
  order: Transaction;
  initialData?: {
    quantities: Record<string, number>;
    note: string;
    imageUrl?: string | null;
    documentUrl?: string | null;
  } | null;
}

export interface MaterialHistoryModalData {
  material: Material;
}

export interface BackupModalData {
  cachedLocalBackups: { key: string; date: string; size: number }[];
}

// 모달 데이터 유니온 타입
export type ModalData =
  | TransactionModalData
  | OrderReceiveModalData
  | MaterialHistoryModalData
  | BackupModalData
  | null;

// 모달 상태 인터페이스
interface ModalState {
  isOpen: boolean;
  data: ModalData;
}

// Context 값 인터페이스
interface ModalContextValue {
  // 상태
  modals: Record<ModalType, ModalState>;

  // 액션
  openModal: (type: ModalType, data?: ModalData) => void;
  closeModal: (type: ModalType) => void;
  closeAllModals: () => void;

  // 유틸리티
  isAnyModalOpen: () => boolean;
  getModalData: <T extends ModalData>(type: ModalType) => T | null;
}

// 초기 모달 상태
const initialModalState: ModalState = {
  isOpen: false,
  data: null,
};

const initialModals: Record<ModalType, ModalState> = {
  transaction: { ...initialModalState },
  material: { ...initialModalState },
  import: { ...initialModalState },
  export: { ...initialModalState },
  cloud: { ...initialModalState },
  trash: { ...initialModalState },
  guide: { ...initialModalState },
  commandPalette: { ...initialModalState },
  backup: { ...initialModalState },
  keyboardShortcuts: { ...initialModalState },
  orderReceive: { ...initialModalState },
  materialHistory: { ...initialModalState },
};

// Context 생성
const ModalContext = createContext<ModalContextValue | null>(null);

// Provider 컴포넌트
export function ModalProvider({ children }: { children: ReactNode }) {
  const [modals, setModals] = useState<Record<ModalType, ModalState>>(initialModals);

  const openModal = useCallback((type: ModalType, data: ModalData = null) => {
    setModals(prev => {
      // 단일 활성 모달 정책: 기존 열린 모달을 모두 닫고 새 모달만 열기
      const next = { ...prev };
      for (const key of Object.keys(next) as ModalType[]) {
        if (next[key].isOpen) {
          next[key] = { isOpen: false, data: null };
        }
      }
      next[type] = { isOpen: true, data };
      return next;
    });
  }, []);

  const closeModal = useCallback((type: ModalType) => {
    setModals(prev => ({
      ...prev,
      [type]: { isOpen: false, data: null },
    }));
  }, []);

  const closeAllModals = useCallback(() => {
    setModals(initialModals);
  }, []);

  const isAnyModalOpen = useCallback(() => {
    return Object.values(modals).some(modal => modal.isOpen);
  }, [modals]);

  const getModalData = useCallback(<T extends ModalData>(type: ModalType): T | null => {
    return modals[type].data as T | null;
  }, [modals]);

  const value = useMemo<ModalContextValue>(() => ({
    modals,
    openModal,
    closeModal,
    closeAllModals,
    isAnyModalOpen,
    getModalData,
  }), [modals, openModal, closeModal, closeAllModals, isAnyModalOpen, getModalData]);

  return (
    <ModalContext.Provider value={value}>
      {children}
    </ModalContext.Provider>
  );
}

// 커스텀 훅
export function useModal() {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error('useModal must be used within a ModalProvider');
  }
  return context;
}

// 특정 모달용 커스텀 훅
export function useSpecificModal(type: ModalType) {
  const { modals, openModal, closeModal, getModalData } = useModal();

  return useMemo(() => ({
    isOpen: modals[type].isOpen,
    data: modals[type].data,
    open: (data?: ModalData) => openModal(type, data),
    close: () => closeModal(type),
    getData: <T extends ModalData>() => getModalData<T>(type),
  }), [modals, type, openModal, closeModal, getModalData]);
}

// 트랜잭션 모달 전용 훅
export function useTransactionModal() {
  const modal = useSpecificModal('transaction');

  return useMemo(() => ({
    ...modal,
    openNew: () => modal.open({ initialData: null, editData: null, customDate: null }),
    openWithType: (type: TransactionType, materials: Material[] = []) =>
      modal.open({ initialData: { type, materials }, editData: null, customDate: null }),
    openEdit: (transaction: Transaction) =>
      modal.open({ initialData: null, editData: transaction, customDate: null }),
    openWithDate: (date: string) =>
      modal.open({ initialData: null, editData: null, customDate: date }),
    getInitialData: () => (modal.data as TransactionModalData)?.initialData ?? null,
    getEditData: () => (modal.data as TransactionModalData)?.editData ?? null,
    getCustomDate: () => (modal.data as TransactionModalData)?.customDate ?? null,
  }), [modal]);
}

// 자재 이력 모달 전용 훅
export function useMaterialHistoryModal() {
  const modal = useSpecificModal('materialHistory');

  return useMemo(() => ({
    ...modal,
    openFor: (material: Material) => modal.open({ material }),
    getMaterial: () => (modal.data as MaterialHistoryModalData)?.material ?? null,
  }), [modal]);
}

// 발주 입고 모달 전용 훅
export function useOrderReceiveModal() {
  const modal = useSpecificModal('orderReceive');

  return useMemo(() => ({
    ...modal,
    openFor: (order: Transaction, initialData?: OrderReceiveModalData['initialData']) =>
      modal.open({ order, initialData } as OrderReceiveModalData),
    getOrder: () => (modal.data as OrderReceiveModalData)?.order ?? null,
    getInitialData: () => (modal.data as OrderReceiveModalData)?.initialData ?? null,
  }), [modal]);
}

export default ModalContext;
