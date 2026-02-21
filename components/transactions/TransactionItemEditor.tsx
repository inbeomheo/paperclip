import React from 'react';
import { Material, TransactionType, TransactionItem } from '../../types';
import { Plus, Minus, Trash2, MapPin, ArrowDownAZ } from 'lucide-react';

interface TransactionItemEditorProps {
  items: TransactionItem[];
  materials: Material[];
  type: TransactionType;
  editModeData: boolean; // whether in edit mode (for stock exceed check bypass)
  batchItemQty: string;
  setBatchItemQty: React.Dispatch<React.SetStateAction<string>>;
  onUpdateItemQuantity: (index: number, newQuantity: number) => void;
  onRemoveItem: (index: number) => void;
  onBatchUpdate: () => void;
  onSort: () => void;
}

const TransactionItemEditor: React.FC<TransactionItemEditorProps> = ({
  items,
  materials,
  type,
  editModeData,
  batchItemQty,
  setBatchItemQty,
  onUpdateItemQuantity,
  onRemoveItem,
  onBatchUpdate,
  onSort,
}) => {
  const isOutboundOrTransfer = type === TransactionType.OUTBOUND || type === TransactionType.TRANSFER;

  return (
    <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 min-h-[100px] border border-slate-200/60 dark:border-slate-600">
      <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-3 flex flex-col md:flex-row md:items-center justify-between gap-2">
        <span>추가된 항목 ({items.length})</span>
        {items.length > 0 && (
          <div className="flex items-center gap-2 w-full md:w-auto">
            <button
              onClick={onSort}
              className="bg-white dark:bg-slate-600 border border-slate-200/60 dark:border-slate-500 text-slate-500 dark:text-slate-300 px-2 py-1 rounded text-xs hover:bg-slate-50 dark:hover:bg-slate-500 flex items-center gap-1 mr-auto md:mr-0"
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
              onKeyDown={(e) => { if (e.key === '-' || e.key === 'e') e.preventDefault(); }}
              onWheel={(e) => e.currentTarget.blur()}
              className="flex-1 md:w-20 px-2 py-1 text-xs border border-slate-200/60 dark:border-slate-600 rounded focus:border-brand-500 outline-none bg-white dark:bg-slate-700 dark:text-white"
            />
            <button
              onClick={onBatchUpdate}
              className="text-xs bg-white dark:bg-slate-600 border border-slate-200/60 dark:border-slate-500 px-3 py-1 rounded hover:bg-slate-50 dark:hover:bg-slate-500 text-slate-600 dark:text-slate-200 whitespace-nowrap shadow-sm"
            >
              적용
            </button>
          </div>
        )}
      </h4>

      {items.length === 0 ? (
        <p className="text-center text-slate-400 dark:text-slate-500 text-sm py-4">
          항목을 추가하거나 QR 스캔을 사용하세요.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, idx) => {
            const material = materials.find(m => m.id === item.materialId);
            const currentItemStock = material?.quantity || 0;
            const isItemExceeded = isOutboundOrTransfer && item.quantity > currentItemStock && !editModeData;

            const itemMaxStock = material?.maxStockLevel || 0;
            const itemDeficit = Math.max(0, itemMaxStock - currentItemStock);
            const isOrder = type === TransactionType.ORDER;

            return (
              <li
                key={idx}
                className="flex flex-col sm:flex-row sm:justify-between sm:items-center bg-white dark:bg-slate-700 p-3 rounded-lg border border-slate-200/60 dark:border-slate-600 shadow-sm animate-fade-in relative gap-3"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-medium text-slate-800 dark:text-white">
                      {material?.name || '미등록'}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 text-xs">
                      {material?.spec}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded border ${
                        isItemExceeded
                          ? 'text-red-600 bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 font-bold'
                          : 'text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-600 border-slate-200 dark:border-slate-500'
                      }`}
                    >
                      현재고: {currentItemStock}
                    </span>
                    {isOrder && itemMaxStock > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded border border-blue-100 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center">
                        목표: {itemMaxStock}{material?.unit}
                        <span className="text-slate-300 dark:text-slate-500 mx-1">|</span>
                        {itemDeficit > 0 ? (
                          <button
                            onClick={() => onUpdateItemQuantity(idx, itemDeficit)}
                            className="font-bold text-amber-600 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 hover:underline cursor-pointer flex items-center gap-0.5"
                            title="클릭하여 부족분만큼 수량 적용"
                          >
                            부족: {itemDeficit}{' '}
                            <span className="text-[9px] border border-amber-200 dark:border-amber-700 bg-white dark:bg-slate-700 rounded px-0.5 ml-0.5">
                              적용
                            </span>
                          </button>
                        ) : (
                          <span className="text-emerald-500 font-medium">충분함</span>
                        )}
                      </span>
                    )}
                  </div>
                  {type === TransactionType.TRANSFER && item.fromLocation && (
                    <div className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                      <MapPin size={10} /> from: {item.fromLocation}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 justify-end">
                  <div
                    className={`flex items-center rounded-md overflow-hidden border ${
                      isItemExceeded
                        ? 'border-red-300 dark:border-red-700 ring-1 ring-red-300 dark:ring-red-700'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    <button
                      onClick={() => onUpdateItemQuantity(idx, item.quantity - 1)}
                      className="px-2 py-1.5 bg-slate-50 dark:bg-slate-600 hover:bg-slate-100 dark:hover:bg-slate-500 border-r border-slate-200 dark:border-slate-500 text-slate-600 dark:text-slate-300"
                    >
                      <Minus size={12} />
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => onUpdateItemQuantity(idx, parseInt(e.target.value) || 0)}
                      onWheel={(e) => e.currentTarget.blur()}
                      className={`w-12 py-1 text-center text-sm font-bold outline-none bg-white dark:bg-slate-700 ${
                        isItemExceeded ? 'text-red-700 dark:text-red-400' : 'text-slate-700 dark:text-white'
                      }`}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                    />
                    <button
                      onClick={() => onUpdateItemQuantity(idx, item.quantity + 1)}
                      className="px-2 py-1.5 bg-slate-50 dark:bg-slate-600 hover:bg-slate-100 dark:hover:bg-slate-500 border-l border-slate-200 dark:border-slate-500 text-slate-600 dark:text-slate-300"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 min-w-[2rem] text-center">
                    {material?.unit}
                  </div>
                  <button
                    onClick={() => onRemoveItem(idx)}
                    className="text-slate-400 hover:text-red-500 p-2 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-md transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default TransactionItemEditor;
