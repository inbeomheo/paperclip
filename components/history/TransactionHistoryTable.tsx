import React from 'react';
import { Transaction, Material, TransactionType } from '../../types';
import { CheckSquare, Square, ChevronDown, Edit2, CheckCircle2, X, HardHat, MapPin, Users, Camera, FileText, MoreHorizontal, ImageIcon } from 'lucide-react';
import { formatDate, formatTime, getTypeColor, getTypeIcon, getTypeLabel } from './utils';
import { SortConfig } from './types';

interface TransactionHistoryTableProps {
    paginatedTransactions: Transaction[];
    materialMap: Map<string, Material>;
    supplierMap: Map<string, any>;
    selectedTxIds: Set<string>;
    expandedItems: Set<string>;
    filteredTransactionsLength: number;
    editingNoteId: string | null;
    editNoteContent: string;
    activeHeaderMenu: string | null;
    sortConfig: SortConfig;

    // Action handlers
    toggleSelection: (id: string) => void;
    toggleSelectAll: () => void;
    toggleExpand: (id: string) => void;
    handleHeaderClick: (menu: string) => void;
    startEditNote: (tx: Transaction) => void;
    cancelEditNote: () => void;
    saveEditNote: (id: string) => void;
    setEditNoteContent: (content: string) => void;
    handleAttachmentClick: (e: React.MouseEvent, tx: Transaction, type: 'image' | 'document') => void;
    toggleActionMenu: (e: React.MouseEvent, id: string) => void;
    onUpdateTransaction?: (id: string, updates: Partial<Transaction>) => void;
}

const TransactionHistoryTable: React.FC<TransactionHistoryTableProps> = ({
    paginatedTransactions,
    materialMap,
    supplierMap,
    selectedTxIds,
    expandedItems,
    filteredTransactionsLength,
    editingNoteId,
    editNoteContent,
    activeHeaderMenu,

    toggleSelection,
    toggleSelectAll,
    toggleExpand,
    handleHeaderClick,
    startEditNote,
    cancelEditNote,
    saveEditNote,
    setEditNoteContent,
    handleAttachmentClick,
    toggleActionMenu,
    onUpdateTransaction,
}) => {
    const getMaterialName = (id: string) => {
        const m = materialMap.get(id);
        return m ? m.name : '미등록';
    };
    const getMaterialSpec = (id: string) => {
        const m = materialMap.get(id);
        return m ? m.spec : '';
    };
    const getSupplierName = (id?: string) => {
        if (!id) return null;
        return supplierMap.get(id)?.name;
    };

    return (
        <div className="overflow-visible flex-1">
            <table className="w-full text-left border-collapse table-fixed">
                <thead className="bg-slate-50/80 dark:bg-slate-700/80 backdrop-blur sticky top-0 z-30 border-b-2 border-slate-300 dark:border-slate-600">
                    <tr>
                        <th className="p-4 w-12 text-center text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider border-r border-slate-200/60 dark:border-slate-700">
                            <button onClick={toggleSelectAll} className="text-slate-400 dark:text-slate-500 hover:text-brand-600 dark:hover:text-brand-400">
                                {selectedTxIds.size > 0 && selectedTxIds.size === filteredTransactionsLength ? <CheckSquare size={18} className="text-brand-600 dark:text-brand-400" /> : <Square size={18} />}
                            </button>
                        </th>
                        <th className="p-4 w-40 relative group border-r border-slate-200/60 dark:border-slate-700">
                            <button onClick={() => handleHeaderClick('date')} className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider hover:text-brand-600 dark:hover:text-brand-400 ${activeHeaderMenu === 'date' ? 'text-brand-600 dark:text-brand-400' : 'text-slate-500 dark:text-slate-400'}`}>
                                날짜 <ChevronDown size={14} className={`transition-transform ${activeHeaderMenu === 'date' ? 'rotate-180' : ''}`} />
                            </button>
                        </th>
                        <th className="p-4 w-32 relative border-r border-slate-200/60 dark:border-slate-700 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">구분</th>
                        <th className="p-4 w-auto relative border-r border-slate-200/60 dark:border-slate-700 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">품목 내역</th>
                        <th className="p-4 w-48 relative border-r border-slate-200/60 dark:border-slate-700 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">상세 정보</th>
                        <th className="p-4 w-28 text-center text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">관리</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-slate-700">
                    {paginatedTransactions.map((tx) => {
                        const isSelected = selectedTxIds.has(tx.id);
                        const isExpanded = expandedItems.has(tx.id);
                        const visibleItems = isExpanded ? tx.items : tx.items.slice(0, 3);
                        const remainingCount = tx.items.length - 3;
                        const isEditingNote = editingNoteId === tx.id;

                        const hasImages = !!tx.imageUrl || (tx.metadata?.additionalImages && tx.metadata.additionalImages.length > 0);
                        const imageCount = (tx.imageUrl ? 1 : 0) + (tx.metadata?.additionalImages?.length || 0);

                        return (
                            <tr key={tx.id} className={`group hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors bg-white dark:bg-slate-800 ${isSelected ? 'bg-brand-50/30 dark:bg-brand-500/25' : ''}`} onClick={() => !isEditingNote && toggleSelection(tx.id)}>
                                <td className="p-4 text-center align-middle border-r border-slate-200/60 dark:border-slate-700" onClick={(e) => { e.stopPropagation(); !isEditingNote && toggleSelection(tx.id); }}>
                                    <button className="text-slate-400 dark:text-slate-500 hover:text-brand-600 dark:hover:text-brand-400">
                                        {isSelected ? <CheckSquare size={18} className="text-brand-600 dark:text-brand-400" /> : <Square size={18} />}
                                    </button>
                                </td>
                                <td className="p-4 align-middle whitespace-nowrap border-r border-slate-200/60 dark:border-slate-700">
                                    <div className="font-bold text-slate-800 dark:text-slate-100 text-sm mb-0.5">{formatDate(tx.date)}</div>
                                    <div className="text-xs text-slate-400 dark:text-slate-500">{formatTime(tx.date)}</div>
                                </td>
                                <td className="p-4 align-middle border-r border-slate-200/60 dark:border-slate-700">
                                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border whitespace-nowrap shadow-sm ${getTypeColor(tx.type)}`}>
                                        {getTypeIcon(tx.type)} {getTypeLabel(tx.type)}
                                    </span>
                                </td>
                                <td className="p-4 align-top py-4 border-r border-slate-200/60 dark:border-slate-700">
                                    <div className="space-y-1">
                                        {visibleItems.map((item, i) => (
                                            <div key={i} className="flex justify-between items-center text-sm text-slate-700 dark:text-slate-300 py-0.5">
                                                <div className="flex items-center gap-2 overflow-hidden">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 shrink-0"></span>
                                                    <div className="truncate flex items-baseline gap-1.5">
                                                        <span className={`font-medium ${i === 0 ? 'text-slate-800 dark:text-slate-100' : 'text-slate-700 dark:text-slate-300'}`}>{getMaterialName(item.materialId)}</span>
                                                        <span className="text-xs text-slate-400 dark:text-slate-500 font-mono hidden sm:inline">{getMaterialSpec(item.materialId)}</span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-1 shrink-0 ml-4 bg-slate-50 dark:bg-slate-700/50 px-1.5 py-0.5 rounded border border-slate-200/60 dark:border-slate-600">
                                                    <span className="font-bold text-slate-900 dark:text-slate-100">{item.quantity.toLocaleString()}</span>
                                                    <span className="text-xs text-slate-400 dark:text-slate-500">{materialMap.get(item.materialId)?.unit}</span>
                                                </div>
                                            </div>
                                        ))}
                                        {remainingCount > 0 && <button onClick={(e) => { e.stopPropagation(); toggleExpand(tx.id); }} className="text-xs text-slate-400 dark:text-slate-500 pl-3.5 hover:text-blue-600 dark:hover:text-blue-400 hover:underline flex items-center gap-1 transition-colors mt-1">{isExpanded ? '접기' : `+${remainingCount}개 품목 더보기`}</button>}
                                    </div>
                                    <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 p-2 rounded border border-transparent hover:border-slate-200/60 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors group/note" onClick={(e) => e.stopPropagation()}>
                                        {isEditingNote ? (
                                            <div className="flex items-center gap-2 animate-fade-in">
                                                <input type="text" value={editNoteContent} onChange={(e) => setEditNoteContent(e.target.value)} className="w-full border border-blue-300 dark:border-blue-600 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-blue-500 bg-white dark:bg-slate-700 dark:text-slate-100" autoFocus onKeyDown={(e) => { if (e.key === 'Enter') saveEditNote(tx.id); if (e.key === 'Escape') cancelEditNote(); }} />
                                                <button onClick={() => saveEditNote(tx.id)} className="p-1 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded hover:bg-blue-200 dark:hover:bg-blue-900/50"><CheckCircle2 size={14} /></button>
                                                <button onClick={cancelEditNote} className="p-1 bg-slate-100 dark:bg-slate-600 text-slate-600 dark:text-slate-300 rounded hover:bg-slate-200 dark:hover:bg-slate-500"><X size={14} /></button>
                                            </div>
                                        ) : (
                                            <div className="flex items-start gap-1 cursor-pointer" onClick={() => onUpdateTransaction && startEditNote(tx)}>
                                                <span className="not-italic shrink-0">📝</span>
                                                <span className={`break-all flex-1 ${!tx.note && 'opacity-50 italic'}`}>{tx.note || '메모 없음 (클릭하여 추가)'}</span>
                                                {onUpdateTransaction && <Edit2 size={12} className="opacity-0 group-hover/note:opacity-100 text-slate-400 dark:text-slate-500 transition-opacity shrink-0 ml-1" />}
                                            </div>
                                        )}
                                    </div>
                                </td>
                                <td className="p-4 align-middle border-r border-slate-200/60 dark:border-slate-700">
                                    <div className="flex flex-col gap-1.5">
                                        {(tx.projectName || tx.targetLocation || tx.supplierId) ? (
                                            <>
                                                {tx.projectName && <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-700 border border-slate-200/60 dark:border-slate-600 px-2 py-1 rounded w-fit"><HardHat size={12} className="text-orange-500 dark:text-orange-400 shrink-0" /><span className="truncate max-w-[120px]">{tx.projectName}</span></div>}
                                                {tx.targetLocation && <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-700 border border-slate-200/60 dark:border-slate-600 px-2 py-1 rounded w-fit"><MapPin size={12} className="text-purple-500 dark:text-purple-400 shrink-0" /><span className="truncate max-w-[120px]">{tx.targetLocation}</span></div>}
                                                {tx.supplierId && <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-700 border border-slate-200/60 dark:border-slate-600 px-2 py-1 rounded w-fit"><Users size={12} className="text-blue-500 dark:text-blue-400 shrink-0" /><span className="truncate max-w-[120px]">{getSupplierName(tx.supplierId)}</span></div>}
                                            </>
                                        ) : <span className="text-xs text-slate-300 dark:text-slate-600">-</span>}
                                    </div>
                                </td>
                                <td className="p-4 align-middle text-center w-28" onClick={(e) => e.stopPropagation()}>
                                    <div className="flex items-center justify-center gap-1">
                                        {hasImages ? (
                                            <button onClick={(e) => handleAttachmentClick(e, tx, 'image')} className="p-1.5 text-blue-500 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors border border-transparent hover:border-blue-100 dark:hover:border-blue-700 relative group/btn" title="사진 보기">
                                                <ImageIcon size={16} />
                                                {imageCount > 1 && <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold shadow-sm">{imageCount}</span>}
                                            </button>
                                        ) : (
                                            onUpdateTransaction && (
                                                <button onClick={(e) => handleAttachmentClick(e, tx, 'image')} className="p-1.5 text-slate-300 dark:text-slate-600 hover:text-slate-500 dark:hover:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-600" title="사진 추가">
                                                    <Camera size={16} />
                                                </button>
                                            )
                                        )}
                                        {tx.documentUrl ? (
                                            <button onClick={(e) => handleAttachmentClick(e, tx, 'document')} className="p-1.5 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors border border-transparent hover:border-red-100 dark:hover:border-red-700" title="성적서 보기"><FileText size={16} /></button>
                                        ) : (
                                            onUpdateTransaction && (
                                                <button onClick={(e) => handleAttachmentClick(e, tx, 'document')} className="p-1.5 text-slate-300 dark:text-slate-600 hover:text-slate-500 dark:hover:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-600" title="성적서 추가"><FileText size={16} /></button>
                                            )
                                        )}
                                        <button onClick={(e) => toggleActionMenu(e, tx.id)} className="p-1.5 rounded-lg transition-colors border border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-200 dark:hover:border-slate-600"><MoreHorizontal size={16} /></button>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

export default TransactionHistoryTable;
