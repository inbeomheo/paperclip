
import React, { useState } from 'react';
import { Material, Transaction, Supplier } from '../types';
import { X, Trash2, RotateCcw, Package, History, Users, AlertTriangle } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';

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

  if (!isOpen) return null;

  const getItems = () => {
    switch (activeTab) {
      case 'material': return deletedMaterials;
      case 'transaction': return deletedTransactions;
      case 'supplier': return deletedSuppliers;
    }
  };

  const items = getItems();

  return (
    <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[85vh] animate-scale-in overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-red-50 dark:bg-red-900/30 shrink-0">
          <h2 className="text-lg font-bold text-red-800 dark:text-red-300 flex items-center gap-2">
            <Trash2 className="text-red-600 dark:text-red-400" size={24} />
            휴지통 (삭제된 항목)
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-full transition-colors text-red-500 dark:text-red-400">
            <X size={20} />
          </button>
        </div>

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
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <Trash2 size={48} className="mb-3 opacity-20" />
              <p>휴지통이 비어있습니다.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item: any) => (
                <div key={item.id} className="bg-white dark:bg-slate-700 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-600 flex justify-between items-center group hover:border-red-200 dark:hover:border-red-700 transition-colors">
                  <div className="flex-1 min-w-0 pr-4">
                    {activeTab === 'material' && (
                        <div>
                            <h4 className="font-bold text-slate-800 dark:text-white">{item.name}</h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{item.spec} | {item.category}</p>
                        </div>
                    )}
                    {activeTab === 'transaction' && (
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs font-bold bg-slate-100 dark:bg-slate-600 px-2 py-0.5 rounded text-slate-700 dark:text-slate-200">{item.type}</span>
                                <span className="text-xs text-slate-500 dark:text-slate-400">{new Date(item.date).toLocaleDateString()}</span>
                            </div>
                            <p className="text-sm text-slate-700 dark:text-slate-200 truncate">
                                {item.items?.length}개 품목 {item.projectName || item.targetLocation || item.note ? `| ${item.projectName || item.targetLocation || item.note}` : ''}
                            </p>
                        </div>
                    )}
                    {activeTab === 'supplier' && (
                        <div>
                            <h4 className="font-bold text-slate-800 dark:text-white">{item.name}</h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{item.contactPerson} | {item.phone}</p>
                        </div>
                    )}
                    <p className="text-[10px] text-red-400 mt-1">
                        삭제일: {item.deletedAt ? new Date(item.deletedAt).toLocaleString() : 'Unknown'}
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

        {/* Footer Info */}
        <div className="p-3 bg-red-50/50 dark:bg-red-900/20 text-center text-xs text-red-600/70 dark:text-red-400/70 border-t border-red-100 dark:border-red-900 flex items-center justify-center gap-2">
            <AlertTriangle size={12} />
            <span>휴지통의 항목을 영구 삭제하면 복구할 수 없습니다.</span>
        </div>
      </div>
    </div>
  );
};

export default TrashBinModal;
