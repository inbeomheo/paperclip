
import React, { useState, useEffect } from 'react';
import { Supplier, Material, MaterialCategory } from '../types';
import { X, Save, CheckSquare, Square, MapPin, Truck, AlertCircle, Hash, StickyNote, Package } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface BulkEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCount: number;
  suppliers: Supplier[];
  onConfirm: (updates: Partial<Material>) => void;
}

const BulkEditModal: React.FC<BulkEditModalProps> = ({ isOpen, onClose, selectedCount, suppliers, onConfirm }) => {
  const [showConfirm, setShowConfirm] = useState(false);
  const [enableLocation, setEnableLocation] = useState(false);
  const [location, setLocation] = useState('');

  const [enableSupplier, setEnableSupplier] = useState(false);
  const [supplierId, setSupplierId] = useState('');

  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

  const [enableCategory, setEnableCategory] = useState(false);
  const [category, setCategory] = useState<MaterialCategory>(MaterialCategory.OTHER);

  const [enableMinStock, setEnableMinStock] = useState(false);
  const [minStock, setMinStock] = useState<string>('10'); 

  const [enableMaxStock, setEnableMaxStock] = useState(false);
  const [maxStock, setMaxStock] = useState<string>('100'); 

  const [enableQuantity, setEnableQuantity] = useState(false);
  const [quantity, setQuantity] = useState<string>('0');

  const [enableNote, setEnableNote] = useState(false);
  const [note, setNote] = useState('');

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
        setShowConfirm(false);
        setEnableLocation(false);
        setLocation('');
        setEnableSupplier(false);
        setSupplierId('');
        setEnableCategory(false);
        setCategory(MaterialCategory.OTHER);
        setEnableMinStock(false);
        setMinStock('');
        setEnableMaxStock(false);
        setMaxStock('');
        setEnableQuantity(false);
        setQuantity('');
        setEnableNote(false);
        setNote('');
    }
  }, [isOpen]);

  // Auto-enable checkboxes when user interacts with inputs
  const handleLocationChange = (val: string) => {
      setLocation(val);
      if (!enableLocation) setEnableLocation(true);
  };

  const handleSupplierChange = (val: string) => {
      setSupplierId(val);
      if (!enableSupplier) setEnableSupplier(true);
  };

  const handleCategoryChange = (val: MaterialCategory) => {
      setCategory(val);
      if (!enableCategory) setEnableCategory(true);
  };

  const handleMinStockChange = (val: string) => {
      setMinStock(val);
      if (!enableMinStock) setEnableMinStock(true);
  };

  const handleMaxStockChange = (val: string) => {
      setMaxStock(val);
      if (!enableMaxStock) setEnableMaxStock(true);
  };

  const handleQuantityChange = (val: string) => {
      setQuantity(val);
      if (!enableQuantity) setEnableQuantity(true);
  };

  const handleNoteChange = (val: string) => {
      setNote(val);
      if (!enableNote) setEnableNote(true);
  };

  if (!isOpen) return null;

  const hasChanges = enableLocation || enableSupplier || enableCategory || enableMinStock || enableMaxStock || enableQuantity || enableNote;

  // 변경 요약 텍스트 생성
  const getChangeSummary = (): string[] => {
    const lines: string[] = [];
    if (enableNote) lines.push(`비고(메모) → ${note || '(삭제)'}`);
    if (enableCategory) lines.push(`카테고리 → ${category}`);
    if (enableLocation) lines.push(`보관 위치 → ${location || '(비움)'}`);
    if (enableSupplier) {
        const supplierName = suppliers.find(s => s.id === supplierId)?.name || '(미지정)';
        lines.push(`기본 거래처 → ${supplierName}`);
    }
    if (enableQuantity) lines.push(`현재 재고 수량 → ${quantity}`);
    if (enableMinStock) lines.push(`최소 안전재고 → ${minStock}`);
    if (enableMaxStock) lines.push(`최대 목표재고 → ${maxStock}`);
    return lines;
  };

  const handleSave = () => {
    if (!showConfirm) {
        setShowConfirm(true);
        return;
    }

    const updates: Partial<Material> = {};

    if (enableLocation) updates.location = location;
    if (enableSupplier) updates.defaultSupplierId = supplierId;
    if (enableCategory) updates.category = category;
    if (enableNote) updates.note = note;

    if (enableMinStock) {
        const val = parseInt(minStock);
        updates.minStockLevel = isNaN(val) ? 0 : val;
    }

    if (enableMaxStock) {
        const val = parseInt(maxStock);
        updates.maxStockLevel = isNaN(val) ? 0 : val;
    }

    if (enableQuantity) {
        const val = parseInt(quantity);
        updates.quantity = isNaN(val) ? 0 : val;
    }

    if (Object.keys(updates).length === 0) {
        return;
    }

    onConfirm(updates);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-80 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh] animate-scale-in">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-700 shrink-0 rounded-t-2xl">
          <div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                일괄 수정
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">선택된 <span className="font-bold text-blue-600 dark:text-blue-400">{selectedCount}개</span> 항목의 정보를 한 번에 변경합니다.</p>
          </div>
          <button onClick={onClose} aria-label="닫기" className="p-2 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none">
            <X size={20} className="text-slate-500 dark:text-slate-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 bg-white dark:bg-slate-800">

            {!hasChanges && (
                <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-800 rounded-lg p-3 flex items-start gap-2 text-sm text-blue-800 dark:text-blue-300">
                    <AlertCircle size={16} className="mt-0.5 shrink-0"/>
                    <p>변경하려는 항목의 값을 입력하거나 체크박스를 선택하세요.</p>
                </div>
            )}

            {/* Note Section */}
            <div className={`p-4 rounded-xl border transition-all ${enableNote ? 'bg-white dark:bg-slate-800 border-blue-500 shadow-sm ring-1 ring-blue-200 dark:ring-blue-800' : 'bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600'}`}>
                <div className="flex items-center gap-3 mb-3 cursor-pointer select-none" onClick={() => setEnableNote(!enableNote)}>
                    {enableNote ? <CheckSquare className="text-blue-600 dark:text-blue-400" size={20} /> : <Square className="text-slate-400" size={20} />}
                    <span className={`font-bold ${enableNote ? 'text-slate-800 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>비고(메모) 일괄 변경</span>
                </div>
                <div className="pl-8 animate-fade-in">
                    <div className="relative">
                        <StickyNote className="absolute left-3 top-3 text-slate-400" size={16} />
                        <textarea
                            value={note}
                            onChange={(e) => handleNoteChange(e.target.value)}
                            className={`w-full pl-9 pr-3 py-2 border rounded-lg outline-none transition-colors h-20 resize-none text-sm ${enableNote ? 'border-blue-300 dark:border-blue-600 focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 dark:text-white' : 'border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-600 dark:text-slate-300'}`}
                            placeholder="새 비고 내용 입력 (비우면 삭제됨)"
                        />
                    </div>
                </div>
            </div>

            {/* Category Section */}
            <div className={`p-4 rounded-xl border transition-all ${enableCategory ? 'bg-white dark:bg-slate-800 border-blue-500 shadow-sm ring-1 ring-blue-200 dark:ring-blue-800' : 'bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600'}`}>
                <div className="flex items-center gap-3 mb-3 cursor-pointer select-none" onClick={() => setEnableCategory(!enableCategory)}>
                    {enableCategory ? <CheckSquare className="text-blue-600 dark:text-blue-400" size={20} /> : <Square className="text-slate-400" size={20} />}
                    <span className={`font-bold ${enableCategory ? 'text-slate-800 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>카테고리 변경</span>
                </div>
                <div className="pl-8 animate-fade-in">
                    <div className="relative">
                        <Package className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
                        <select
                            value={category}
                            onChange={(e) => handleCategoryChange(e.target.value as MaterialCategory)}
                            className={`w-full pl-9 pr-3 py-2.5 border rounded-lg outline-none appearance-none transition-colors ${enableCategory ? 'border-blue-300 dark:border-blue-600 focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 dark:text-white' : 'border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-600 dark:text-slate-300'}`}
                        >
                            {Object.values(MaterialCategory).map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Location Section */}
            <div className={`p-4 rounded-xl border transition-all ${enableLocation ? 'bg-white dark:bg-slate-800 border-blue-500 shadow-sm ring-1 ring-blue-200 dark:ring-blue-800' : 'bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600'}`}>
                <div className="flex items-center gap-3 mb-3 cursor-pointer select-none" onClick={() => setEnableLocation(!enableLocation)}>
                    {enableLocation ? <CheckSquare className="text-blue-600 dark:text-blue-400" size={20} /> : <Square className="text-slate-400" size={20} />}
                    <span className={`font-bold ${enableLocation ? 'text-slate-800 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>보관 위치 변경</span>
                </div>
                <div className="pl-8 animate-fade-in">
                    <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
                        <input
                            type="text"
                            value={location}
                            onChange={(e) => handleLocationChange(e.target.value)}
                            className={`w-full pl-9 pr-3 py-2.5 border rounded-lg outline-none transition-colors ${enableLocation ? 'border-blue-300 dark:border-blue-600 focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 dark:text-white' : 'border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-600 dark:text-slate-300'}`}
                            placeholder="새 위치 입력 (예: 창고 A-1)"
                        />
                    </div>
                </div>
            </div>

            {/* Supplier Section */}
            <div className={`p-4 rounded-xl border transition-all ${enableSupplier ? 'bg-white dark:bg-slate-800 border-blue-500 shadow-sm ring-1 ring-blue-200 dark:ring-blue-800' : 'bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600'}`}>
                <div className="flex items-center gap-3 mb-3 cursor-pointer select-none" onClick={() => setEnableSupplier(!enableSupplier)}>
                    {enableSupplier ? <CheckSquare className="text-blue-600 dark:text-blue-400" size={20} /> : <Square className="text-slate-400" size={20} />}
                    <span className={`font-bold ${enableSupplier ? 'text-slate-800 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>기본 거래처 변경</span>
                </div>
                <div className="pl-8 animate-fade-in">
                    <div className="relative">
                        <Truck className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
                        <select
                            value={supplierId}
                            onChange={(e) => handleSupplierChange(e.target.value)}
                            className={`w-full pl-9 pr-3 py-2.5 border rounded-lg outline-none appearance-none transition-colors ${enableSupplier ? 'border-blue-300 dark:border-blue-600 focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 dark:text-white' : 'border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-600 dark:text-slate-300'}`}
                        >
                            <option value="">(거래처 미지정)</option>
                            {suppliers.map(s => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Quantity Section (New) */}
            <div className={`p-4 rounded-xl border transition-all ${enableQuantity ? 'bg-white dark:bg-slate-800 border-red-500 shadow-sm ring-1 ring-red-200 dark:ring-red-800' : 'bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600'}`}>
                <div className="flex items-center gap-3 mb-3 cursor-pointer select-none" onClick={() => setEnableQuantity(!enableQuantity)}>
                    {enableQuantity ? <CheckSquare className="text-red-600 dark:text-red-400" size={20} /> : <Square className="text-slate-400" size={20} />}
                    <span className={`font-bold ${enableQuantity ? 'text-slate-800 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>현재 재고 수량 변경 (주의)</span>
                </div>
                <div className="pl-8 animate-fade-in">
                    <div className="relative">
                        <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
                        <input
                            type="number"
                            min="0"
                            value={enableQuantity ? quantity : ''}
                            onChange={(e) => handleQuantityChange(e.target.value)}
                            onWheel={(e) => e.currentTarget.blur()}
                            className={`w-full pl-9 pr-3 py-2.5 border rounded-lg outline-none transition-colors font-bold ${enableQuantity ? 'border-red-300 dark:border-red-600 focus:ring-2 focus:ring-red-500 text-red-600 dark:text-red-400 bg-white dark:bg-slate-700' : 'border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-600 dark:text-slate-300'}`}
                            placeholder={enableQuantity ? '0' : '예: 50'}
                        />
                    </div>
                    {enableQuantity && (
                        <p className="text-xs text-red-500 dark:text-red-400 mt-2 flex items-center gap-1">
                            <AlertCircle size={12} />
                            선택한 모든 항목의 재고가 이 값으로 덮어씌워집니다.
                        </p>
                    )}
                </div>
            </div>

            {/* Stock Level Section */}
            <div className="grid grid-cols-2 gap-4">
                <div className={`p-4 rounded-xl border transition-all ${enableMinStock ? 'bg-white dark:bg-slate-800 border-blue-500 shadow-sm ring-1 ring-blue-200 dark:ring-blue-800' : 'bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600'}`}>
                    <div className="flex items-center gap-2 mb-3 cursor-pointer select-none" onClick={() => setEnableMinStock(!enableMinStock)}>
                        {enableMinStock ? <CheckSquare className="text-blue-600 dark:text-blue-400" size={18} /> : <Square className="text-slate-400" size={18} />}
                        <span className={`font-bold text-sm ${enableMinStock ? 'text-slate-800 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>최소 안전재고</span>
                    </div>
                    <div className="animate-fade-in">
                            <input
                            type="number"
                            min="0"
                            value={enableMinStock ? minStock : ''}
                            onChange={(e) => handleMinStockChange(e.target.value)}
                            onWheel={(e) => e.currentTarget.blur()}
                            className={`w-full px-3 py-2 border rounded-lg outline-none font-bold transition-colors ${enableMinStock ? 'border-blue-300 dark:border-blue-600 focus:ring-2 focus:ring-blue-500 text-red-600 dark:text-red-400 bg-white dark:bg-slate-700' : 'border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-600 text-slate-400'}`}
                            placeholder={enableMinStock ? '0' : '예: 10'}
                        />
                    </div>
                </div>

                <div className={`p-4 rounded-xl border transition-all ${enableMaxStock ? 'bg-white dark:bg-slate-800 border-blue-500 shadow-sm ring-1 ring-blue-200 dark:ring-blue-800' : 'bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600'}`}>
                    <div className="flex items-center gap-2 mb-3 cursor-pointer select-none" onClick={() => setEnableMaxStock(!enableMaxStock)}>
                        {enableMaxStock ? <CheckSquare className="text-blue-600 dark:text-blue-400" size={18} /> : <Square className="text-slate-400" size={18} />}
                        <span className={`font-bold text-sm ${enableMaxStock ? 'text-slate-800 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>최대 목표재고</span>
                    </div>
                    <div className="animate-fade-in">
                            <input
                            type="number"
                            min="0"
                            value={enableMaxStock ? maxStock : ''}
                            onChange={(e) => handleMaxStockChange(e.target.value)}
                            onWheel={(e) => e.currentTarget.blur()}
                            className={`w-full px-3 py-2 border rounded-lg outline-none font-bold transition-colors ${enableMaxStock ? 'border-blue-300 dark:border-blue-600 focus:ring-2 focus:ring-blue-500 text-green-600 dark:text-green-400 bg-white dark:bg-slate-700' : 'border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-600 text-slate-400'}`}
                            placeholder={enableMaxStock ? '0' : '예: 100'}
                        />
                    </div>
                </div>
            </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 rounded-b-2xl shrink-0">
            {showConfirm && (
                <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border-b border-amber-100 dark:border-amber-800 animate-fade-in">
                    <p className="text-sm font-bold text-amber-800 dark:text-amber-200 mb-2">
                        {selectedCount}개 자재에 다음 변경을 적용합니다:
                    </p>
                    <ul className="text-xs text-amber-700 dark:text-amber-300 space-y-1 mb-1">
                        {getChangeSummary().map((line, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                                <span className="mt-1 w-1 h-1 rounded-full bg-amber-500 shrink-0" />
                                {line}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            <div className="p-5 flex justify-end gap-3">
                <button onClick={() => { setShowConfirm(false); onClose(); }} className="px-4 py-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg font-medium transition-colors text-sm">
                    취소
                </button>
                {showConfirm && (
                    <button
                        onClick={() => setShowConfirm(false)}
                        className="px-4 py-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg font-medium transition-colors text-sm"
                    >
                        뒤로
                    </button>
                )}
                <button
                    onClick={handleSave}
                    disabled={!hasChanges}
                    className={`px-6 py-2.5 rounded-lg font-medium shadow-sm flex items-center gap-2 transition-colors text-sm ${hasChanges ? (showConfirm ? 'bg-amber-600 text-white hover:bg-amber-700' : 'bg-blue-600 text-white hover:bg-blue-700') : 'bg-slate-200 dark:bg-slate-600 text-slate-400 cursor-not-allowed'}`}
                >
                    <Save size={18} />
                    {showConfirm ? '확인 적용' : '일괄 수정 적용'}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default BulkEditModal;
