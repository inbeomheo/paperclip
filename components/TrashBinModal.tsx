
import React, { useState } from 'react';
import { Material, Transaction, Supplier } from '../types';
import { X, Trash2, RotateCcw, Package, History, Users, AlertTriangle } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';
import ModalShell from './ui/ModalShell';
import { getTypeLabel } from './history/utils';

interface TrashBinModalProps {
  isOpen: boolean;
  onClose: () => void;
  deletedMaterials: Material[];
  deletedTransactions: Transaction[];
  deletedSuppliers: Supplier[];
  onRestore: (type: 'material' | 'transaction' | 'supplier', id: string) => void;
  onPermanentDelete: (type: 'material' | 'transaction' | 'supplier', id: string) => void;
}

type Tab = 'material' | 'transaction' | 'supplier';

const TrashBinModal: React.FC<TrashBinModalProps> = ({
  isOpen,
  onClose,
  deletedMaterials,
  deletedTransactions,
  deletedSuppliers,
  onRestore,
  onPermanentDelete
}) => {
  const [activeTab, setActiveTab] = useState<Tab>('material');

  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

  const getItems = () => {
    switch (activeTab) {
      case 'material': return deletedMaterials;
      case 'transaction': return deletedTransactions;
      case 'supplier': return deletedSuppliers;
    }
  };

  const items = isOpen ? getItems() : [];

  const footerContent = (
    <div className="flex items-center justify-center gap-2 text-xs text-red-600/70 dark:text-red-400/70">
        <AlertTriangle size={12} />
        <span>휴지통의 항목을 영구 삭제하면 복구할 수 없습니다.</span>
    </div>
  );

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="휴지통 (삭제된 항목)"
      titleIcon={<Trash2 className="text-red-600 dark:text-red-400" size={24} />}
      maxWidth="max-w-4xl"
      maxHeight="max-h-[85vh]"
      footer={footerContent}
    >
        {/* Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700">
          <button
            onClick={() => setActiveTab('material')}
            className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors border-b-2 ${activeTab === 'material' ? 'border-red-500 text-red-600 dark:text-red-400 bg-white dark:bg-slate-800' : 'border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-600'}`}
          >
            <Package size={16} /> 자재 ({deletedMaterials.length})
          </button>
          <button
            onClick={() => setActiveTab('transaction')}
            className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors border-b-2 ${activeTab === 'transaction' ? 'border-red-500 text-red-600 dark:text-red-400 bg-white dark:bg-slate-800' : 'border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-600'}`}
          >
            <History size={16} /> 기록 ({deletedTransactions.length})
          </button>
          <button
            onClick={() => setActiveTab('supplier')}
            className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors border-b-2 ${activeTab === 'supplier' ? 'border-red-500 text-red-600 dark:text-red-400 bg-white dark:bg-slate-800' : 'border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-600'}`}
          >
            <Users size={16} /> 거래처 ({deletedSuppliers.length})
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 bg-slate-50 dark:bg-slate-800">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center py-12">
              <div className="p-4 bg-slate-100 dark:bg-slate-700/50 rounded-full mb-4">
                <Trash2 size={32} className="text-slate-300 dark:text-slate-500" />
              </div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">휴지통이 비어있습니다.</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">삭제된 항목이 여기에 표시됩니다.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="bg-white dark:bg-slate-700 p-4 rounded-xl shadow-sm border border-slate-200/60 dark:border-slate-600 flex justify-between items-center group hover:border-red-200 dark:hover:border-red-700 transition-colors">
                  <div className="flex-1 min-w-0 pr-4">
                    {activeTab === 'material' && (() => { const m = item as Material; return (
                        <div>
                            <h4 className="font-bold text-slate-800 dark:text-white">{m.name}</h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{m.spec} | {m.category}</p>
                        </div>
                    ); })()}
                    {activeTab === 'transaction' && (() => { const t = item as Transaction; return (
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs font-bold bg-slate-100 dark:bg-slate-600 px-2 py-0.5 rounded text-slate-700 dark:text-slate-200">{getTypeLabel(t.type)}</span>
                                <span className="text-xs text-slate-500 dark:text-slate-400">{new Date(t.date).toLocaleDateString()}</span>
                            </div>
                            <p className="text-sm text-slate-700 dark:text-slate-200 truncate">
                                {t.items?.length}개 품목 {t.projectName || t.targetLocation || t.note ? `| ${t.projectName || t.targetLocation || t.note}` : ''}
                            </p>
                        </div>
                    ); })()}
                    {activeTab === 'supplier' && (() => { const s = item as Supplier; return (
                        <div>
                            <h4 className="font-bold text-slate-800 dark:text-white">{s.name}</h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{s.contactPerson} | {s.phone}</p>
                        </div>
                    ); })()}
                    <p className="text-[10px] text-red-400 mt-1">
                        삭제일: {item.deletedAt ? new Date(item.deletedAt).toLocaleString() : '알 수 없음'}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                        onClick={() => onRestore(activeTab, item.id)}
                        className="px-3 py-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 flex items-center gap-1 transition-colors"
                    >
                        <RotateCcw size={14} /> 복구
                    </button>
                    <button
                        onClick={() => {
                            if(window.confirm('정말 영구 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
                                onPermanentDelete(activeTab, item.id);
                            }
                        }}
                        className="px-3 py-2 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg text-xs font-bold hover:bg-red-100 dark:hover:bg-red-900/50 flex items-center gap-1 transition-colors"
                    >
                        <X size={14} /> 영구 삭제
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
    </ModalShell>
  );
};

export default TrashBinModal;
