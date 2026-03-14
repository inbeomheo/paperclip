import React, { useEffect, useRef } from 'react';
import { Material, TransactionType, TransactionItem, Supplier, Transaction, TransactionCreateParams } from '../types';
import { X, Plus, Minus, Save, Search, ChevronDown, HardHat, MapPin, Users, AlertCircle, Camera, Image as ImageIcon, Loader2, Calendar, FileText } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { SELECT } from '../utils';
import { useTransactionFormState } from './transactions/hooks/useTransactionFormState';
import { useTransactionAttachments } from './transactions/hooks/useTransactionAttachments';
import TransactionItemEditor from './transactions/TransactionItemEditor';
import AttachmentPreview from './transactions/AttachmentPreview';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  materials: Material[];
  suppliers: Supplier[];
  onSubmit: (params: TransactionCreateParams) => void | Promise<void>;
  initialData?: { type: TransactionType; materials: Material[] } | null;
  editModeData?: Transaction | null;
  onFileUpload?: (file: File) => Promise<string>;
  initialDate?: string | null;
}

const TransactionModal: React.FC<TransactionModalProps> = ({ isOpen, onClose, materials, suppliers, onSubmit, initialData, editModeData, onFileUpload, initialDate }) => {
  const form = useTransactionFormState({ isOpen, materials, initialData, editModeData, initialDate });
  const attachments = useTransactionAttachments({ isOpen, editModeData, onFileUpload });

  // ESC key to close
  useEscapeKey(isOpen, onClose);

  // Initialize attachments when modal opens with edit data
  useEffect(() => {
    if (isOpen) {
      if (editModeData) {
        attachments.initFromEditData(editModeData);
      } else if (!initialData || initialData.materials.length === 0) {
        attachments.resetAttachments();
      } else {
        attachments.resetAttachments();
      }
      attachments.setShowPhotoWarning(false);
    }
  }, [isOpen, editModeData, initialData]);

  // Ctrl+Enter 저장 - ref로 stale closure 방지
  const handleSaveRef = useRef<() => void>(() => {});
  useEffect(() => {
    handleSaveRef.current = handleSaveClick;
  });

  // Ctrl+Enter to save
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

  const handleSaveClick = () => {
    if (!form.validateInputs()) return;
    if (
      attachments.attachedImages.length === 0 &&
      !attachments.attachedDocument &&
      (form.type === TransactionType.INBOUND || form.type === TransactionType.OUTBOUND || form.type === TransactionType.RETURN)
    ) {
      attachments.setShowPhotoWarning(true);
      return;
    }
    handleSubmit();
  };

  const handleSubmit = () => {
    const finalItems = form.items.filter(i => i.quantity > 0);
    if ((form.type === TransactionType.OUTBOUND || form.type === TransactionType.RETURN) && form.projectName) {
      form.saveRecentInput('recentProjects', form.projectName, form.setRecentProjects);
    }
    if (form.type === TransactionType.TRANSFER && form.targetLocation) {
      form.saveRecentInput('recentLocations', form.targetLocation, form.setRecentLocations);
    }
    const finalSupplierId = (form.type === TransactionType.ORDER || form.type === TransactionType.INBOUND) ? form.supplierId : undefined;
    const finalExpectedDate = (form.type === TransactionType.ORDER && form.expectedDate) ? form.expectedDate : undefined;

    onSubmit({
      type: form.type,
      items: finalItems,
      note: form.note,
      imageUrl: attachments.attachedImages[0] || undefined,
      projectName: form.projectName || undefined,
      targetLocation: form.targetLocation || undefined,
      supplierId: finalSupplierId,
      expectedDate: finalExpectedDate,
      customDate: form.transactionDate,
      documentUrl: attachments.attachedDocument || undefined,
      attachmentUrls: attachments.attachedImages,
    });
    onClose();
  };

  if (!isOpen) return null;

  const getTitle = () => {
    if (editModeData) return '작업 내역 수정 (재등록)';
    if (initialData) return initialData.materials.length > 1 ? `일괄 작업 (${initialData.materials.length}개)` : '빠른 작업 등록';
    return '새 작업 등록';
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end pointer-events-none">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300 pointer-events-auto" onClick={onClose} />

      <div className="bg-white dark:bg-slate-800 w-full max-w-lg h-full shadow-2xl flex flex-col animate-slide-in-right relative z-50 pointer-events-auto border-l border-slate-200 dark:border-slate-700">
        {/* Photo Warning Overlay */}
        {attachments.showPhotoWarning && (
          <div className="absolute inset-0 z-[60] bg-white dark:bg-slate-800 flex flex-col items-center justify-center p-6 animate-fade-in text-center">
            <div className="bg-orange-100 dark:bg-orange-900/30 p-4 rounded-full mb-4">
              <Camera size={32} className="text-orange-600 dark:text-orange-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">사진을 등록하지 않으시겠습니까?</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-6 max-w-xs">현장 사진이나 명세서 사진을 첨부하면 추후 이력 관리에 큰 도움이 됩니다.</p>
            <div className="flex flex-col gap-3 w-full max-w-xs">
              <button onClick={attachments.handleCameraClick} className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 shadow-lg shadow-blue-500/30 hover:bg-blue-700 transition-colors"><Camera size={18} /> 카메라 촬영</button>
              <button onClick={attachments.handleGalleryClick} className="w-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 py-3 rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"><ImageIcon size={18} /> 앨범 (PDF/사진)</button>
              <button onClick={handleSubmit} className="w-full text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 py-2 text-sm font-medium transition-colors">사진 없이 등록하기</button>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="p-4 border-b border-slate-200/60 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-700 shrink-0">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white">{getTitle()}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full transition-colors text-slate-500 dark:text-slate-400"><X size={20} /></button>
        </div>

        {/* Body */}
        <div className="p-4 md:p-6 overflow-y-auto flex-1 space-y-6 custom-scrollbar">
          {editModeData && (
            <div className="bg-amber-50 dark:bg-amber-900/30 border border-amber-100 dark:border-amber-800 p-3 rounded-lg flex gap-2 text-sm text-amber-800 dark:text-amber-200">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <p>기존 내역을 취소하고 수정된 내용으로 <strong>새로 등록</strong>합니다.</p>
            </div>
          )}

          <div className="space-y-4">
            {/* Transaction Type Selector */}
            <div>
              <label id="tx-type-label" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">작업 유형</label>
              <div className="flex bg-slate-100 dark:bg-slate-700 p-1 rounded-lg overflow-x-auto" role="radiogroup" aria-labelledby="tx-type-label">
                {Object.values(TransactionType).map((t) => (
                  <button key={t} onClick={() => form.setType(t)} role="radio" aria-checked={form.type === t} className={`flex-1 py-2 px-1 text-sm font-medium rounded-md transition-all whitespace-nowrap ${form.type === t ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>{t}</button>
                ))}
              </div>
            </div>

            {/* Conditional Fields */}
            <div className="grid grid-cols-1 gap-4 animate-fade-in">
              {/* Date Picker */}
              <div className="w-full">
                <label htmlFor="tx-date" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                  <Calendar size={14} className="text-slate-500 dark:text-slate-400" /> 작업 일자
                </label>
                <div className="flex items-center gap-2">
                  <input id="tx-date" type="date" value={form.transactionDate} onChange={(e) => form.setTransactionDate(e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-500 outline-none bg-white dark:bg-slate-700 font-medium text-slate-700 dark:text-white" />
                  <div className="shrink-0 w-12 text-center text-sm font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 py-2 rounded-lg border border-slate-200/60 dark:border-slate-600">
                    {form.transactionDate ? `(${form.getDayOfWeek(form.transactionDate)})` : '-'}
                  </div>
                </div>
              </div>

              {/* Project Name (Outbound/Return) */}
              {(form.type === TransactionType.OUTBOUND || form.type === TransactionType.RETURN) && (
                <div className="w-full">
                  <label htmlFor="tx-projectName" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                    <HardHat size={14} className={form.type === TransactionType.RETURN ? 'text-cyan-500' : 'text-orange-500'} />
                    {form.type === TransactionType.RETURN ? '반납 현장명 (출처)' : '현장명 (프로젝트)'}
                  </label>
                  <input id="tx-projectName" type="text" value={form.projectName} onChange={(e) => form.setProjectName(e.target.value)} list="project-suggestions" className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-500 outline-none bg-white dark:bg-slate-700 dark:text-white" placeholder={form.type === TransactionType.RETURN ? '예: A동 공사 현장' : '예: A동 리모델링 공사'} autoComplete="off" />
                  <datalist id="project-suggestions">{form.recentProjects.map((p, i) => <option key={i} value={p} />)}</datalist>
                </div>
              )}

              {/* Supplier (Order/Inbound) */}
              {(form.type === TransactionType.ORDER || form.type === TransactionType.INBOUND) && (
                <div className="w-full">
                  <label htmlFor="tx-supplier" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1"><Users size={14} className="text-blue-500" /> 거래처 (공급자)</label>
                  <select id="tx-supplier" value={form.supplierId} onChange={(e) => form.setSupplierId(e.target.value)} className={`w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-500 outline-none ${SELECT.base}`}>
                    <option value="" className={SELECT.option}>거래처 선택...</option>
                    {suppliers.map(s => (<option key={s.id} value={s.id} className={SELECT.option}>{s.name}</option>))}
                  </select>
                </div>
              )}

              {/* Expected Date (Order only) */}
              {form.type === TransactionType.ORDER && (
                <div className="w-full">
                  <label htmlFor="tx-expectedDate" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1"><Calendar size={14} className="text-blue-500" /> 입고 예정일 (선택)</label>
                  <input id="tx-expectedDate" type="date" value={form.expectedDate} onChange={(e) => form.setExpectedDate(e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-500 outline-none bg-white dark:bg-slate-700 dark:text-white" />
                </div>
              )}

              {/* Target Location (Transfer) */}
              {form.type === TransactionType.TRANSFER && (
                <div className="w-full bg-purple-50 dark:bg-purple-900/30 p-4 rounded-lg border border-purple-100 dark:border-purple-800">
                  <label htmlFor="tx-targetLocation" className="block text-sm font-medium text-purple-900 dark:text-purple-200 mb-1 flex items-center gap-1"><MapPin size={14} className="text-purple-600 dark:text-purple-400" /> 이동할 위치 (도착지)</label>
                  <input id="tx-targetLocation" aria-required="true" type="text" value={form.targetLocation} onChange={(e) => form.setTargetLocation(e.target.value)} list="location-suggestions" className="w-full border border-purple-200 dark:border-purple-700 rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500 outline-none bg-white dark:bg-slate-700 dark:text-white" placeholder="예: 제2창고, 현장B" autoComplete="off" />
                  <datalist id="location-suggestions">{form.recentLocations.map((l, i) => <option key={i} value={l} />)}</datalist>
                  <p className="text-xs text-purple-500 dark:text-purple-400 mt-1">선택된 자재들의 위치 정보가 이 곳으로 업데이트됩니다.</p>
                </div>
              )}
            </div>

            {/* Attachment Preview */}
            <AttachmentPreview
              attachedImages={attachments.attachedImages}
              attachedDocument={attachments.attachedDocument}
              isUploading={attachments.isUploading}
              onRemoveImage={(index) => attachments.setAttachedImages(prev => prev.filter((_, i) => i !== index))}
              onRemoveDocument={() => attachments.setAttachedDocument(null)}
            />

            {/* Material Search & Quantity */}
            <div className="flex flex-col gap-4">
              <div className="flex-1 relative">
                <label htmlFor="tx-materialSearch" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">품목 검색</label>
                {form.isDropdownOpen && (<div className="fixed inset-0 z-10" onClick={() => form.setIsDropdownOpen(false)} />)}
                <div className="relative z-20">
                  <div className="relative">
                    <input id="tx-materialSearch" type="text" placeholder="품목명 또는 규격 검색..." value={form.searchTerm} onChange={(e) => { form.setSearchTerm(e.target.value); form.setSelectedMaterialId(''); form.setIsDropdownOpen(true); }} onFocus={() => form.setIsDropdownOpen(true)} role="combobox" aria-expanded={form.isDropdownOpen} aria-autocomplete="list" className={`w-full border rounded-lg pl-10 pr-10 py-2 focus:ring-2 focus:ring-brand-500 outline-none transition-all dark:bg-slate-700 dark:text-white ${form.selectedMaterialId ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 font-medium' : 'border-slate-300 dark:border-slate-600'}`} />
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                      {form.selectedMaterialId && (<button onClick={() => { form.setSelectedMaterialId(''); form.setSearchTerm(''); form.setIsDropdownOpen(true); }} className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full"><X size={14} className="text-slate-500 dark:text-slate-400" /></button>)}
                      <ChevronDown className="text-slate-400" size={16} />
                    </div>
                  </div>
                </div>
                {form.isDropdownOpen && (
                  <div className="absolute z-30 w-full mt-1 bg-white dark:bg-slate-700 border border-slate-200/60 dark:border-slate-600 rounded-lg shadow-float max-h-60 overflow-y-auto custom-scrollbar">
                    {form.filteredMaterials.length === 0 ? (<div className="p-3 text-center text-sm text-slate-500 dark:text-slate-400">검색 결과가 없습니다.</div>) : (
                      form.filteredMaterials.map(m => (
                        <button key={m.id} onClick={() => form.handleSelectMaterial(m)} className="w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-600 border-b border-slate-200/60 dark:border-slate-600 last:border-0 flex justify-between items-center group">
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
                    <label htmlFor="tx-quantity" className="block text-sm font-medium text-slate-700 dark:text-slate-300">수량</label>
                    {form.selectedMaterial && (
                      <div className="flex items-center gap-2 text-[11px]">
                        {form.maxStock > 0 && (
                          <span className="text-slate-500 font-medium">
                            목표: {form.maxStock}{form.selectedMaterial.unit}
                            {form.type === TransactionType.ORDER && form.deficit > 0 && (
                              <span className="text-amber-600 ml-1 font-bold cursor-pointer hover:underline" onClick={() => form.setQuantity(String(form.deficit))} title="클릭시 부족분 자동입력">
                                (부족 {form.deficit})
                              </span>
                            )}
                          </span>
                        )}
                        {form.maxStock > 0 && <span className="text-slate-300">|</span>}
                        <span className={`font-bold ${form.isOutboundOrTransfer && form.mainQtyVal > form.currentMainStock ? 'text-red-600' : 'text-blue-600'}`}>
                          현재: {form.currentMainStock}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center">
                    <button onClick={form.decrementQuantity} className="p-2.5 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-l-lg hover:bg-slate-200 dark:hover:bg-slate-600 active:bg-slate-300 dark:active:bg-slate-500 transition-colors text-slate-700 dark:text-slate-200"><Minus size={16} /></button>
                    <input
                      id="tx-quantity"
                      ref={form.quantityInputRef}
                      type="number"
                      min="1"
                      aria-required="true"
                      value={form.quantity}
                      onChange={(e) => form.setQuantity(e.target.value)}
                      onKeyDown={(e) => { if (e.key === '-' || e.key === 'e') e.preventDefault(); }}
                      onWheel={(e) => e.currentTarget.blur()}
                      className={`w-full border-y border-slate-300 dark:border-slate-600 py-2 text-center outline-none transition-all font-bold h-[42px] bg-white dark:bg-slate-700 dark:text-white ${form.isMainExceeded ? 'border-red-500 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 animate-shake z-10' : ''}`}
                    />
                    <button onClick={form.incrementQuantity} className="p-2.5 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-r-lg hover:bg-slate-200 dark:hover:bg-slate-600 active:bg-slate-300 dark:active:bg-slate-500 transition-colors text-slate-700 dark:text-slate-200"><Plus size={16} /></button>
                  </div>
                  {form.isMainExceeded && (<div className="absolute left-0 top-full mt-1.5 w-full z-20 animate-fade-in"><div className="bg-red-500 text-white text-[10px] rounded px-2 py-1 shadow-lg relative text-center"><div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-red-500 transform rotate-45"></div>보유량 초과</div></div>)}
                </div>
                <div className="mt-6">
                  <button onClick={form.handleAddItem} disabled={!form.selectedMaterialId} className="w-full md:w-auto bg-brand-600 text-white p-2.5 rounded-lg hover:bg-brand-700 transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center justify-center shadow-sm h-[42px]"><Plus size={20} /></button>
                </div>
              </div>
            </div>

            {/* Item Editor */}
            <TransactionItemEditor
              items={form.items}
              materials={materials}
              type={form.type}
              editModeData={!!editModeData}
              batchItemQty={form.batchItemQty}
              setBatchItemQty={form.setBatchItemQty}
              onUpdateItemQuantity={form.handleUpdateItemQuantity}
              onRemoveItem={form.handleRemoveItem}
              onBatchUpdate={form.handleBatchItemQuantityUpdate}
              onSort={form.handleSortItems}
            />

            {/* Note & Attachments */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <label htmlFor="tx-note" className="block text-sm font-medium text-slate-700 dark:text-slate-300">메모 및 첨부</label>
                {!attachments.isUploading && (
                  <div className="flex items-center gap-2">
                    <button onClick={attachments.handleCameraClick} className="text-xs flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 bg-indigo-50 dark:bg-indigo-900/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 px-2 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 transition-colors font-medium"><Camera size={12} /> 촬영</button>
                    <button onClick={attachments.handleGalleryClick} className="text-xs flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-slate-800 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 px-2 py-1.5 rounded-lg border border-slate-200/60 dark:border-slate-600 transition-colors font-medium"><ImageIcon size={12} /> 사진(다중)</button>
                    <button onClick={attachments.handleDocumentClick} className="text-xs flex items-center gap-1 text-red-600 dark:text-red-400 hover:text-red-800 bg-red-50 dark:bg-red-900/30 hover:bg-red-100 dark:hover:bg-red-900/50 px-2 py-1.5 rounded-lg border border-red-200 dark:border-red-800 transition-colors font-medium"><FileText size={12} /> 성적서(PDF)</button>
                  </div>
                )}
              </div>
              <textarea id="tx-note" value={form.note} onChange={(e) => form.setNote(e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 h-20 resize-none focus:ring-2 focus:ring-brand-500 outline-none bg-white dark:bg-slate-700 dark:text-white" placeholder="특이사항을 입력하세요." />
              <input type="file" ref={attachments.cameraInputRef} className="hidden" accept="image/*" capture="environment" onChange={(e) => attachments.handleFileChange(e, 'image')} />
              <input type="file" ref={attachments.galleryInputRef} className="hidden" multiple accept="image/*,application/pdf" onChange={(e) => attachments.handleFileChange(e, 'image')} />
              <input type="file" ref={attachments.documentInputRef} className="hidden" accept="application/pdf" onChange={(e) => attachments.handleFileChange(e, 'pdf')} />
            </div>
          </div>
        </div>

        {/* Error Message */}
        {form.errorMessage && (
          <div id="tx-form-error" role="alert" className="mx-4 mb-2 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-3 animate-scale-in">
            <AlertCircle size={20} className="text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="text-sm text-red-800 dark:text-red-200 whitespace-pre-wrap leading-relaxed font-medium">{form.errorMessage}</div>
          </div>
        )}

        {/* Footer */}
        <div className="p-4 border-t border-slate-200/60 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 flex justify-end gap-3 shrink-0">
          <button onClick={onClose} className="px-5 py-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg font-medium transition-colors">취소 (Esc)</button>
          <button onClick={handleSaveClick} disabled={form.items.length === 0 || (form.type === TransactionType.TRANSFER && !form.targetLocation) || attachments.isUploading} className="bg-brand-600 text-white px-5 py-2.5 rounded-lg hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-md flex items-center gap-2 transition-colors">
            {attachments.isUploading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
            {attachments.isUploading ? '업로드 중...' : (editModeData ? '수정 완료' : (form.type === TransactionType.TRANSFER ? '이동 처리' : '저장 (Ctrl+Enter)'))}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TransactionModal;
