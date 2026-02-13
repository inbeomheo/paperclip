/**
 * InventoryFloatingBar - 선택된 아이템에 대한 일괄 작업 바
 */

import React from 'react';
import { ShoppingCart, LogOut, Trash2, PenTool } from 'lucide-react';
import { TransactionType } from '../../types';

interface InventoryFloatingBarProps {
    selectedCount: number;
    isVisible: boolean;
    onClearSelection: () => void;
    onBatchAction: (type: TransactionType) => void;
    onBulkEdit: () => void;
    onBulkDelete: () => void;
    showBulkEdit: boolean;
    showBulkDelete: boolean;
}

const InventoryFloatingBar: React.FC<InventoryFloatingBarProps> = ({
    selectedCount,
    isVisible,
    onClearSelection,
    onBatchAction,
    onBulkEdit,
    onBulkDelete,
    showBulkEdit,
    showBulkDelete,
}) => {
    return (
        <div
            className={`fixed z-60 bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 w-[90%] md:w-auto md:min-w-[400px] bg-dark-surface/90 dark:bg-dark-elevated/90 text-white p-2 pl-5 pr-2 shadow-float backdrop-blur-2xl rounded-full flex items-center justify-between border border-white/10 transition-all duration-500 cubic-bezier(0.16, 1, 0.3, 1) ${
                isVisible
                    ? 'translate-y-0 opacity-100 scale-100'
                    : 'translate-y-32 opacity-0 scale-95 pointer-events-none'
            }`}
        >
            <div className="flex items-center gap-3 mr-4">
                <span className="bg-white text-slate-900 text-[10px] font-black px-2 py-0.5 rounded-full">
                    {selectedCount}
                </span>
                <span className="text-xs font-medium text-slate-300">선택됨</span>
                <div className="h-4 w-px bg-white/20 mx-1"></div>
                <button
                    onClick={onClearSelection}
                    className="text-xs text-white hover:text-brand-300 font-bold transition-colors"
                >
                    취소
                </button>
            </div>
            <div className="flex items-center gap-1">
                {showBulkEdit && (
                    <button
                        onClick={onBulkEdit}
                        className="p-2.5 hover:bg-white/10 rounded-full text-slate-300 hover:text-white transition-colors"
                        title="일괄 수정"
                    >
                        <PenTool size={18} />
                    </button>
                )}
                <button
                    onClick={() => onBatchAction(TransactionType.ORDER)}
                    className="p-2.5 hover:bg-white/10 rounded-full text-brand-300 hover:text-brand-100 transition-colors"
                    title="발주"
                >
                    <ShoppingCart size={18} />
                </button>
                <button
                    onClick={() => onBatchAction(TransactionType.OUTBOUND)}
                    className="p-2.5 hover:bg-white/10 rounded-full text-orange-300 hover:text-orange-100 transition-colors"
                    title="출고"
                >
                    <LogOut size={18} />
                </button>
                {showBulkDelete && (
                    <button
                        onClick={onBulkDelete}
                        className="p-2.5 bg-red-600 hover:bg-red-500 rounded-full text-white transition-colors ml-1 shadow-md"
                        title="삭제"
                    >
                        <Trash2 size={18} />
                    </button>
                )}
            </div>
        </div>
    );
};

export default React.memo(InventoryFloatingBar);
