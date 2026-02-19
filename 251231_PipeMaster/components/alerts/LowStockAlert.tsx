import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Material } from '../../types';
import { CARD } from '../../utils';

interface LowStockAlertProps {
  lowStockMaterials: Material[];
  onNavigate: (tab: 'inventory') => void;
}

const LowStockAlert: React.FC<LowStockAlertProps> = ({ lowStockMaterials, onNavigate }) => {
  if (lowStockMaterials.length === 0) return null;

  return (
    <div className={`${CARD.hero} p-6 lg:col-span-2 md:col-span-2 border-l-4 border-red-500`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded-xl text-red-500">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">저재고 경고</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">안전재고 미달 품목</p>
          </div>
        </div>
        <span className="bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
          {lowStockMaterials.length}건
        </span>
      </div>
      <div className="space-y-2 max-h-[200px] overflow-y-auto custom-scrollbar pr-1">
        {lowStockMaterials.slice(0, 10).map((m) => (
          <div
            key={m.id}
            className="flex justify-between items-center bg-red-50/50 dark:bg-red-900/10 p-3 rounded-xl border border-red-100 dark:border-red-800/30 cursor-pointer hover:bg-red-100/50 dark:hover:bg-red-900/20 transition-colors"
            onClick={() => onNavigate('inventory')}
          >
            <div className="flex-1 min-w-0">
              <div className="font-bold text-sm text-slate-700 dark:text-slate-200 truncate">{m.name}</div>
              <div className="text-xs text-slate-400 dark:text-slate-500">{m.spec} · {m.unit}</div>
            </div>
            <div className="text-right ml-3">
              <div className="text-sm font-black text-red-600 dark:text-red-400">{m.quantity}</div>
              <div className="text-[10px] text-slate-400">/ {m.minStockLevel}</div>
            </div>
          </div>
        ))}
      </div>
      {lowStockMaterials.length > 10 && (
        <button
          onClick={() => onNavigate('inventory')}
          className="mt-3 text-sm text-red-600 dark:text-red-400 font-bold hover:underline"
        >
          + {lowStockMaterials.length - 10}개 더보기
        </button>
      )}
    </div>
  );
};

export default LowStockAlert;
