import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';

import { Material, Transaction, TransactionType } from '../../types';

export interface OrderReceivePayload {
  quantities: Record<string, number>;
  note: string;
  imageUrl?: string | null;
  documentUrl?: string | null;
}

export interface AppModalState {
  isTxModalOpen: boolean;
  setIsTxModalOpen: (value: boolean) => void;
  txModalInitialData: { type: TransactionType; materials: Material[] } | null;
  setTxModalInitialData: (value: { type: TransactionType; materials: Material[] } | null) => void;
  txModalEditData: Transaction | null;
  setTxModalEditData: (value: Transaction | null) => void;
  txModalDate: string | null;
  setTxModalDate: (value: string | null) => void;

  isMaterialModalOpen: boolean;
  setIsMaterialModalOpen: (value: boolean) => void;
  isImportModalOpen: boolean;
  setIsImportModalOpen: (value: boolean) => void;
  isExportModalOpen: boolean;
  setIsExportModalOpen: (value: boolean) => void;
  isCloudModalOpen: boolean;
  setIsCloudModalOpen: (value: boolean) => void;
  isTrashBinOpen: boolean;
  setIsTrashBinOpen: (value: boolean) => void;
  isGuideModalOpen: boolean;
  setIsGuideModalOpen: (value: boolean) => void;
  isCommandPaletteOpen: boolean;
  setIsCommandPaletteOpen: (value: boolean) => void;
  isBackupModalOpen: boolean;
  setIsBackupModalOpen: (value: boolean) => void;
  isKeyboardShortcutsOpen: boolean;
  setIsKeyboardShortcutsOpen: (value: boolean) => void;

  selectedOrderForReceive: Transaction | null;
  setSelectedOrderForReceive: (value: Transaction | null) => void;
  receiveModalInitialData: OrderReceivePayload | null;
  setReceiveModalInitialData: (value: OrderReceivePayload | null) => void;

  selectedMaterialHistory: Material | null;
  setSelectedMaterialHistory: (value: Material | null) => void;

  openNewTransaction: () => void;
  openTransactionForEdit: (tx: Transaction) => void;
  openTransactionForType: (type: TransactionType, materials?: Material[]) => void;
  openTransactionForDate: (date: string) => void;
  closeTransactionModal: () => void;

  isAnyModalOpen: boolean;
  isAnyModalOpenRef: RefObject<boolean>;
}

export const useAppModalState = (): AppModalState => {
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [txModalInitialData, setTxModalInitialData] = useState<{ type: TransactionType; materials: Material[] } | null>(null);
  const [txModalEditData, setTxModalEditData] = useState<Transaction | null>(null);
  const [txModalDate, setTxModalDate] = useState<string | null>(null);

  const [isMaterialModalOpen, setIsMaterialModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isCloudModalOpen, setIsCloudModalOpen] = useState(false);
  const [isTrashBinOpen, setIsTrashBinOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isKeyboardShortcutsOpen, setIsKeyboardShortcutsOpen] = useState(false);

  const [selectedOrderForReceive, setSelectedOrderForReceive] = useState<Transaction | null>(null);
  const [receiveModalInitialData, setReceiveModalInitialData] = useState<OrderReceivePayload | null>(null);
  const [selectedMaterialHistory, setSelectedMaterialHistory] = useState<Material | null>(null);

  const isAnyModalOpen = useMemo(() => {
    return (
      isTxModalOpen ||
      isMaterialModalOpen ||
      isImportModalOpen ||
      isExportModalOpen ||
      isCloudModalOpen ||
      isTrashBinOpen ||
      isGuideModalOpen ||
      isCommandPaletteOpen ||
      isBackupModalOpen ||
      isKeyboardShortcutsOpen ||
      !!selectedOrderForReceive ||
      !!selectedMaterialHistory
    );
  }, [
    isTxModalOpen,
    isMaterialModalOpen,
    isImportModalOpen,
    isExportModalOpen,
    isCloudModalOpen,
    isTrashBinOpen,
    isGuideModalOpen,
    isCommandPaletteOpen,
    isBackupModalOpen,
    isKeyboardShortcutsOpen,
    selectedOrderForReceive,
    selectedMaterialHistory
  ]);

  const isAnyModalOpenRef = useRef(false);

  useEffect(() => {
    isAnyModalOpenRef.current = isAnyModalOpen;
  }, [isAnyModalOpen]);

  const openNewTransaction = useCallback(() => {
    setTxModalInitialData(null);
    setTxModalEditData(null);
    setTxModalDate(null);
    setIsTxModalOpen(true);
  }, []);

  const openTransactionForEdit = useCallback((tx: Transaction) => {
    setTxModalEditData(tx);
    setTxModalInitialData(null);
    setTxModalDate(null);
    setIsTxModalOpen(true);
  }, []);

  const openTransactionForType = useCallback((type: TransactionType, materials: Material[] = []) => {
    setTxModalInitialData({ type, materials });
    setTxModalEditData(null);
    setTxModalDate(null);
    setIsTxModalOpen(true);
  }, []);

  const openTransactionForDate = useCallback((date: string) => {
    setTxModalDate(date);
    setTxModalInitialData(null);
    setTxModalEditData(null);
    setIsTxModalOpen(true);
  }, []);

  const closeTransactionModal = useCallback(() => {
    setIsTxModalOpen(false);
    setTxModalInitialData(null);
    setTxModalEditData(null);
    setTxModalDate(null);
  }, []);

  return {
    isTxModalOpen,
    setIsTxModalOpen,
    txModalInitialData,
    setTxModalInitialData,
    txModalEditData,
    setTxModalEditData,
    txModalDate,
    setTxModalDate,
    isMaterialModalOpen,
    setIsMaterialModalOpen,
    isImportModalOpen,
    setIsImportModalOpen,
    isExportModalOpen,
    setIsExportModalOpen,
    isCloudModalOpen,
    setIsCloudModalOpen,
    isTrashBinOpen,
    setIsTrashBinOpen,
    isGuideModalOpen,
    setIsGuideModalOpen,
    isCommandPaletteOpen,
    setIsCommandPaletteOpen,
    isBackupModalOpen,
    setIsBackupModalOpen,
    isKeyboardShortcutsOpen,
    setIsKeyboardShortcutsOpen,
    selectedOrderForReceive,
    setSelectedOrderForReceive,
    receiveModalInitialData,
    setReceiveModalInitialData,
    selectedMaterialHistory,
    setSelectedMaterialHistory,
    openNewTransaction,
    openTransactionForEdit,
    openTransactionForType,
    openTransactionForDate,
    closeTransactionModal,
    isAnyModalOpen,
    isAnyModalOpenRef
  };
};

export default useAppModalState;
