
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Transaction, TransactionItem, Material } from '../types';
import { X, CheckCircle, AlertTriangle, PackageCheck, Camera, Image as ImageIcon, RotateCcw, Loader2, ListChecks, ArrowDown, Hash, FileText, Filter, CheckSquare, Square } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface OrderReceiveInitialData {
    quantities: Record<string, number>;
    note: string;
    imageUrl?: string | null;
    documentUrl?: string | null;
}

interface OrderReceiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Transaction | null;
  materials: Material[];
  onConfirm: (originalOrder: Transaction, receivedItems: TransactionItem[], note: string, imageUrl?: string | null, documentUrl?: string | null) => Promise<void> | void;
  onFileUpload?: (file: File) => Promise<string>;
  initialData?: OrderReceiveInitialData | null;
}

// Natural Sort for Specs (e.g. 25A < 100A)
const naturalSort = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' }).compare;

const OrderReceiveModal: React.FC<OrderReceiveModalProps> = ({ isOpen, onClose, order, materials, onConfirm, onFileUpload, initialData }) => {
  const [receivedItems, setReceivedItems] = useState<TransactionItem[]>([]);
  const [note, setNote] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [attachedDocument, setAttachedDocument] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [batchQty, setBatchQty] = useState(''); // State for batch input
  const [viewFilter, setViewFilter] = useState<'all' | 'pending'>('all'); // 'all' or 'pending'

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const documentInputRef = useRef<HTMLInputElement>(null);

  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

  useEffect(() => {
    if (isOpen && order) {
      // Initialize items
      const initialItems = order.items.map(item => {
          // If editing (initialData exists), match by materialId
          const prefillQty = initialData?.quantities[item.materialId];
          return { ...item, quantity: prefillQty !== undefined ? prefillQty : 0 };
      });
      setReceivedItems(initialItems);
      
      // Initialize Meta
      if (initialData) {
          setNote(initialData.note);
          setAttachedImage(initialData.imageUrl || null);
          setAttachedDocument(initialData.documentUrl || null);
          // When editing, showing all items is usually better to see what was received
          setViewFilter('all'); 
      } else {
          const prefix = order.status === 'PARTIAL' ? '[잔여 입고]' : '[발주 입고]';
          setNote(`${prefix} ${order.note || ''}`);
          setAttachedImage(null);
          setAttachedDocument(null);
          // If partially completed and new receive, default to 'pending'
          if (order.status === 'PARTIAL') {
              setViewFilter('pending');
          } else {
              setViewFilter('all');
          }
      }
      
      setIsUploading(false);
      setIsSaving(false);
      setBatchQty('');
    }
  }, [isOpen, order, initialData]);

  // Display Sorting Logic: Keeps original index for state updates but displays sorted
  const sortedDisplayItems = useMemo(() => {
      if (!order) return [];
      
      // 1. Map to include metadata and original index
      const mapped = order.items.map((item, index) => {
          const material = materials.find(m => m.id === item.materialId);
          return {
              originalIndex: index,
              item,
              material
          };
      });

      // 2. Sort by Category -> Name -> Spec
      return mapped.sort((a, b) => {
          const matA = a.material;
          const matB = b.material;
          
          if (!matA) return 1;
          if (!matB) return -1;
          
          // Category
          const catDiff = matA.category.localeCompare(matB.category);
          if (catDiff !== 0) return catDiff;
          
          // Name
          const nameDiff = matA.name.localeCompare(matB.name);
          if (nameDiff !== 0) return nameDiff;
          
          // Spec (Natural Sort)
          return naturalSort(matA.spec || '', matB.spec || '');
      });
  }, [order, materials]);

  if (!isOpen || !order) return null;
  if (receivedItems.length !== order.items.length) return null;

  const getMaterialName = (material: Material | undefined) => {
    return material ? `${material.name} (${material.spec})` : 'Unknown Material';
  };

  // Uses originalIndex to update the correct item in the unsorted state array
  const handleQuantityChange = (originalIndex: number, val: string) => {
    const qty = parseInt(val);
    const newItems = [...receivedItems];
    if (newItems[originalIndex]) {
        newItems[originalIndex].quantity = isNaN(qty) ? 0 : qty;
        setReceivedItems(newItems);
    }
  };

  const fillRemainingAll = () => {
      const filledItems = receivedItems.map((item, idx) => {
          const originalItem = order.items[idx];
          const prevReceived = originalItem.receivedQuantity || 0;
          const remaining = Math.max(0, originalItem.quantity - prevReceived);
          
          return { ...item, quantity: remaining };
      });
      setReceivedItems(filledItems);
  };

  const applyBatchQuantity = () => {
      const qty = parseInt(batchQty);
      if (isNaN(qty) || qty < 0) return;
      
      const newItems = receivedItems.map((item, idx) => {
          const originalItem = order.items[idx];
          const prevReceived = originalItem.receivedQuantity || 0;
          const isCompleted = prevReceived >= originalItem.quantity;

          if (viewFilter === 'pending' && isCompleted) {
              return item; 
          }
          return { ...item, quantity: qty };
      });
      setReceivedItems(newItems);
  };

  const resetQuantities = () => {
      const newItems = receivedItems.map(item => ({ ...item, quantity: 0 }));
      setReceivedItems(newItems);
      setBatchQty('');
  };

  const handleCameraClick = () => cameraInputRef.current?.click();
  const handleGalleryClick = () => galleryInputRef.current?.click();
  const handleDocumentClick = () => documentInputRef.current?.click();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, fileType: 'image' | 'pdf') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (fileType === 'image' && !file.type.startsWith('image/') && file.type !== 'application/pdf') { alert("이미지 또는 PDF 파일만 가능합니다."); return; }
    if (fileType === 'pdf' && file.type !== 'application/pdf') { alert("PDF 파일만 가능합니다."); return; }

    if (onFileUpload) {
        setIsUploading(true);
        try {
            const url = await onFileUpload(file);
            if (fileType === 'image') setAttachedImage(url);
            else setAttachedDocument(url);
        } catch (error: any) {
            console.error("Upload failed", error);
            alert(error.message || "파일 업로드 실패");
        } finally {
            setIsUploading(false);
            if (e.target) e.target.value = '';
        }
    } else {
        const reader = new FileReader();
        reader.onloadend = () => { 
            const result = reader.result as string;
            if (fileType === 'image') setAttachedImage(result);
            else setAttachedDocument(result);
        };
        reader.readAsDataURL(file);
        if (e.target) e.target.value = '';
    }
  };

  const handleSubmit = async () => {
    try {
      if (receivedItems.every(i => i.quantity === 0)) { alert("입고할 수량을 입력해주세요."); return; }
      setIsSaving(true);
      await onConfirm(order, receivedItems, note, attachedImage || undefined, attachedDocument || undefined);
      onClose();
    } catch (e: any) {
      console.error(e);
      alert(`처리 오류: ${e.message || "오류가 발생했습니다."}`);
    } finally {
      setIsSaving(false);
    }
  };

  const isPartial = receivedItems.some((item, idx) => {
      const originalItem = order.items[idx];
      const previouslyReceived = originalItem.receivedQuantity || 0;
      const currentInput = item.quantity;
      const totalAfterThis = previouslyReceived + currentInput;
      return totalAfterThis < originalItem.quantity;
  });

  const isOver = receivedItems.some((item, idx) => {
      const originalItem = order.items[idx];
      const previouslyReceived = originalItem.receivedQuantity || 0;
      const currentInput = item.quantity;
      return (previouslyReceived + currentInput) > originalItem.quantity;
  });

  // Filter Logic
  const pendingCount = order.items.filter(i => (i.receivedQuantity || 0) < i.quantity).length;
  const totalCount = order.items.length;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl flex flex-col max-h-[90vh] animate-scale-in">
        <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900 rounded-t-2xl shrink-0">
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <PackageCheck size={20} className="text-blue-600"/>
            {initialData ? '입고 내역 수정' : (order.status === 'PARTIAL' ? '잔여 물품 입고 처리' : '발주 물품 검수 및 입고')}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"><X size={20} className="text-slate-500" /></button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          <div className="flex flex-col gap-4 mb-4">
              {initialData ? (
                  <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl text-sm text-amber-800 flex items-start gap-3">
                    <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-600"/>
                    <div>
                        <h4 className="font-bold mb-1">수정 모드 (재입력)</h4>
                        기존 입고 내역을 불러왔습니다. 수량을 수정하고 저장하면 <strong>이전 기록은 삭제되고 새 기록으로 대체</strong>됩니다.
                    </div>
                  </div>
              ) : (
                  <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl text-sm text-blue-800 flex items-start gap-3">
                    <CheckCircle size={20} className="mt-0.5 shrink-0 text-blue-600"/>
                    <div>
                        <h4 className="font-bold mb-1">입고 수량 확인</h4>
                        실제 도착한 수량을 입력하세요. 입력된 수량만큼 <strong>재고가 증가</strong>합니다.
                    </div>
                  </div>
              )}
              
              {/* Batch Controls */}
              <div className="bg-slate-50 dark:bg-slate-700/50 p-3 rounded-xl border border-slate-200 dark:border-slate-600">
                  <div className="flex flex-col md:flex-row gap-3">
                      {/* Input Section */}
                      <div className="flex items-center gap-2 w-full">
                          <div className="relative flex-1">
                              <Hash size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                              <input
                                type="number"
                                min="0"
                                placeholder="일괄 수량 입력"
                                value={batchQty}
                                onChange={(e) => setBatchQty(e.target.value)}
                                onKeyDown={(e) => { if(e.key === '-' || e.key === 'e') e.preventDefault(); }}
                                onWheel={(e) => e.currentTarget.blur()}
                                className="w-full pl-8 pr-2 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm outline-none focus:border-blue-500 dark:bg-slate-700 dark:text-slate-100"
                              />
                          </div>
                          <button onClick={applyBatchQuantity} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-blue-700 whitespace-nowrap shadow-sm">
                              적용
                          </button>
                      </div>

                      <div className="hidden md:block w-px bg-slate-300 mx-1"></div>

                      {/* Action Buttons Section */}
                      <div className="grid grid-cols-2 gap-2 w-full md:w-auto md:flex">
                          <button onClick={fillRemainingAll} className="bg-white border border-slate-300 text-slate-700 px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 flex items-center justify-center gap-1 shadow-sm md:whitespace-nowrap">
                              <ListChecks size={14} /> 잔여 수량 적용
                          </button>
                          <button onClick={resetQuantities} className="bg-white border border-slate-300 text-slate-700 px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 flex items-center justify-center gap-1 shadow-sm md:whitespace-nowrap">
                              <RotateCcw size={14} /> 초기화
                          </button>
                      </div>
                  </div>
              </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex gap-2 mb-3">
              <button 
                onClick={() => setViewFilter('all')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${viewFilter === 'all' ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'}`}
              >
                  {viewFilter === 'all' ? <CheckSquare size={14} /> : <Square size={14} />}
                  전체 품목 ({totalCount})
              </button>
              <button 
                onClick={() => setViewFilter('pending')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${viewFilter === 'pending' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'}`}
              >
                  {viewFilter === 'pending' ? <CheckSquare size={14} /> : <Square size={14} />}
                  미입고/잔여 품목 ({pendingCount})
              </button>
          </div>

          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                    <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-10">
                    <tr>
                        <th className="p-3 font-medium text-slate-600 dark:text-slate-400 min-w-[180px]">품목명 (규격)</th>
                        <th className="p-3 font-medium text-slate-600 dark:text-slate-400 text-center w-20">총 발주</th>
                        <th className="p-3 font-medium text-slate-600 dark:text-slate-400 text-center w-20">기 입고</th>
                        <th className="p-3 font-medium text-slate-600 dark:text-slate-400 text-center w-20">잔여</th>
                        <th className="p-3 font-medium text-slate-600 dark:text-slate-400 text-center w-32 bg-blue-50/50 dark:bg-blue-900/20">금일 입고 <ArrowDown size={12} className="inline ml-1 text-blue-400" /></th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {sortedDisplayItems.map(({ item, originalIndex, material }) => {
                        // Use originalIndex to fetch current input state
                        const receivedItem = receivedItems[originalIndex];
                        if (!receivedItem) return null;

                        const prevReceived = item.receivedQuantity || 0;
                        const remaining = Math.max(0, item.quantity - prevReceived);
                        const isFullyReceived = prevReceived >= item.quantity;
                        
                        // Filter Logic
                        if (viewFilter === 'pending' && isFullyReceived) {
                            return null;
                        }
                        
                        const willBeFullyReceived = (prevReceived + receivedItem.quantity) >= item.quantity;
                        const isOverReceived = (prevReceived + receivedItem.quantity) > item.quantity;
                        
                        return (
                        <tr key={originalIndex} className={`hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors ${isFullyReceived ? 'bg-slate-50/50 dark:bg-slate-700/30' : ''}`}>
                            <td className="p-3">
                                <div className={`font-medium ${isFullyReceived ? 'text-slate-400 line-through decoration-slate-300' : 'text-slate-800 dark:text-slate-200'}`}>
                                    {getMaterialName(material)}
                                </div>
                                {isFullyReceived && <span className="text-[10px] text-green-600 font-bold bg-green-50 px-1.5 py-0.5 rounded border border-green-100 inline-block mt-1">완료됨</span>}
                            </td>
                            <td className="p-3 text-center text-slate-500">{item.quantity}</td>
                            <td className="p-3 text-center text-slate-500">{prevReceived}</td>
                            <td className="p-3 text-center"><span className={`font-bold ${remaining > 0 ? 'text-orange-500' : 'text-slate-400'}`}>{remaining}</span></td>
                            <td className="p-3 bg-blue-50/20">
                                <div className="flex items-center justify-center">
                                    <input
                                        type="number"
                                        min="0"
                                        value={receivedItem.quantity === 0 ? '' : receivedItem.quantity}
                                        placeholder="0"
                                        onChange={(e) => handleQuantityChange(originalIndex, e.target.value)}
                                        onKeyDown={(e) => { if(e.key === '-' || e.key === 'e') e.preventDefault(); }}
                                        onWheel={(e) => e.currentTarget.blur()}
                                        className={`w-24 text-center border rounded-lg py-2 px-2 outline-none focus:ring-2 transition-all font-bold ${isOverReceived ? 'border-red-300 bg-red-50 focus:ring-red-500 text-red-600' : willBeFullyReceived ? 'border-emerald-300 bg-emerald-50 focus:ring-emerald-500 text-emerald-700' : receivedItem.quantity > 0 ? 'border-orange-300 bg-orange-50 focus:ring-orange-500 text-orange-700' : 'border-slate-300 focus:border-blue-500 focus:ring-blue-500'}`}
                                    />
                                </div>
                            </td>
                        </tr>
                        );
                    })}
                    {viewFilter === 'pending' && pendingCount === 0 && (
                        <tr>
                            <td colSpan={5} className="p-8 text-center text-slate-400">
                                <CheckCircle size={32} className="mx-auto mb-2 text-emerald-500 opacity-50" />
                                <p>모든 품목이 입고 완료되었습니다.</p>
                            </td>
                        </tr>
                    )}
                    </tbody>
                </table>
            </div>
          </div>

          <div className="mt-4 h-24 flex items-center overflow-hidden shrink-0">
            {isOver ? (<div className="flex items-center gap-2 text-red-600 text-sm font-medium bg-red-50 p-3 rounded-lg border border-red-100 w-full h-full shadow-sm animate-pulse-soft"><AlertTriangle size={24} className="shrink-0" /><span>입고 수량이 발주 잔량을 초과했습니다. 초과 입고로 처리됩니다.</span></div>) : isPartial ? (<div className="flex items-center gap-2 text-orange-600 text-sm font-medium bg-orange-50 p-3 rounded-lg border border-orange-100 w-full h-full shadow-sm"><RotateCcw size={24} className="shrink-0" /><span>일부 수량만 입고됩니다. 주문은 '일부 입고' 상태로 유지됩니다.</span></div>) : (<div className="flex items-center gap-2 text-emerald-600 text-sm font-medium bg-emerald-50 p-3 rounded-lg border border-emerald-100 w-full h-full shadow-sm"><CheckCircle size={24} className="shrink-0" /><span>모든 품목이 입고 완료 처리됩니다.</span></div>)}
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">입고 메모</label>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 h-20 resize-none focus:ring-2 focus:ring-blue-500 outline-none dark:bg-slate-700 dark:text-slate-100" placeholder="특이사항 (예: 파손으로 인한 반품 2ea, 부분 입고 등)"/>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">첨부 파일 (거래명세서/성적서/현장사진)</label>
              <div className="flex items-start gap-4">
                  {isUploading ? (<div className="flex items-center gap-2 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-500 w-full justify-center"><Loader2 size={18} className="animate-spin" /> 업로드 중...</div>) : (
                      <div className="flex items-center gap-2 w-full">
                          <button onClick={handleCameraClick} className="flex items-center justify-center gap-2 px-4 py-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-slate-600 transition-all flex-1 group shadow-sm"><Camera size={18} className="group-hover:text-blue-500" /> 촬영</button>
                          <button onClick={handleGalleryClick} className="flex items-center justify-center gap-2 px-4 py-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-slate-600 transition-all flex-1 group shadow-sm"><ImageIcon size={18} className="group-hover:text-blue-500" /> 앨범</button>
                          <button onClick={handleDocumentClick} className="flex items-center justify-center gap-2 px-4 py-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-slate-600 transition-all flex-1 group shadow-sm"><FileText size={18} className="group-hover:text-red-500" /> 성적서(PDF)</button>
                      </div>
                  )}
                  <input type="file" ref={cameraInputRef} className="hidden" accept="image/*" capture="environment" onChange={(e) => handleFileChange(e, 'image')} />
                  <input type="file" ref={galleryInputRef} className="hidden" accept="image/*,application/pdf" onChange={(e) => handleFileChange(e, 'image')} />
                  <input type="file" ref={documentInputRef} className="hidden" accept="application/pdf" onChange={(e) => handleFileChange(e, 'pdf')} />
              </div>
              
              <div className="flex flex-wrap gap-2 mt-3">
                {attachedImage && !isUploading && (
                    <div className="relative inline-block animate-fade-in group">
                        {/* PDF Preview in Image Slot */}
                        {(attachedImage.toLowerCase().includes('.pdf') || attachedImage.startsWith('data:application/pdf')) ? (
                            <div className="h-24 w-24 bg-red-50 border border-red-200 rounded-lg flex flex-col items-center justify-center text-red-500 shadow-sm">
                                <FileText size={32} className="mb-1" />
                                <span className="text-[10px] font-bold">PDF 명세서</span>
                            </div>
                        ) : (
                            <img src={attachedImage} alt="Attached" className="h-24 w-auto rounded-lg border border-slate-200 shadow-sm object-cover" />
                        )}
                        <button 
                            type="button"
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setAttachedImage(null); }}
                            className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full shadow hover:bg-red-600 transition-colors z-70 cursor-pointer"
                        >
                            <X size={12} />
                        </button>
                    </div>
                )}
                {attachedDocument && !isUploading && (
                    <div className="relative group w-24 h-24 bg-slate-50 border border-slate-200 rounded-lg flex flex-col items-center justify-center text-slate-500 shadow-sm animate-fade-in">
                        <FileText size={32} className="text-red-500 mb-1" />
                        <span className="text-[10px] font-medium">성적서 PDF</span>
                        <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setAttachedDocument(null); }}
                            className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full shadow hover:bg-red-600 transition-colors z-70 cursor-pointer"
                        >
                            <X size={12} />
                        </button>
                    </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="p-5 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 bg-slate-50 dark:bg-slate-900 rounded-b-2xl shrink-0">
            <button onClick={onClose} disabled={isSaving} className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg font-medium transition-colors text-sm disabled:opacity-50">취소</button>
            <button onClick={handleSubmit} disabled={isUploading || isSaving} className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 font-medium shadow-sm flex items-center gap-2 transition-colors text-sm disabled:opacity-50 min-w-[120px] justify-center">{isSaving ? <><Loader2 size={18} className="animate-spin" /> 처리 중...</> : <><CheckCircle size={18} /> {initialData ? '수정 완료 (재입고)' : (isPartial && !isOver ? '일부 입고 처리' : '입고 완료 처리')}</>}</button>
        </div>
      </div>
    </div>
  );
};

export default OrderReceiveModal;
