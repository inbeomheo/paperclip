import React, { useState, useMemo } from 'react';
import { Material, TransactionType, Supplier } from '../../types';
import {
  Package, Plus, Minus, Check,
  AlertCircle, ArrowDownLeft, ArrowUpRight, Search, Loader2, ArrowLeftRight
} from 'lucide-react';

interface MobileScanProps {
  materials: Material[];
  suppliers: Supplier[];
  onQuickTransaction: (
    type: TransactionType.INBOUND | TransactionType.OUTBOUND,
    materialId: string,
    quantity: number,
    note?: string
  ) => Promise<void>;
}

type Mode = 'idle' | 'result';

const MobileScan: React.FC<MobileScanProps> = ({
  materials,
  suppliers,
  onQuickTransaction
}) => {
  const [mode, setMode] = useState<Mode>('idle');
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [transactionType, setTransactionType] = useState<TransactionType.INBOUND | TransactionType.OUTBOUND>(TransactionType.OUTBOUND);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Search
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredMaterials = useMemo(() => {
    if (!searchTerm.trim()) return materials.filter(m => !m.deletedAt).slice(0, 20);
    const term = searchTerm.toLowerCase();
    return materials
      .filter(m => !m.deletedAt && `${m.name} ${m.spec}`.toLowerCase().includes(term))
      .slice(0, 20);
  }, [materials, searchTerm]);

  // Handle manual selection
  const handleManualSelect = (material: Material) => {
    setSelectedMaterial(material);
    setQuantity(1);
    setIsSearchOpen(false);
    setSearchTerm('');
    setMode('result');
  };

  // Submit transaction
  const handleSubmit = async () => {
    if (!selectedMaterial || quantity <= 0) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await onQuickTransaction(transactionType, selectedMaterial.id, quantity, note || undefined);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        resetState();
      }, 5000);
    } catch (err: any) {
      setError(err.message || '처리 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetState = () => {
    setSelectedMaterial(null);
    setQuantity(1);
    setNote('');
    setMode('idle');
    setError(null);
  };

  const getSupplierName = (id?: string) => {
    if (!id) return null;
    return suppliers.find(s => s.id === id)?.name || null;
  };

  const handleDismissSuccess = () => {
    setSuccess(false);
    resetState();
  };

  // Success overlay
  if (success) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-emerald-500 p-8">
        <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mb-4 animate-scale-in">
          <Check className="text-emerald-500" size={40} />
        </div>
        <p className="text-white text-xl font-bold">처리 완료!</p>
        <p className="text-emerald-100 mt-2">
          {selectedMaterial?.name} {quantity}개 {transactionType}
        </p>
        <button
          onClick={handleDismissSuccess}
          className="mt-6 px-6 py-3 bg-white/20 text-white rounded-xl text-sm font-medium active:bg-white/30 transition-colors"
        >
          닫기
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Result Mode */}
      {mode === 'result' && selectedMaterial && (
        <div className="flex-1 p-4 space-y-4">
          {/* Material Info */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 bg-brand-100 dark:bg-brand-900/50 rounded-xl flex items-center justify-center">
                <Package className="text-brand-500" size={24} />
              </div>
              <div className="flex-1">
                <p className="font-bold text-slate-800 dark:text-white">{selectedMaterial.name}</p>
                <p className="text-sm text-slate-500">{selectedMaterial.spec}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded">
                    현재고: {selectedMaterial.quantity} {selectedMaterial.unit}
                  </span>
                  {getSupplierName(selectedMaterial.defaultSupplierId) && (
                    <span className="text-xs text-slate-400">
                      {getSupplierName(selectedMaterial.defaultSupplierId)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Transaction Type Toggle */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-2 border border-slate-100 dark:border-slate-700 flex gap-2">
            <button
              onClick={() => setTransactionType(TransactionType.OUTBOUND)}
              className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 font-medium transition-all ${
                transactionType === TransactionType.OUTBOUND
                  ? 'bg-blue-500 text-white shadow-lg'
                  : 'text-slate-500'
              }`}
            >
              <ArrowUpRight size={18} />
              출고
            </button>
            <button
              onClick={() => setTransactionType(TransactionType.INBOUND)}
              className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 font-medium transition-all ${
                transactionType === TransactionType.INBOUND
                  ? 'bg-emerald-500 text-white shadow-lg'
                  : 'text-slate-500'
              }`}
            >
              <ArrowDownLeft size={18} />
              입고
            </button>
          </div>

          {/* Quantity Input */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700">
            <label className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-3 block">수량</label>
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-14 h-14 bg-slate-100 dark:bg-slate-700 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 active:scale-95 transition-transform"
              >
                <Minus size={24} />
              </button>
              <input
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-24 text-center text-3xl font-bold bg-transparent outline-none text-slate-800 dark:text-white"
              />
              <button
                onClick={() => setQuantity(quantity + 1)}
                className="w-14 h-14 bg-slate-100 dark:bg-slate-700 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 active:scale-95 transition-transform"
              >
                <Plus size={24} />
              </button>
            </div>
            <p className="text-center text-sm text-slate-400 mt-2">{selectedMaterial.unit}</p>
          </div>

          {/* Note */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700">
            <label className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-2 block">메모 (선택)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="작업 메모..."
              className="w-full bg-slate-50 dark:bg-slate-900 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl p-3 flex items-center gap-2 text-red-700 dark:text-red-300 text-sm">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={resetState}
              className="flex-1 py-4 bg-slate-100 dark:bg-slate-700 rounded-xl font-medium text-slate-600 dark:text-slate-300"
            >
              취소
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className={`flex-1 py-4 rounded-xl font-medium text-white flex items-center justify-center gap-2 ${
                transactionType === TransactionType.OUTBOUND
                  ? 'bg-blue-500 active:bg-blue-600'
                  : 'bg-emerald-500 active:bg-emerald-600'
              } ${isSubmitting ? 'opacity-50' : ''}`}
            >
              {isSubmitting ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <>
                  <Check size={20} />
                  {transactionType} 처리
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Idle Mode */}
      {mode === 'idle' && (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="text-center mb-8">
            <div className="w-24 h-24 bg-brand-100 dark:bg-brand-900/50 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <ArrowLeftRight className="text-brand-500" size={48} />
            </div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
              빠른 입출고
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              자재를 선택하여 간편하게 입출고 처리하세요
            </p>
          </div>

          {error && (
            <div className="w-full bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl p-3 mb-4 flex items-center gap-2 text-red-700 dark:text-red-300 text-sm">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <div className="w-full">
            <button
              onClick={() => setIsSearchOpen(true)}
              className="w-full py-4 bg-brand-500 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-transform"
            >
              <Search size={20} />
              자재 선택
            </button>
          </div>

          <p className="text-xs text-slate-400 mt-6 text-center">
            간편 모드: 수량만 입력하여 빠른 입출고
          </p>
        </div>
      )}

      {/* Search Modal */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end animate-fade-in" onClick={() => setIsSearchOpen(false)}>
          <div
            className="w-full bg-white dark:bg-slate-800 rounded-t-3xl max-h-[80vh] overflow-hidden animate-slide-up flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2 shrink-0">
              <div className="w-10 h-1 bg-slate-300 dark:bg-slate-600 rounded-full" />
            </div>

            {/* Search Input */}
            <div className="px-4 pb-3 shrink-0">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="품목명, 규격 검색..."
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-900 rounded-xl text-sm outline-none focus:ring-2 focus:ring-brand-500"
                  autoFocus
                />
              </div>
            </div>

            {/* Results */}
            <div className="flex-1 overflow-y-auto px-4 pb-6 scroll-container">
              {filteredMaterials.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <Package size={32} className="mx-auto mb-2 opacity-50" />
                  <p className="text-sm">검색 결과가 없습니다</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredMaterials.map(m => (
                    <button
                      key={m.id}
                      onClick={() => handleManualSelect(m)}
                      className="w-full bg-slate-50 dark:bg-slate-900 rounded-xl p-3 text-left active:scale-[0.98] transition-transform"
                    >
                      <p className="font-medium text-slate-800 dark:text-white">{m.name}</p>
                      <p className="text-xs text-slate-500">{m.spec}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-slate-400">재고: {m.quantity} {m.unit}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MobileScan;
