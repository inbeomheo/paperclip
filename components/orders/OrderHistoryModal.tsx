/**
 * OrderHistoryModal - 입고 이력 관리 모달
 * 입고 내역 조회, 수정, 취소 기능을 제공합니다.
 */

import React, { useState } from 'react';
import { X, RotateCcw, AlertTriangle, Loader2, PenTool } from 'lucide-react';
import { Transaction, TransactionType, Material } from '../../types';

interface OrderHistoryModalProps {
    historyOrder: Transaction;
    transactions: Transaction[];
    materials: Material[];
    onClose: () => void;
    onRevertInbound?: (inboundTxId: string) => Promise<void> | void;
    onEditInbound?: (inboundTx: Transaction) => void;
    getMaterialName: (id: string) => string;
}

const OrderHistoryModal: React.FC<OrderHistoryModalProps> = ({
    historyOrder,
    transactions,
    materials,
    onClose,
    onRevertInbound,
    onEditInbound,
    getMaterialName
}) => {
    const [revertingId, setRevertingId] = useState<string | null>(null);
    const [editingInboundId, setEditingInboundId] = useState<string | null>(null);

    const linkedInbounds = transactions
        .filter(t =>
            t.relatedTransactionId === historyOrder.id &&
            t.type === TransactionType.INBOUND &&
            !t.deletedAt
        )
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const handleRevertInbound = async (inboundTxId: string) => {
        if (!onRevertInbound) {
            alert('취소 기능이 활성화되지 않았습니다.');
            return;
        }
        if (revertingId) return;

        if (!window.confirm(
            "정말 이 입고 내역을 취소하시겠습니까?\n\n" +
            "- 해당 수량만큼 재고가 차감됩니다.\n" +
            "- 발주 잔량이 다시 늘어납니다."
        )) {
            return;
        }

        setRevertingId(inboundTxId);
        try {
            await onRevertInbound(inboundTxId);
        } catch (e: unknown) {
            console.error("Revert failed", e);
            alert(`취소 실패: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setRevertingId(null);
        }
    };

    const handleEditClick = async (inboundTx: Transaction) => {
        if (!onEditInbound || !onRevertInbound) return;
        if (editingInboundId) return;

        if (!window.confirm(
            "입고 내역을 수정하시겠습니까?\n\n" +
            "수정을 위해 현재 입고 기록을 '취소(삭제)'하고,\n" +
            "입력했던 내용으로 입고 창을 다시 엽니다."
        )) {
            return;
        }

        setEditingInboundId(inboundTx.id);
        try {
            await onRevertInbound(inboundTx.id);
            onEditInbound(inboundTx);
        } catch (e: unknown) {
            console.error("Edit failed", e);
            alert(`수정 준비 중 오류 발생: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setEditingInboundId(null);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-70 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
            <div className="bg-white dark:bg-white/[0.04] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[80vh] animate-scale-in">
                {/* Header */}
                <div className="p-5 border-b border-slate-200/60 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-white/[0.06] shrink-0">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                            <RotateCcw size={20} className="text-orange-500 dark:text-orange-400" />
                            입고 이력 관리
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            입고 내역을 취소하거나 수정할 수 있습니다.
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-slate-200 dark:hover:bg-white/[0.1] rounded-full transition-colors text-slate-500 dark:text-slate-400"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-4 overflow-y-auto flex-1 bg-slate-50/50 dark:bg-white/[0.04]">
                    {linkedInbounds.length === 0 ? (
                        <div className="text-center text-slate-400 dark:text-slate-500 py-10">
                            처리된 입고 내역이 없습니다.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {linkedInbounds.map(inbound => (
                                <div
                                    key={inbound.id}
                                    className="bg-white dark:bg-white/[0.06] p-4 rounded-xl border border-slate-200/60 dark:border-slate-700 shadow-sm flex flex-col gap-3"
                                >
                                    <div className="flex justify-between items-start">
                                        <div className="flex flex-col">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-xs font-bold bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 px-2 py-0.5 rounded border border-green-200 dark:border-green-800">
                                                    입고 완료
                                                </span>
                                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                                    {new Date(inbound.date).toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                총 {inbound.items.reduce((acc, i) => acc + i.quantity, 0)}개 품목 입고됨
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            {/* Edit Button */}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleEditClick(inbound);
                                                }}
                                                disabled={!!revertingId || !!editingInboundId}
                                                className="text-xs bg-slate-100 dark:bg-slate-600 text-slate-600 dark:text-slate-300 px-3 py-1.5 rounded-lg font-bold border border-slate-200/60 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-200 dark:hover:border-blue-700 active:scale-95 transition-all flex items-center gap-1"
                                            >
                                                {editingInboundId === inbound.id ? (
                                                    <Loader2 size={12} className="animate-spin" />
                                                ) : (
                                                    <PenTool size={12} />
                                                )}
                                                수정
                                            </button>

                                            {/* Revert Button */}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleRevertInbound(inbound.id);
                                                }}
                                                disabled={!!revertingId || !!editingInboundId}
                                                className="text-xs bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-3 py-1.5 rounded-lg font-bold border border-red-100 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/40 active:scale-95 transition-all flex items-center gap-1"
                                            >
                                                {revertingId === inbound.id ? (
                                                    <Loader2 size={12} className="animate-spin" />
                                                ) : (
                                                    <RotateCcw size={12} />
                                                )}
                                                취소
                                            </button>
                                        </div>
                                    </div>

                                    {/* Items List */}
                                    <div className="bg-slate-50 dark:bg-slate-600/50 rounded-lg p-2 text-xs text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700">
                                        <ul className="space-y-1">
                                            {inbound.items.map((item, idx) => (
                                                <li key={idx} className="flex justify-between">
                                                    <span>- {getMaterialName(item.materialId)}</span>
                                                    <span className="font-bold">
                                                        {item.quantity} {materials.find(m => m.id === item.materialId)?.unit}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer Warning */}
                <div className="p-4 bg-orange-50 dark:bg-orange-900/20 border-t border-orange-100 dark:border-orange-800 text-[11px] text-orange-700 dark:text-orange-400 flex items-start gap-2">
                    <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                    <div>
                        <strong>주의:</strong> 입고 내역을 취소하거나 수정하면 해당 수량만큼 재고가 즉시 차감되며, 발주서의 '잔여 수량'이 다시 늘어납니다.
                    </div>
                </div>
            </div>
        </div>
    );
};

export default React.memo(OrderHistoryModal);
