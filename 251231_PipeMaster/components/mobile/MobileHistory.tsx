import React, { useState, useMemo } from 'react';
import { Material, Transaction, TransactionType, Supplier } from '../../types';
import {
  Search, Filter, X, Calendar, ArrowDownLeft, ArrowUpRight,
  Truck, ArrowRightLeft, RotateCcw, Package, ChevronDown, Image as ImageIcon
} from 'lucide-react';

interface MobileHistoryProps {
  materials: Material[];
  transactions: Transaction[];
  suppliers: Supplier[];
}

type TypeFilter = 'ALL' | TransactionType;

const getTypeStyle = (type: TransactionType) => {
  switch (type) {
    case TransactionType.INBOUND:
      return { icon: ArrowDownLeft, bg: 'bg-emerald-100 dark:bg-emerald-900/50', text: 'text-emerald-700 dark:text-emerald-300' };
    case TransactionType.OUTBOUND:
      return { icon: ArrowUpRight, bg: 'bg-blue-100 dark:bg-blue-900/50', text: 'text-blue-700 dark:text-blue-300' };
    case TransactionType.ORDER:
      return { icon: Truck, bg: 'bg-amber-100 dark:bg-amber-900/50', text: 'text-amber-700 dark:text-amber-300' };
    case TransactionType.TRANSFER:
      return { icon: ArrowRightLeft, bg: 'bg-purple-100 dark:bg-purple-900/50', text: 'text-purple-700 dark:text-purple-300' };
    case TransactionType.RETURN:
      return { icon: RotateCcw, bg: 'bg-pink-100 dark:bg-pink-900/50', text: 'text-pink-700 dark:text-pink-300' };
    default:
      return { icon: Package, bg: 'bg-slate-100 dark:bg-slate-700', text: 'text-slate-600 dark:text-slate-300' };
  }
};

const MobileHistory: React.FC<MobileHistoryProps> = ({
  materials,
  transactions,
  suppliers
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  // Filter transactions (exclude orders - they have their own tab)
  const filteredTransactions = useMemo(() => {
    const term = searchTerm.toLowerCase();

    return transactions
      .filter(tx => !tx.deletedAt && tx.type !== TransactionType.ORDER)
      .filter(tx => {
        // Type filter
        if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;

        // Search
        if (term) {
          const matNames = tx.items.map(i => {
            const m = materials.find(mat => mat.id === i.materialId);
            return m ? `${m.name} ${m.spec}` : '';
          }).join(' ');

          const searchable = `${matNames} ${tx.projectName || ''} ${tx.note || ''} ${tx.targetLocation || ''}`.toLowerCase();
          if (!searchable.includes(term)) return false;
        }

        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, materials, searchTerm, typeFilter]);

  // Group by date
  const groupedTransactions = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};

    filteredTransactions.forEach(tx => {
      const dateKey = new Date(tx.date).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(tx);
    });

    return groups;
  }, [filteredTransactions]);

  const getMaterialInfo = (id: string) => {
    const m = materials.find(mat => mat.id === id);
    return m ? { name: m.name, spec: m.spec, unit: m.unit } : { name: 'Unknown', spec: '', unit: '' };
  };

  const getSupplierName = (id?: string) => {
    if (!id) return null;
    return suppliers.find(s => s.id === id)?.name || null;
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const typeOptions = [
    { value: 'ALL' as TypeFilter, label: '전체' },
    { value: TransactionType.INBOUND, label: '입고' },
    { value: TransactionType.OUTBOUND, label: '출고' },
    { value: TransactionType.TRANSFER, label: '이동' },
    { value: TransactionType.RETURN, label: '반납' },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Search & Filter */}
      <div className="sticky top-0 z-30 bg-slate-50 dark:bg-slate-900 p-3 space-y-2 border-b border-slate-200 dark:border-slate-700">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="품목, 현장, 메모 검색..."
            className="w-full pl-10 pr-10 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 p-1"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Type Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {typeOptions.map(opt => (
            <button
              key={opt.value}
              onClick={() => setTypeFilter(opt.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                typeFilter === opt.value
                  ? 'bg-brand-500 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Transaction List */}
      <div className="flex-1 overflow-y-auto scroll-container">
        {Object.keys(groupedTransactions).length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400">
            <Calendar size={48} className="mb-3 opacity-50" />
            <p className="text-sm font-medium">이력이 없습니다</p>
          </div>
        ) : (
          Object.entries(groupedTransactions).map(([date, txList]) => (
            <div key={date}>
              {/* Date Header */}
              <div className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800 px-4 py-2 border-b border-slate-200 dark:border-slate-700">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{date}</p>
              </div>

              {/* Transactions */}
              <div className="divide-y divide-slate-100 dark:divide-slate-700">
                {txList.map(tx => {
                  const typeStyle = getTypeStyle(tx.type);
                  const Icon = typeStyle.icon;
                  const firstItem = tx.items[0];
                  const matInfo = getMaterialInfo(firstItem?.materialId);
                  const totalQty = tx.items.reduce((sum, i) => sum + i.quantity, 0);

                  return (
                    <div
                      key={tx.id}
                      onClick={() => setSelectedTx(tx)}
                      className="bg-white dark:bg-slate-800 p-3 flex items-center gap-3 active:bg-slate-50 dark:active:bg-slate-700"
                    >
                      {/* Type Icon */}
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${typeStyle.bg}`}>
                        <Icon size={18} className={typeStyle.text} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${typeStyle.bg} ${typeStyle.text}`}>
                            {tx.type}
                          </span>
                          {tx.imageUrl && <ImageIcon size={12} className="text-slate-400" />}
                        </div>
                        <p className="text-sm font-medium text-slate-800 dark:text-white truncate mt-0.5">
                          {matInfo.name} {matInfo.spec}
                          {tx.items.length > 1 && (
                            <span className="text-slate-400 ml-1">외 {tx.items.length - 1}건</span>
                          )}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {tx.projectName || tx.targetLocation || getSupplierName(tx.supplierId) || '-'}
                        </p>
                      </div>

                      {/* Quantity & Time */}
                      <div className="text-right">
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                          {tx.type === TransactionType.INBOUND ? '+' : '-'}{totalQty}
                        </p>
                        <p className="text-[10px] text-slate-400">{formatTime(tx.date)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Transaction Detail Modal */}
      {selectedTx && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end animate-fade-in"
          onClick={() => setSelectedTx(null)}
        >
          <div
            className="w-full bg-white dark:bg-slate-800 rounded-t-3xl max-h-[80vh] overflow-y-auto animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-10 h-1 bg-slate-300 dark:bg-slate-600 rounded-full" />
            </div>

            {/* Header */}
            <div className="px-4 pb-3 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {(() => {
                  const style = getTypeStyle(selectedTx.type);
                  const Icon = style.icon;
                  return (
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${style.bg}`}>
                      <Icon size={16} className={style.text} />
                    </div>
                  );
                })()}
                <div>
                  <p className="font-bold text-slate-800 dark:text-white">{selectedTx.type}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(selectedTx.date).toLocaleString('ko-KR')}
                  </p>
                </div>
              </div>
              <button onClick={() => setSelectedTx(null)} className="p-2 text-slate-400">
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-4">
              {/* Items */}
              <div>
                <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">품목</h3>
                <div className="bg-slate-50 dark:bg-slate-900 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedTx.items.map((item, idx) => {
                    const mat = getMaterialInfo(item.materialId);
                    return (
                      <div key={idx} className="p-3 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-slate-800 dark:text-white">{mat.name}</p>
                          <p className="text-xs text-slate-500">{mat.spec}</p>
                        </div>
                        <p className="font-bold text-slate-700 dark:text-slate-200">
                          {item.quantity} {mat.unit}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Details */}
              <div className="space-y-3">
                {selectedTx.projectName && (
                  <div>
                    <p className="text-xs text-slate-400">현장</p>
                    <p className="text-sm text-slate-700 dark:text-slate-200">{selectedTx.projectName}</p>
                  </div>
                )}
                {selectedTx.targetLocation && (
                  <div>
                    <p className="text-xs text-slate-400">위치</p>
                    <p className="text-sm text-slate-700 dark:text-slate-200">{selectedTx.targetLocation}</p>
                  </div>
                )}
                {getSupplierName(selectedTx.supplierId) && (
                  <div>
                    <p className="text-xs text-slate-400">거래처</p>
                    <p className="text-sm text-slate-700 dark:text-slate-200">{getSupplierName(selectedTx.supplierId)}</p>
                  </div>
                )}
                {selectedTx.note && (
                  <div>
                    <p className="text-xs text-slate-400">메모</p>
                    <p className="text-sm text-slate-700 dark:text-slate-200">{selectedTx.note}</p>
                  </div>
                )}
              </div>

              {/* Image */}
              {selectedTx.imageUrl && (
                <div>
                  <p className="text-xs text-slate-400 mb-2">첨부 이미지</p>
                  <img
                    src={selectedTx.imageUrl}
                    alt="첨부 이미지"
                    className="w-full rounded-xl max-h-48 object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MobileHistory;
