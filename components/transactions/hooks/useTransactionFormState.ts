import { useState, useEffect, useRef } from 'react';
import { Material, TransactionType, TransactionItem, Transaction } from '../../../types';
import { logger } from '../../../utils/logger';

// Natural Sort for Specs (e.g. 25A < 100A)
const naturalSort = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' }).compare;

/** Helper for sorting materials by category > name > spec */
export const sortMaterialLogic = (a: Material, b: Material) => {
  if (a.category !== b.category) return a.category.localeCompare(b.category);
  const nameDiff = a.name.localeCompare(b.name);
  if (nameDiff !== 0) return nameDiff;
  return naturalSort(a.spec, b.spec);
};

export interface UseTransactionFormStateParams {
  isOpen: boolean;
  materials: Material[];
  initialData?: { type: TransactionType; materials: Material[] } | null;
  editModeData?: Transaction | null;
  initialDate?: string | null;
}

export interface TransactionFormState {
  // Core form fields
  type: TransactionType;
  setType: React.Dispatch<React.SetStateAction<TransactionType>>;
  items: TransactionItem[];
  setItems: React.Dispatch<React.SetStateAction<TransactionItem[]>>;
  note: string;
  setNote: React.Dispatch<React.SetStateAction<string>>;
  projectName: string;
  setProjectName: React.Dispatch<React.SetStateAction<string>>;
  targetLocation: string;
  setTargetLocation: React.Dispatch<React.SetStateAction<string>>;
  supplierId: string;
  setSupplierId: React.Dispatch<React.SetStateAction<string>>;
  expectedDate: string;
  setExpectedDate: React.Dispatch<React.SetStateAction<string>>;
  transactionDate: string;
  setTransactionDate: React.Dispatch<React.SetStateAction<string>>;
  errorMessage: string | null;
  setErrorMessage: React.Dispatch<React.SetStateAction<string | null>>;

  // Material search
  selectedMaterialId: string;
  setSelectedMaterialId: React.Dispatch<React.SetStateAction<string>>;
  quantity: string;
  setQuantity: React.Dispatch<React.SetStateAction<string>>;
  batchItemQty: string;
  setBatchItemQty: React.Dispatch<React.SetStateAction<string>>;
  searchTerm: string;
  setSearchTerm: React.Dispatch<React.SetStateAction<string>>;
  isDropdownOpen: boolean;
  setIsDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;

  // Recent inputs
  recentProjects: string[];
  setRecentProjects: React.Dispatch<React.SetStateAction<string[]>>;
  recentLocations: string[];
  setRecentLocations: React.Dispatch<React.SetStateAction<string[]>>;

  // Refs
  quantityInputRef: React.RefObject<HTMLInputElement | null>;

  // Handlers
  handleAddItem: () => void;
  handleRemoveItem: (index: number) => void;
  handleUpdateItemQuantity: (index: number, newQuantity: number) => void;
  handleBatchItemQuantityUpdate: () => void;
  handleSortItems: () => void;
  incrementQuantity: () => void;
  decrementQuantity: () => void;
  handleSelectMaterial: (material: Material) => void;
  validateInputs: () => boolean;
  saveRecentInput: (key: string, value: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => void;
  getDayOfWeek: (dateStr: string) => string;

  // Computed values
  filteredMaterials: Material[];
  selectedMaterial: Material | undefined;
  isOutboundOrTransfer: boolean;
  currentMainStock: number;
  maxStock: number;
  deficit: number;
  mainQtyVal: number;
  isMainExceeded: boolean | undefined;
}

export function useTransactionFormState({
  isOpen,
  materials,
  initialData,
  editModeData,
  initialDate,
}: UseTransactionFormStateParams): TransactionFormState {
  const [type, setType] = useState<TransactionType>(TransactionType.OUTBOUND);
  const [items, setItems] = useState<TransactionItem[]>([]);
  const [note, setNote] = useState('');
  const [projectName, setProjectName] = useState('');
  const [targetLocation, setTargetLocation] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [transactionDate, setTransactionDate] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('1');
  const [batchItemQty, setBatchItemQty] = useState<string>('');

  const [searchTerm, setSearchTerm] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const [recentProjects, setRecentProjects] = useState<string[]>([]);
  const [recentLocations, setRecentLocations] = useState<string[]>([]);

  const quantityInputRef = useRef<HTMLInputElement>(null);

  // Load recent inputs from localStorage
  useEffect(() => {
    try {
      const projects = JSON.parse(localStorage.getItem('recentProjects') || '[]');
      const locations = JSON.parse(localStorage.getItem('recentLocations') || '[]');
      setRecentProjects(projects);
      setRecentLocations(locations);
    } catch (e) {
      // localStorage 파싱 실패 — 최근 입력 목록은 편의 기능이므로 무시해도 무방
      logger.warn('최근 입력 목록 로드 실패:', e);
    }
  }, []);

  const resetFormFields = () => {
    setNote('');
    setProjectName('');
    setTargetLocation('');
    setExpectedDate('');

    if (initialDate) {
      setTransactionDate(initialDate);
    } else {
      const d = new Date();
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      setTransactionDate(`${year}-${month}-${day}`);
    }
  };

  // Initialize form when modal opens
  useEffect(() => {
    if (isOpen) {
      if (editModeData) {
        // --- Edit Mode Initialization ---
        setType(editModeData.type);
        setItems(editModeData.items.map(i => ({ ...i })));
        setNote(editModeData.note || '');
        setProjectName(editModeData.projectName || '');
        setTargetLocation(editModeData.targetLocation || '');
        setSupplierId(editModeData.supplierId || '');
        setExpectedDate(editModeData.expectedDate || '');

        const d = new Date(editModeData.date);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        setTransactionDate(`${year}-${month}-${day}`);
      } else if (initialData && initialData.materials.length > 0) {
        // --- Quick Action Initialization ---
        setType(initialData.type);
        const sortedInitialMaterials = [...initialData.materials].sort(sortMaterialLogic);
        const newItems = sortedInitialMaterials.map(mat => ({
          materialId: mat.id,
          quantity: 1,
          fromLocation: mat.location,
        }));
        setItems(newItems);
        if (
          (initialData.type === TransactionType.ORDER || initialData.type === TransactionType.INBOUND)
        ) {
          if (initialData.materials[0].defaultSupplierId) {
            setSupplierId(initialData.materials[0].defaultSupplierId);
          }
        } else {
          setSupplierId('');
        }
        resetFormFields();
      } else {
        // --- Default New Transaction ---
        setItems([]);
        setType(TransactionType.OUTBOUND);
        setSupplierId('');
        resetFormFields();
      }

      // Common Reset
      setSearchTerm('');
      setSelectedMaterialId('');
      setQuantity('1');
      setBatchItemQty('');
      setIsDropdownOpen(false);
      setErrorMessage(null);
    }
  }, [isOpen, initialData, editModeData, initialDate]);

  // Auto-clear conditional fields when type changes
  useEffect(() => {
    if (!editModeData) {
      if (type !== TransactionType.ORDER && type !== TransactionType.INBOUND) {
        setSupplierId('');
      }
      if (type !== TransactionType.ORDER) {
        setExpectedDate('');
      }
      if (type !== TransactionType.OUTBOUND && type !== TransactionType.RETURN) {
        setProjectName('');
      }
      if (type !== TransactionType.TRANSFER) {
        setTargetLocation('');
      }
    }
  }, [type, editModeData]);

  // Clear error when items or type changes
  useEffect(() => {
    if (errorMessage) setErrorMessage(null);
  }, [items, type]);

  // --- Helpers ---

  const tryAutoSelectSupplier = (material: Material | undefined) => {
    if (!supplierId && material?.defaultSupplierId) {
      setSupplierId(material.defaultSupplierId);
    }
  };

  const saveRecentInput = (key: string, value: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    if (!value.trim()) return;
    try {
      const current = JSON.parse(localStorage.getItem(key) || '[]');
      const updated = [value, ...current.filter((item: string) => item !== value)].slice(0, 10);
      localStorage.setItem(key, JSON.stringify(updated));
      setter(updated);
    } catch (e) {
      // localStorage 저장 실패 — 최근 입력 기억은 편의 기능이므로 무시해도 무방
      logger.warn('최근 입력 저장 실패:', e);
    }
  };

  const getDayOfWeek = (dateStr: string) => {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    return days[date.getDay()];
  };

  // --- Item management ---

  const handleSortItems = () => {
    setItems(prev =>
      [...prev].sort((a, b) => {
        const matA = materials.find(m => m.id === a.materialId);
        const matB = materials.find(m => m.id === b.materialId);
        if (!matA || !matB) return 0;
        return sortMaterialLogic(matA, matB);
      })
    );
  };

  const handleAddItem = () => {
    if (!selectedMaterialId || !quantity) return;
    const material = materials.find(m => m.id === selectedMaterialId);
    const existingIndex = items.findIndex(i => i.materialId === selectedMaterialId);

    if (existingIndex >= 0) {
      const newItems = [...items];
      newItems[existingIndex].quantity += parseInt(quantity);
      if (material) newItems[existingIndex].fromLocation = material.location;
      setItems(newItems);
    } else {
      setItems([
        ...items,
        {
          materialId: selectedMaterialId,
          quantity: parseInt(quantity),
          fromLocation: material?.location,
        },
      ]);
    }

    if (type === TransactionType.ORDER || type === TransactionType.INBOUND) {
      tryAutoSelectSupplier(material);
    }

    setSelectedMaterialId('');
    setSearchTerm('');
    setQuantity('1');
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleUpdateItemQuantity = (index: number, newQuantity: number) => {
    if (newQuantity < 1) return;
    const newItems = [...items];
    newItems[index].quantity = newQuantity;
    setItems(newItems);
  };

  const handleBatchItemQuantityUpdate = () => {
    const qty = parseInt(batchItemQty);
    if (isNaN(qty) || qty <= 0) return;
    const newItems = items.map(item => ({ ...item, quantity: qty }));
    setItems(newItems);
    setBatchItemQty('');
  };

  const incrementQuantity = () => {
    setQuantity(prev => String((parseInt(prev) || 0) + 1));
  };

  const decrementQuantity = () => {
    setQuantity(prev => {
      const val = parseInt(prev) || 0;
      return val > 1 ? String(val - 1) : '1';
    });
  };

  const handleSelectMaterial = (material: Material) => {
    setSelectedMaterialId(material.id);
    setSearchTerm(`${material.name} (${material.spec})`);
    setIsDropdownOpen(false);
  };

  // --- Validation ---

  const validateInputs = () => {
    setErrorMessage(null);
    const finalItems = items.filter(i => i.quantity > 0);
    if (finalItems.length === 0) {
      setErrorMessage('수량은 1 이상이어야 합니다.');
      return false;
    }
    if (type === TransactionType.OUTBOUND || type === TransactionType.TRANSFER) {
      const insufficientItems: string[] = [];
      finalItems.forEach(item => {
        const material = materials.find(m => m.id === item.materialId);
        if (material && item.quantity > material.quantity && !editModeData) {
          insufficientItems.push(
            `\u2022 ${material.name} (${material.spec}): 현재 ${material.quantity} / 요청 ${item.quantity}`
          );
        }
      });
      if (insufficientItems.length > 0) {
        setErrorMessage(`재고가 부족하여 처리를 진행할 수 없습니다.\n\n${insufficientItems.join('\n')}`);
        return false;
      }
    }
    return true;
  };

  // --- Computed values ---

  const filteredMaterials = materials
    .filter(m => {
      const term = searchTerm.toLowerCase();
      const combinedString = `${m.name} (${m.spec}) ${m.name} ${m.spec} ${m.category}`.toLowerCase();
      return combinedString.includes(term);
    })
    .sort(sortMaterialLogic);

  const selectedMaterial = materials.find(m => m.id === selectedMaterialId);
  const isOutboundOrTransfer = type === TransactionType.OUTBOUND || type === TransactionType.TRANSFER;
  const currentMainStock = selectedMaterial?.quantity || 0;
  const maxStock = selectedMaterial?.maxStockLevel || 0;
  const deficit = Math.max(0, maxStock - currentMainStock);
  const mainQtyVal = parseInt(quantity) || 0;
  const isMainExceeded = selectedMaterial && isOutboundOrTransfer && mainQtyVal > currentMainStock && !editModeData;

  return {
    type, setType,
    items, setItems,
    note, setNote,
    projectName, setProjectName,
    targetLocation, setTargetLocation,
    supplierId, setSupplierId,
    expectedDate, setExpectedDate,
    transactionDate, setTransactionDate,
    errorMessage, setErrorMessage,
    selectedMaterialId, setSelectedMaterialId,
    quantity, setQuantity,
    batchItemQty, setBatchItemQty,
    searchTerm, setSearchTerm,
    isDropdownOpen, setIsDropdownOpen,
    recentProjects, setRecentProjects,
    recentLocations, setRecentLocations,
    quantityInputRef,
    handleAddItem,
    handleRemoveItem,
    handleUpdateItemQuantity,
    handleBatchItemQuantityUpdate,
    handleSortItems,
    incrementQuantity,
    decrementQuantity,
    handleSelectMaterial,
    validateInputs,
    saveRecentInput,
    getDayOfWeek,
    filteredMaterials,
    selectedMaterial,
    isOutboundOrTransfer,
    currentMainStock,
    maxStock,
    deficit,
    mainQtyVal,
    isMainExceeded,
  };
}
