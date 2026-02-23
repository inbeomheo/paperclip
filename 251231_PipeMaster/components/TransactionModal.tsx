import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Material, TransactionType, TransactionItem, Supplier, Transaction } from '../types';
import { X, Plus, Minus, Trash2, Save, Search, ChevronDown, HardHat, MapPin, Users, AlertCircle, Camera, Image as ImageIcon, Loader2, Calendar, FileText, ArrowDownAZ } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { STORAGE_KEYS } from '../hooks/inventory/constants';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  materials: Material[];
  suppliers: Supplier[];
  onSubmit: (type: TransactionType, items: TransactionItem[], note: string, imageUrl?: string | null, projectName?: string, targetLocation?: string, supplierId?: string, expectedDate?: string, customDate?: string, documentUrl?: string | null, attachmentUrls?: string[]) => void;
  initialData?: { type: TransactionType; materials: Material[] } | null;
  editModeData?: Transaction | null; // New prop for editing
  onFileUpload?: (file: File) => Promise<string>;
  initialDate?: string | null;
}

// Natural Sort for Specs (e.g. 25A < 100A)
const naturalSort = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' }).compare;

const TransactionModal: React.FC<TransactionModalProps> = ({ isOpen, onClose, materials, suppliers, onSubmit, initialData, editModeData, onFileUpload, initialDate }) => {
  const [type, setType] = useState<TransactionType>(TransactionType.OUTBOUND);
  const [items, setItems] = useState<TransactionItem[]>([]);
  const [note, setNote] = useState('');
  const [projectName, setProjectName] = useState('');
  const [targetLocation, setTargetLocation] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [transactionDate, setTransactionDate] = useState(''); 
  
  // Use array for images
  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const [attachedDocument, setAttachedDocument] = useState<string | null>(null);
  
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showPhotoWarning, setShowPhotoWarning] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  const [recentProjects, setRecentProjects] = useState<string[]>([]);
  const [recentLocations, setRecentLocations] = useState<string[]>([]);
  
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('1');
  const [batchItemQty, setBatchItemQty] = useState<string>(''); 

  const [searchTerm, setSearchTerm] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const documentInputRef = useRef<HTMLInputElement>(null);
  const quantityInputRef = useRef<HTMLInputElement>(null);

  // Helper for sorting materials
  const sortMaterialLogic = (a: Material, b: Material) => {
      // 1. Category
      if (a.category !== b.category) return a.category.localeCompare(b.category);
      // 2. Name
      const nameDiff = a.name.localeCompare(b.name);
      if (nameDiff !== 0) return nameDiff;
      // 3. Spec (Natural Sort)
      return naturalSort(a.spec, b.spec);
  };

  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

  // Ctrl+Enter 저장 - ref로 stale closure 방지
  const handleSaveRef = useRef<() => void>(() => {});
  useEffect(() => {
    handleSaveRef.current = handleSaveClick;
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isOpen && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleSaveRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]); // 의존성 최소화 - ref 사용

  useEffect(() => {
      try {
          const projects = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECENT_PROJECTS) || '[]');
          const locations = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECENT_LOCATIONS) || '[]');
          setRecentProjects(projects);
          setRecentLocations(locations);
      } catch(e) {
          console.warn('최근 프로젝트/위치 로드 실패:', e);
      }
  }, []);

  useEffect(() => {
    if (isOpen) {
      if (editModeData) {
          // --- Edit Mode Initialization ---
          setType(editModeData.type);
          setItems(editModeData.items.map(i => ({...i})));
          setNote(editModeData.note || '');
          setProjectName(editModeData.projectName || '');
          setTargetLocation(editModeData.targetLocation || '');
          setSupplierId(editModeData.supplierId || '');
          setExpectedDate(editModeData.expectedDate || '');
          
          // Date formatting for input[type="date"]
          const d = new Date(editModeData.date);
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, '0');
          const day = String(d.getDate()).padStart(2, '0');
          setTransactionDate(`${year}-${month}-${day}`);

          // Reconstruct images list from imageUrl and metadata
          const images: string[] = [];
          if (editModeData.imageUrl) images.push(editModeData.imageUrl);
          if (editModeData.metadata?.additionalImages) {
              images.push(...editModeData.metadata.additionalImages);
          }
          setAttachedImages(images);
          setAttachedDocument(editModeData.documentUrl || null);

      } else if (initialData && initialData.materials.length > 0) {
        // --- Quick Action Initialization ---
        setType(initialData.type);
        const sortedInitialMaterials = [...initialData.materials].sort(sortMaterialLogic);
        const newItems = sortedInitialMaterials.map(mat => ({
            materialId: mat.id,
            quantity: 1,
            fromLocation: mat.location
        }));
        setItems(newItems);
        if ((initialData.type === TransactionType.ORDER || initialData.type === TransactionType.INBOUND)) {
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
      setShowPhotoWarning(false);
      setIsUploading(false);
    }
  }, [isOpen, initialData, editModeData, initialDate]);

  const resetFormFields = () => {
      setNote('');
      setProjectName('');
      setTargetLocation('');
      setExpectedDate('');
      setAttachedImages([]);
      setAttachedDocument(null);
      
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

  useEffect(() => {
      if (!editModeData) { // Only auto-clear if not in edit mode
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

  useEffect(() => {
    if (errorMessage) setErrorMessage(null);
  }, [items, type]);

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
      } catch (e) {}
  };

  const handleSortItems = () => {
      setItems(prev => {
          return [...prev].sort((a, b) => {
              const matA = materials.find(m => m.id === a.materialId);
              const matB = materials.find(m => m.id === b.materialId);
              if (!matA || !matB) return 0;
              return sortMaterialLogic(matA, matB);
          });
      });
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
      setItems([...items, { 
        materialId: selectedMaterialId, 
        quantity: parseInt(quantity),
        fromLocation: material?.location 
      }]);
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
      
      const newItems = items.map(item => ({
          ...item,
          quantity: qty
      }));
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

  const handleCameraClick = () => {
    cameraInputRef.current?.click();
  };

  const handleGalleryClick = () => {
    galleryInputRef.current?.click();
  };

  const handleDocumentClick = () => {
    documentInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, fileType: 'image' | 'pdf') => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (fileType === 'image') {
        const validFiles = (Array.from(files) as File[]).filter((file: File) => file.type.startsWith('image/') || file.type === 'application/pdf');
        if (validFiles.length === 0) {
            setErrorMessage('이미지 또는 PDF 파일만 첨부 가능합니다.');
            return;
        }
        
        setIsUploading(true);
        try {
            const uploadedUrls: string[] = [];
            for (const file of validFiles) {
                if (onFileUpload) {
                    const url = await onFileUpload(file);
                    uploadedUrls.push(url);
                } else {
                    const base64Data = await fileToBase64(file);
                    uploadedUrls.push(base64Data);
                }
            }
            setAttachedImages(prev => [...prev, ...uploadedUrls]);
            setShowPhotoWarning(false);
        } catch (error) {
            console.error("File processing error:", error);
            setErrorMessage(error instanceof Error ? error.message : '파일 처리 중 오류가 발생했습니다.');
        } finally {
            setIsUploading(false);
            if (e.target) e.target.value = '';
        }
    } else {
        // Document (PDF) - usually single
        const file = files[0];
        if (file.type !== 'application/pdf') {
            setErrorMessage('PDF 파일만 첨부 가능합니다.');
            return;
        }
        setIsUploading(true);
        try {
            if (onFileUpload) {
                const url = await onFileUpload(file);
                setAttachedDocument(url);
            } else {
                const base64Data = await fileToBase64(file);
                setAttachedDocument(base64Data);
            }
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : '파일 처리 중 오류가 발생했습니다.');
        } finally {
            setIsUploading(false);
            if (e.target) e.target.value = '';
        }
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
      return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = error => reject(error);
      });
  };

  const validateInputs = () => {
    setErrorMessage(null);
    const finalItems = items.filter(i => i.quantity > 0);
    if (finalItems.length === 0) {
        setErrorMessage("수량은 1 이상이어야 합니다.");
        return false;
    }
    if (type === TransactionType.OUTBOUND || type === TransactionType.TRANSFER) {
        const insufficientItems: string[] = [];
        finalItems.forEach(item => {
            const material = materials.find(m => m.id === item.materialId);
            if (material && item.quantity > material.quantity && !editModeData) {
                insufficientItems.push(`• ${material.name} (${material.spec}): 현재 ${material.quantity} / 요청 ${item.quantity}`);
            }
        });
        if (insufficientItems.length > 0) {
            setErrorMessage(`재고가 부족하여 처리를 진행할 수 없습니다.\n\n${insufficientItems.join('\n')}`);
            return false;
        }
    }
    return true;
  };

  const handleSaveClick = () => {
    if (!validateInputs()) return;
    if (attachedImages.length === 0 && !attachedDocument && (type === TransactionType.INBOUND || type === TransactionType.OUTBOUND || type === TransactionType.RETURN)) {
        setShowPhotoWarning(true);
        return;
    }
    handleSubmit();
  };

  const handleSubmit = () => {
    const finalItems = items.filter(i => i.quantity > 0);
    if ((type === TransactionType.OUTBOUND || type === TransactionType.RETURN) && projectName) {
        saveRecentInput('recentProjects', projectName, setRecentProjects);
    }
    if (type === TransactionType.TRANSFER && targetLocation) {
        saveRecentInput('recentLocations', targetLocation, setRecentLocations);
    }
    const finalSupplierId = (type === TransactionType.ORDER || type === TransactionType.INBOUND) ? supplierId : undefined;
    const finalExpectedDate = (type === TransactionType.ORDER && expectedDate) ? expectedDate : undefined;

    // Use attachmentUrls array for images
    // For backward compatibility, the backend logic handles splitting imageUrl vs metadata.images
    // Here we pass undefined for single imageUrl if we want to rely on the array, OR pass the first image.
    // The `useInventoryData` hook's `addTransaction` now accepts `attachmentUrls`.
    
    onSubmit(
        type, 
        finalItems, 
        note, 
        attachedImages[0] || undefined, // First image as legacy support, but full array passed below
        projectName || undefined,
        targetLocation || undefined,
        finalSupplierId,
        finalExpectedDate,
        transactionDate,
        attachedDocument || undefined,
        attachedImages // Pass full array
    );
    onClose();
  };

  const handleSelectMaterial = (material: Material) => {
    setSelectedMaterialId(material.id);
    setSearchTerm(`${material.name} (${material.spec})`);
    setIsDropdownOpen(false);
  };

  const getDayOfWeek = (dateStr: string) => {
      if (!dateStr) return '';
      const [y, m, d] = dateStr.split('-').map(Number);
      const date = new Date(y, m - 1, d);
      const days = ['일', '월', '화', '수', '목', '금', '토'];
      return days[date.getDay()];
  };

  const selectedMaterial = materials.find(m => m.id === selectedMaterialId);
  const isOutboundOrTransfer = type === TransactionType.OUTBOUND || type === TransactionType.TRANSFER;
  const currentMainStock = selectedMaterial?.quantity || 0;
  
  const maxStock = selectedMaterial?.maxStockLevel || 0;
  const deficit = Math.max(0, maxStock - currentMainStock);

  const mainQtyVal = parseInt(quantity) || 0;
  const isMainExceeded = selectedMaterial && isOutboundOrTransfer && mainQtyVal > currentMainStock && !editModeData;

  const filteredMaterials = materials.filter(m => {
    const term = searchTerm.toLowerCase();
    const combinedString = `${m.name} (${m.spec}) ${m.name} ${m.spec} ${m.category}`.toLowerCase();
    return combinedString.includes(term);
  }).sort(sortMaterialLogic);

  if (!isOpen) return null;

  const getTitle = () => {
      if (editModeData) return "작업 내역 수정 (재등록)";
      if (initialData) return initialData.materials.length > 1 ? `일괄 작업 (${initialData.materials.length}개)` : '빠른 작업 등록';
      return '새 작업 등록';
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end pointer-events-none">
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300 pointer-events-auto"
        onClick={onClose}
      />
      
      <div className="bg-white dark:bg-slate-800 w-full max-w-lg h-full shadow-2xl flex flex-col animate-slide-in-right relative z-50 pointer-events-auto border-l border-slate-200 dark:border-slate-700">
        {showPhotoWarning && (
            <div className="absolute inset-0 z-50 bg-white dark:bg-slate-800 flex flex-col items-center justify-center p-6 animate-fade-in text-center">
                <div className="bg-orange-100 dark:bg-orange-900/30 p-4 rounded-full mb-4">
                    <Camera size={32} className="text-orange-600 dark:text-orange-400" />
                </div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">사진을 등록하지 않으시겠습니까?</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mb-6 max-w-xs">현장 사진이나 명세서 사진을 첨부하면 추후 이력 관리에 큰 도움이 됩니다.</p>
                <div className="flex flex-col gap-3 w-full max-w-xs">
                    <button onClick={handleCameraClick} className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 shadow-lg shadow-blue-500/30 hover:bg-blue-700 transition-colors"><Camera size={18} /> 카메라 촬영</button>
                    <button onClick={handleGalleryClick} className="w-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 py-3 rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"><ImageIcon size={18} /> 앨범 (PDF/사진)</button>
                    <button onClick={handleSubmit} className="w-full text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 py-2 text-sm font-medium transition-colors">사진 없이 등록하기</button>
                </div>
            </div>
        )}

        <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-700 shrink-0">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white">{getTitle()}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full transition-colors text-slate-500 dark:text-slate-400"><X size={20} /></button>
        </div>

        <div className="p-4 md:p-6 overflow-y-auto flex-1 space-y-6 custom-scrollbar">
          {editModeData && (
              <div className="bg-amber-50 dark:bg-amber-900/30 border border-amber-100 dark:border-amber-800 p-3 rounded-lg flex gap-2 text-sm text-amber-800 dark:text-amber-200">
                  <AlertCircle size={16} className="mt-0.5 shrink-0"/>
                  <p>기존 내역을 취소하고 수정된 내용으로 <strong>새로 등록</strong>합니다.</p>
              </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">작업 유형</label>
              <div className="flex bg-slate-100 dark:bg-slate-700 p-1 rounded-lg overflow-x-auto">
                {Object.values(TransactionType).map((t) => (
                  <button key={t} onClick={() => setType(t)} className={`flex-1 py-2 px-1 text-sm font-medium rounded-md transition-all whitespace-nowrap ${type === t ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>{t}</button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 animate-fade-in">
                
                {/* Transaction Date Picker */}
                <div className="w-full">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                        <Calendar size={14} className="text-slate-500 dark:text-slate-400"/> 작업 일자
                    </label>
                    <div className="flex items-center gap-2">
                        <input
                            type="date"
                            value={transactionDate}
                            onChange={(e) => setTransactionDate(e.target.value)}
                            className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-500 outline-none bg-white dark:bg-slate-700 font-medium text-slate-700 dark:text-white"
                        />
                        <div className="shrink-0 w-12 text-center text-sm font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 py-2 rounded-lg border border-slate-200 dark:border-slate-600">
                            {transactionDate ? `(${getDayOfWeek(transactionDate)})` : '-'}
                        </div>
                    </div>
                </div>

                {(type === TransactionType.OUTBOUND || type === TransactionType.RETURN) && (
                    <div className="w-full">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                            <HardHat size={14} className={type === TransactionType.RETURN ? "text-cyan-500" : "text-orange-500"}/>
                            {type === TransactionType.RETURN ? '반납 현장명 (출처)' : '현장명 (프로젝트)'}
                        </label>
                        <input type="text" value={projectName} onChange={(e) => setProjectName(e.target.value)} list="project-suggestions" className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-500 outline-none bg-white dark:bg-slate-700 dark:text-white" placeholder={type === TransactionType.RETURN ? "예: A동 공사 현장" : "예: A동 리모델링 공사"} autoComplete="off"/>
                        <datalist id="project-suggestions">{recentProjects.map((p, i) => <option key={i} value={p} />)}</datalist>
                    </div>
                )}
                
                {(type === TransactionType.ORDER || type === TransactionType.INBOUND) && (
                    <div className="w-full">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1"><Users size={14} className="text-blue-500"/> 거래처 (공급자)</label>
                        <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-500 outline-none bg-white dark:bg-slate-700 dark:text-white">
                            <option value="">거래처 선택...</option>
                            {suppliers.map(s => (<option key={s.id} value={s.id}>{s.name}</option>))}
                        </select>
                    </div>
                )}

                {type === TransactionType.ORDER && (
                    <div className="w-full">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1"><Calendar size={14} className="text-blue-500"/> 입고 예정일 (선택)</label>
                        <input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-500 outline-none bg-white dark:bg-slate-700 dark:text-white"/>
                    </div>
                )}

                {type === TransactionType.TRANSFER && (
                    <div className="w-full bg-purple-50 dark:bg-purple-900/30 p-4 rounded-lg border border-purple-100 dark:border-purple-800">
                         <label className="block text-sm font-medium text-purple-900 dark:text-purple-200 mb-1 flex items-center gap-1"><MapPin size={14} className="text-purple-600 dark:text-purple-400"/> 이동할 위치 (도착지)</label>
                        <input type="text" value={targetLocation} onChange={(e) => setTargetLocation(e.target.value)} list="location-suggestions" className="w-full border border-purple-200 dark:border-purple-700 rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500 outline-none bg-white dark:bg-slate-700 dark:text-white" placeholder="예: 제2창고, 현장B" autoComplete="off"/>
                         <datalist id="location-suggestions">{recentLocations.map((l, i) => <option key={i} value={l} />)}</datalist>
                        <p className="text-xs text-purple-500 dark:text-purple-400 mt-1">선택된 자재들의 위치 정보가 이 곳으로 업데이트됩니다.</p>
                    </div>
                )}
            </div>

            {/* Multiple Images Upload & Preview */}
            {(attachedImages.length > 0 || attachedDocument || isUploading) && (
                <div className="relative flex flex-wrap gap-2 animate-fade-in">
                    {attachedImages.map((imgUrl, index) => (
                        <div key={index} className="relative group w-24 h-24">
                            {(imgUrl.toLowerCase().includes('.pdf') || imgUrl.startsWith('data:application/pdf')) ? (
                                <div className="h-full w-full bg-red-50 border border-red-200 rounded-lg flex flex-col items-center justify-center text-red-500 shadow-sm">
                                    <FileText size={24} className="mb-1" />
                                    <span className="text-[9px] font-bold">PDF</span>
                                </div>
                            ) : (
                                <img src={imgUrl} alt={`Attachment ${index}`} className="h-full w-full rounded-lg border border-slate-200 shadow-sm object-cover"/>
                            )}
                            <button 
                                type="button"
                                onClick={(e) => { 
                                    e.preventDefault(); 
                                    e.stopPropagation(); 
                                    setAttachedImages(prev => prev.filter((_, i) => i !== index));
                                }}
                                className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full shadow-md hover:bg-red-600 transition-colors cursor-pointer opacity-0 group-hover:opacity-100"
                            >
                                <X size={12} />
                            </button>
                        </div>
                    ))}
                    
                    {attachedDocument && (
                        <div className="relative group w-24 h-24 bg-slate-50 border border-slate-200 rounded-lg flex flex-col items-center justify-center text-slate-500 shadow-sm">
                            <FileText size={32} className="text-red-500 mb-1" />
                            <span className="text-[10px] font-medium">성적서 PDF</span>
                            <button 
                                type="button"
                                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setAttachedDocument(null); }}
                                className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full shadow-md hover:bg-red-600 transition-colors cursor-pointer opacity-0 group-hover:opacity-100"
                            >
                                <X size={12} />
                            </button>
                        </div>
                    )}
                    {isUploading && (
                        <div className="h-24 w-24 rounded-lg border border-slate-200 shadow-sm bg-slate-50 flex flex-col items-center justify-center text-slate-400">
                            <Loader2 size={24} className="animate-spin mb-2" />
                            <span className="text-xs">업로드 중...</span>
                        </div>
                    )}
                </div>
            )}

            <div className="flex flex-col gap-4">
              <div className="flex-1 relative">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">품목 검색</label>
                {isDropdownOpen && (<div className="fixed inset-0 z-10" onClick={() => setIsDropdownOpen(false)} />)}
                <div className="relative z-20">
                    <div className="relative">
                        <input type="text" placeholder="품목명 또는 규격 검색..." value={searchTerm} onChange={(e) => { setSearchTerm(e.target.value); setSelectedMaterialId(''); setIsDropdownOpen(true); }} onFocus={() => setIsDropdownOpen(true)} className={`w-full border rounded-lg pl-10 pr-10 py-2 focus:ring-2 focus:ring-brand-500 outline-none transition-all dark:bg-slate-700 dark:text-white ${selectedMaterialId ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 font-medium' : 'border-slate-300 dark:border-slate-600'}`}/>
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                            {selectedMaterialId && (<button onClick={() => { setSelectedMaterialId(''); setSearchTerm(''); setIsDropdownOpen(true); }} className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full"><X size={14} className="text-slate-500 dark:text-slate-400"/></button>)}
                            <ChevronDown className="text-slate-400" size={16} />
                        </div>
                    </div>
                </div>
                {isDropdownOpen && (
                  <div className="absolute z-30 w-full mt-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg shadow-xl max-h-60 overflow-y-auto custom-scrollbar">
                    {filteredMaterials.length === 0 ? (<div className="p-3 text-center text-sm text-slate-500 dark:text-slate-400">검색 결과가 없습니다.</div>) : (
                      filteredMaterials.map(m => (
                        <button key={m.id} onClick={() => handleSelectMaterial(m)} className="w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-600 border-b border-slate-50 dark:border-slate-600 last:border-0 flex justify-between items-center group">
                          <div><div className="text-sm font-medium text-slate-800 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400">{m.name}</div><div className="text-xs text-slate-500 dark:text-slate-400">[{m.category}] {m.spec}</div></div>
                          <div className="text-right"><div className="text-xs text-slate-400 group-hover:text-brand-500">재고: {m.quantity} {m.unit}</div>{m.location && <div className="text-[10px] text-slate-400">{m.location}</div>}</div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-2 items-start">
                <div className="relative flex-1">
                    <div className="flex justify-between items-center mb-1">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">수량</label>
                        {selectedMaterial && (
                            <div className="flex items-center gap-2 text-[11px]">
                                {maxStock > 0 && (
                                    <span className="text-slate-500 font-medium">
                                        목표: {maxStock}{selectedMaterial.unit}
                                        {type === TransactionType.ORDER && deficit > 0 && (
                                            <span 
                                                className="text-amber-600 ml-1 font-bold cursor-pointer hover:underline" 
                                                onClick={() => setQuantity(String(deficit))} 
                                                title="클릭시 부족분 자동입력"
                                            >
                                                (부족 {deficit})
                                            </span>
                                        )}
                                    </span>
                                )}
                                {maxStock > 0 && <span className="text-slate-300">|</span>}
                                <span className={`font-bold ${isOutboundOrTransfer && mainQtyVal > currentMainStock ? 'text-red-600' : 'text-blue-600'}`}>
                                    현재: {currentMainStock}
                                </span>
                            </div>
                        )}
                    </div>
                    <div className="flex items-center">
                        <button onClick={decrementQuantity} className="p-2.5 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-l-lg hover:bg-slate-200 dark:hover:bg-slate-600 active:bg-slate-300 dark:active:bg-slate-500 transition-colors text-slate-700 dark:text-slate-200"><Minus size={16} /></button>
                        <input
                            ref={quantityInputRef}
                            type="number"
                            min="1"
                            value={quantity}
                            onChange={(e) => setQuantity(e.target.value)}
                            onKeyDown={(e) => { if(e.key === '-' || e.key === 'e') e.preventDefault(); }}
                            onWheel={(e) => e.currentTarget.blur()}
                            className={`w-full border-y border-slate-300 dark:border-slate-600 py-2 text-center outline-none transition-all font-bold h-[42px] bg-white dark:bg-slate-700 dark:text-white ${isMainExceeded ? 'border-red-500 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 animate-shake z-10' : ''}`}
                        />
                        <button onClick={incrementQuantity} className="p-2.5 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-r-lg hover:bg-slate-200 dark:hover:bg-slate-600 active:bg-slate-300 dark:active:bg-slate-500 transition-colors text-slate-700 dark:text-slate-200"><Plus size={16} /></button>
                    </div>
                    {isMainExceeded && (<div className="absolute left-0 top-full mt-1.5 w-full z-20 animate-fade-in"><div className="bg-red-500 text-white text-[10px] rounded px-2 py-1 shadow-lg relative text-center"><div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-red-500 transform rotate-45"></div>보유량 초과</div></div>)}
                </div>
                <div className="mt-6">
                    <button onClick={handleAddItem} disabled={!selectedMaterialId} className="w-full md:w-auto bg-brand-600 text-white p-2.5 rounded-lg hover:bg-brand-700 transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center justify-center shadow-sm h-[42px]"><Plus size={20} /></button>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 min-h-[100px] border border-slate-100 dark:border-slate-600">
              <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-3 flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <span>추가된 항목 ({items.length})</span>
                  {items.length > 0 && (
                      <div className="flex items-center gap-2 w-full md:w-auto">
                          <button
                            onClick={handleSortItems}
                            className="bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-500 text-slate-500 dark:text-slate-300 px-2 py-1 rounded text-xs hover:bg-slate-50 dark:hover:bg-slate-500 flex items-center gap-1 mr-auto md:mr-0"
                            title="카테고리 > 이름 > 규격(내추럴) 순 정렬"
                          >
                              <ArrowDownAZ size={12} /> 정렬
                          </button>
                          <input
                            type="number"
                            min="1"
                            placeholder="일괄 수량"
                            value={batchItemQty}
                            onChange={(e) => setBatchItemQty(e.target.value)}
                            onKeyDown={(e) => { if(e.key === '-' || e.key === 'e') e.preventDefault(); }}
                            onWheel={(e) => e.currentTarget.blur()}
                            className="flex-1 md:w-20 px-2 py-1 text-xs border border-slate-200 dark:border-slate-600 rounded focus:border-brand-500 outline-none bg-white dark:bg-slate-700 dark:text-white"
                          />
                          <button onClick={handleBatchItemQuantityUpdate} className="text-xs bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-500 px-3 py-1 rounded hover:bg-slate-50 dark:hover:bg-slate-500 text-slate-600 dark:text-slate-200 whitespace-nowrap shadow-sm">적용</button>
                      </div>
                  )}
              </h4>
              {items.length === 0 ? (<p className="text-center text-slate-400 dark:text-slate-500 text-sm py-4">항목을 추가하거나 QR 스캔을 사용하세요.</p>) : (
                <ul className="space-y-2">
                  {items.map((item, idx) => {
                    const material = materials.find(m => m.id === item.materialId);
                    const currentItemStock = material?.quantity || 0;
                    const isItemExceeded = isOutboundOrTransfer && item.quantity > currentItemStock && !editModeData;

                    const maxStock = material?.maxStockLevel || 0;
                    const deficit = Math.max(0, maxStock - currentItemStock);
                    const isOrder = type === TransactionType.ORDER;

                    return (
                      <li key={idx} className="flex flex-col sm:flex-row sm:justify-between sm:items-center bg-white dark:bg-slate-700 p-3 rounded-lg border border-slate-200 dark:border-slate-600 shadow-sm animate-fade-in relative gap-3">
                        <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                                <span className="font-medium text-slate-800 dark:text-white">{material?.name || 'Unknown'}</span>
                                <span className="text-slate-500 dark:text-slate-400 text-xs">{material?.spec}</span>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className={`text-[10px] px-1.5 py-0.5 rounded border ${isItemExceeded ? 'text-red-600 bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 font-bold' : 'text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-600 border-slate-200 dark:border-slate-500'}`}>
                                    현재고: {currentItemStock}
                                </span>
                                {isOrder && maxStock > 0 && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded border border-blue-100 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center">
                                        목표: {maxStock}{material?.unit}
                                        <span className="text-slate-300 dark:text-slate-500 mx-1">|</span>
                                        {deficit > 0 ? (
                                            <button
                                                onClick={() => handleUpdateItemQuantity(idx, deficit)}
                                                className="font-bold text-amber-600 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 hover:underline cursor-pointer flex items-center gap-0.5"
                                                title="클릭하여 부족분만큼 수량 적용"
                                            >
                                                부족: {deficit} <span className="text-[9px] border border-amber-200 dark:border-amber-700 bg-white dark:bg-slate-700 rounded px-0.5 ml-0.5">적용</span>
                                            </button>
                                        ) : (
                                            <span className="text-emerald-500 font-medium">충분함</span>
                                        )}
                                    </span>
                                )}
                            </div>
                            {type === TransactionType.TRANSFER && item.fromLocation && (<div className="text-xs text-slate-400 flex items-center gap-1 mt-1"><MapPin size={10}/> from: {item.fromLocation}</div>)}
                        </div>
                        <div className="flex items-center gap-3 justify-end">
                          <div className={`flex items-center rounded-md overflow-hidden border ${isItemExceeded ? 'border-red-300 dark:border-red-700 ring-1 ring-red-300 dark:ring-red-700' : 'border-slate-300 dark:border-slate-600'}`}><button onClick={() => handleUpdateItemQuantity(idx, item.quantity - 1)} className="px-2 py-1.5 bg-slate-50 dark:bg-slate-600 hover:bg-slate-100 dark:hover:bg-slate-500 border-r border-slate-200 dark:border-slate-500 text-slate-600 dark:text-slate-300"><Minus size={12} /></button><input type="number" min="1" value={item.quantity} onChange={(e) => handleUpdateItemQuantity(idx, parseInt(e.target.value) || 0)} onWheel={(e) => e.currentTarget.blur()} className={`w-12 py-1 text-center text-sm font-bold outline-none bg-white dark:bg-slate-700 ${isItemExceeded ? 'text-red-700 dark:text-red-400' : 'text-slate-700 dark:text-white'}`} onClick={(e) => (e.target as HTMLInputElement).select()}/><button onClick={() => handleUpdateItemQuantity(idx, item.quantity + 1)} className="px-2 py-1.5 bg-slate-50 dark:bg-slate-600 hover:bg-slate-100 dark:hover:bg-slate-500 border-l border-slate-200 dark:border-slate-500 text-slate-600 dark:text-slate-300"><Plus size={12} /></button></div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 min-w-[2rem] text-center">{material?.unit}</div>
                          <button onClick={() => handleRemoveItem(idx)} className="text-slate-400 hover:text-red-500 p-2 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-md transition-colors"><Trash2 size={18} /></button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            
            <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">메모 및 첨부</label>
                    {!isUploading && (
                        <div className="flex items-center gap-2">
                            <button onClick={handleCameraClick} className="text-xs flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 bg-indigo-50 dark:bg-indigo-900/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 px-2 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 transition-colors font-medium"><Camera size={12} /> 촬영</button>
                            <button onClick={handleGalleryClick} className="text-xs flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-slate-800 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 transition-colors font-medium"><ImageIcon size={12} /> 사진(다중)</button>
                            <button onClick={handleDocumentClick} className="text-xs flex items-center gap-1 text-red-600 dark:text-red-400 hover:text-red-800 bg-red-50 dark:bg-red-900/30 hover:bg-red-100 dark:hover:bg-red-900/50 px-2 py-1.5 rounded-lg border border-red-200 dark:border-red-800 transition-colors font-medium"><FileText size={12} /> 성적서(PDF)</button>
                        </div>
                    )}
                </div>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 h-20 resize-none focus:ring-2 focus:ring-brand-500 outline-none bg-white dark:bg-slate-700 dark:text-white" placeholder="특이사항을 입력하세요."/>
                <input type="file" ref={cameraInputRef} className="hidden" accept="image/*" capture="environment" onChange={(e) => handleFileChange(e, 'image')} />
                <input type="file" ref={galleryInputRef} className="hidden" multiple accept="image/*,application/pdf" onChange={(e) => handleFileChange(e, 'image')} />
                <input type="file" ref={documentInputRef} className="hidden" accept="application/pdf" onChange={(e) => handleFileChange(e, 'pdf')} />
            </div>
          </div>
        </div>

        {errorMessage && (
          <div className="mx-4 mb-2 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-3 animate-scale-in">
            <AlertCircle size={20} className="text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="text-sm text-red-800 dark:text-red-200 whitespace-pre-wrap leading-relaxed font-medium">{errorMessage}</div>
          </div>
        )}

        <div className="p-4 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 flex justify-end gap-3 shrink-0">
          <button onClick={onClose} className="px-5 py-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg font-medium transition-colors">취소 (Esc)</button>
          <button onClick={handleSaveClick} disabled={items.length === 0 || (type === TransactionType.TRANSFER && !targetLocation) || isUploading} className="bg-brand-600 text-white px-5 py-2.5 rounded-lg hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-md flex items-center gap-2 transition-colors">{isUploading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}{isUploading ? '업로드 중...' : (editModeData ? '수정 완료' : (type === TransactionType.TRANSFER ? '이동 처리' : '저장 (Ctrl+Enter)'))}</button>
        </div>
      </div>
    </div>
  );
};

export default TransactionModal;