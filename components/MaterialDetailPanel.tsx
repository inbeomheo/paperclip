
import React from 'react';
import { Material, MaterialCategory, Supplier, Transaction, TransactionType } from '../types';
import {
  X, Package, MapPin, Building2, Tag, Warehouse, FileText,
  TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight,
  BarChart3, Clock, History, ShoppingCart, LogOut, Truck, AlertCircle, StickyNote
} from 'lucide-react';

interface MaterialDetailPanelProps {
  material: Material;
  supplier?: Supplier;
  transactions: Transaction[];
  stats: {
    totalOrdered: number;
    totalIn: number;
    totalOut: number;
    totalReturn: number;
    pendingOrder: number;
  };
  onClose: () => void;
  onViewHistory?: () => void;
  onQuickAction?: (type: TransactionType) => void;
}

const getCategoryStyle = (category: MaterialCategory) => {
  switch (category) {
    case MaterialCategory.PIPE: return 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300';
    case MaterialCategory.FITTING: return 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300';
    case MaterialCategory.VALVE: return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300';
    case MaterialCategory.FLANGE: return 'bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300';
    case MaterialCategory.SUPPORT: return 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/50 dark:text-cyan-300';
    case MaterialCategory.INSULATION: return 'bg-pink-100 text-pink-700 dark:bg-pink-900/50 dark:text-pink-300';
    case MaterialCategory.EQUIPMENT: return 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300';
    case MaterialCategory.CONSUMABLE: return 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300';
    default: return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300';
  }
};

const MaterialDetailPanel: React.FC<MaterialDetailPanelProps> = ({
  material,
  supplier,
  transactions,
  stats,
  onClose,
  onViewHistory,
  onQuickAction,
}) => {
  const minStock = material.minStockLevel || 0;
  const maxStock = material.maxStockLevel || 0;
  const isCritical = material.quantity > 0 && material.quantity <= minStock;
  const isLow = material.quantity > minStock && material.quantity <= minStock * 1.5;

  // Recent transactions for this material (last 5)
  const recentTransactions = transactions
    .filter(t => t.materialId === material.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  const getTransactionIcon = (type: TransactionType) => {
    switch (type) {
      case TransactionType.ORDER: return <ShoppingCart size={12} className="text-blue-500" />;
      case TransactionType.INBOUND: return <ArrowDownRight size={12} className="text-emerald-500" />;
      case TransactionType.OUTBOUND: return <ArrowUpRight size={12} className="text-orange-500" />;
      case TransactionType.RETURN: return <TrendingDown size={12} className="text-purple-500" />;
      default: return <Clock size={12} className="text-slate-400" />;
    }
  };

  const getTransactionLabel = (type: TransactionType) => {
    switch (type) {
      case TransactionType.ORDER: return '발주';
      case TransactionType.INBOUND: return '입고';
      case TransactionType.OUTBOUND: return '출고';
      case TransactionType.RETURN: return '반품';
      default: return type;
    }
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-slate-800 border-l border-slate-200 dark:border-slate-700">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Package size={18} className="text-brand-500" />
          <span className="font-bold text-slate-800 dark:text-slate-100 text-sm">자재 상세</span>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors text-slate-500"
        >
          <X size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
        {/* Material Info */}
        <div className="space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <h3 className={`font-bold text-lg ${isCritical ? 'text-red-600 dark:text-red-400' : 'text-slate-800 dark:text-slate-100'}`}>
                {material.name}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 font-mono">{material.spec}</p>
            </div>
            {isCritical && <AlertCircle size={20} className="text-red-500 shrink-0" />}
          </div>

          <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-bold ${getCategoryStyle(material.category)}`}>
            <Tag size={12} className="mr-1" />
            {material.category}
          </span>

          {material.note && (
            <div className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50 p-2 rounded-lg">
              <StickyNote size={12} className="shrink-0 mt-0.5" />
              <span>{material.note}</span>
            </div>
          )}
        </div>

        {/* Stock Status */}
        <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            <BarChart3 size={14} />
            재고 현황
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className={`p-3 rounded-lg ${isCritical ? 'bg-red-50 dark:bg-red-900/30' : isLow ? 'bg-amber-50 dark:bg-amber-900/30' : 'bg-white dark:bg-slate-800'}`}>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase">현재 재고</div>
              <div className={`text-xl font-black ${isCritical ? 'text-red-600 dark:text-red-400' : isLow ? 'text-amber-600 dark:text-amber-400' : 'text-slate-800 dark:text-slate-100'}`}>
                {material.quantity.toLocaleString()}
                <span className="text-xs font-normal text-slate-400 ml-1">{material.unit}</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/30">
              <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase">입고 대기</div>
              <div className="text-xl font-black text-blue-600 dark:text-blue-400">
                {stats.pendingOrder.toLocaleString()}
                <span className="text-xs font-normal text-slate-400 ml-1">{material.unit}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2 bg-white dark:bg-slate-800 rounded-lg">
              <div className="text-[10px] text-slate-400 uppercase">최소</div>
              <div className="text-sm font-bold text-slate-600 dark:text-slate-300">{minStock}</div>
            </div>
            <div className="p-2 bg-white dark:bg-slate-800 rounded-lg">
              <div className="text-[10px] text-slate-400 uppercase">최대</div>
              <div className="text-sm font-bold text-slate-600 dark:text-slate-300">{maxStock}</div>
            </div>
            <div className="p-2 bg-white dark:bg-slate-800 rounded-lg">
              <div className="text-[10px] text-slate-400 uppercase">계약</div>
              <div className="text-sm font-bold text-slate-600 dark:text-slate-300">{material.contractQuantity || '-'}</div>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            <TrendingUp size={14} />
            누적 통계
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-2 p-2 bg-white dark:bg-slate-800 rounded-lg">
              <div className="p-1.5 bg-blue-100 dark:bg-blue-900/50 rounded">
                <ShoppingCart size={12} className="text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div className="text-[10px] text-slate-400">총 발주</div>
                <div className="text-sm font-bold text-slate-700 dark:text-slate-200">{stats.totalOrdered.toLocaleString()}</div>
              </div>
            </div>

            <div className="flex items-center gap-2 p-2 bg-white dark:bg-slate-800 rounded-lg">
              <div className="p-1.5 bg-emerald-100 dark:bg-emerald-900/50 rounded">
                <ArrowDownRight size={12} className="text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <div className="text-[10px] text-slate-400">총 입고</div>
                <div className="text-sm font-bold text-slate-700 dark:text-slate-200">{stats.totalIn.toLocaleString()}</div>
              </div>
            </div>

            <div className="flex items-center gap-2 p-2 bg-white dark:bg-slate-800 rounded-lg">
              <div className="p-1.5 bg-orange-100 dark:bg-orange-900/50 rounded">
                <ArrowUpRight size={12} className="text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <div className="text-[10px] text-slate-400">총 출고</div>
                <div className="text-sm font-bold text-slate-700 dark:text-slate-200">{stats.totalOut.toLocaleString()}</div>
              </div>
            </div>

            <div className="flex items-center gap-2 p-2 bg-white dark:bg-slate-800 rounded-lg">
              <div className="p-1.5 bg-purple-100 dark:bg-purple-900/50 rounded">
                <TrendingDown size={12} className="text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <div className="text-[10px] text-slate-400">총 반품</div>
                <div className="text-sm font-bold text-slate-700 dark:text-slate-200">{stats.totalReturn.toLocaleString()}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Location & Supplier */}
        <div className="space-y-2">
          {material.location && (
            <div className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
              <Warehouse size={14} className="text-slate-400" />
              <span className="text-sm text-slate-600 dark:text-slate-300">{material.location}</span>
            </div>
          )}

          {supplier && (
            <div className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
              <Building2 size={14} className="text-slate-400" />
              <span className="text-sm text-slate-600 dark:text-slate-300">{supplier.name}</span>
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        {recentTransactions.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <History size={14} />
                최근 이력
              </div>
              {onViewHistory && (
                <button
                  onClick={onViewHistory}
                  className="text-[10px] text-brand-600 dark:text-brand-400 hover:underline"
                >
                  전체 보기
                </button>
              )}
            </div>

            <div className="space-y-1">
              {recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-700/50 rounded-lg text-xs"
                >
                  <div className="flex items-center gap-2">
                    {getTransactionIcon(tx.type)}
                    <span className="text-slate-600 dark:text-slate-300">{getTransactionLabel(tx.type)}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {tx.type === TransactionType.OUTBOUND ? '-' : '+'}{tx.quantity}
                    </span>
                    <span className="text-slate-400 text-[10px]">
                      {new Date(tx.date).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
        <div className="flex gap-2">
          {onQuickAction && (
            <>
              <button
                onClick={() => onQuickAction(TransactionType.ORDER)}
                className="flex-1 py-2 px-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors"
              >
                <ShoppingCart size={14} />
                발주
              </button>
              <button
                onClick={() => onQuickAction(TransactionType.OUTBOUND)}
                className="flex-1 py-2 px-3 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors"
              >
                <LogOut size={14} />
                출고
              </button>
            </>
          )}
          {onViewHistory && (
            <button
              onClick={onViewHistory}
              className="flex-1 py-2 px-3 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors"
            >
              <History size={14} />
              이력
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default MaterialDetailPanel;
