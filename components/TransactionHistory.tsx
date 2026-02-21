import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Transaction, TransactionType } from '../types';
import { History, Search, Printer, Camera, CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Trash2, FileText, MoreHorizontal, PenTool, ImageIcon, ClipboardList } from 'lucide-react';
import TransactionReceiptModal from './TransactionReceiptModal';
import CalendarView from './CalendarView';
import ConfirmationModal from './ConfirmationModal';
import { useMaterialMap } from '../hooks/useMaterialMap';
import { useSupplierMap } from '../hooks/useSupplierMap';
import {
    useTransactionFilters,
    useAttachmentManager,
    TransactionHistoryTable,
    AttachmentGalleryModal,
    TransactionHistoryProps,
    DeleteModalState,
} from './history';
import { getTypeColor, getTypeLabel, formatDate } from './history/utils';

const TransactionHistory: React.FC<TransactionHistoryProps> = ({ transactions, materials, suppliers, onUpdateTransaction, onDeleteTransaction, onDeleteTransactions, onFileUpload, onAddTransaction, onEditTransaction }) => {
    const materialMap = useMaterialMap(materials);
    const supplierMap = useSupplierMap(suppliers);

    // --- Filters Hook ---
    const filters = useTransactionFilters({ transactions, materialMap, supplierMap });

    // --- Attachment Hook ---
    const attachment = useAttachmentManager({ onUpdateTransaction, onFileUpload });

    // --- Receipt Modal ---
    const [selectedReceiptTransaction, setSelectedReceiptTransaction] = useState<Transaction | null>(null);

    // --- Note Editing State ---
    const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
    const [editNoteContent, setEditNoteContent] = useState('');

    // --- UI States ---
    const [activeHeaderMenu, setActiveHeaderMenu] = useState<string | null>(null);
    const [showCalendar, setShowCalendar] = useState(false);

    // Menu State
    const [activeActionMenuId, setActiveActionMenuId] = useState<string | null>(null);
    const [menuPosition, setMenuPosition] = useState<{ top: number, right: number } | null>(null);
    const actionMenuRef = useRef<HTMLDivElement>(null);

    const listTopRef = useRef<HTMLDivElement>(null);
    const headerMenuRef = useRef<HTMLDivElement>(null);

    // Delete Modal State
    const [deleteModal, setDeleteModal] = useState<DeleteModalState>({ isOpen: false, type: 'single' });

    // Close menus when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (headerMenuRef.current && !headerMenuRef.current.contains(event.target as Node)) {
                setActiveHeaderMenu(null);
            }
            if (actionMenuRef.current && !actionMenuRef.current.contains(event.target as Node)) {
                setActiveActionMenuId(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Close menu on scroll to prevent misaligned portal
    useEffect(() => {
        const handleScroll = () => {
            if (activeActionMenuId) setActiveActionMenuId(null);
        };
        if (activeActionMenuId) {
            window.addEventListener('scroll', handleScroll, { capture: true });
            window.addEventListener('resize', handleScroll);
        }
        return () => {
            window.removeEventListener('scroll', handleScroll, { capture: true });
            window.removeEventListener('resize', handleScroll);
        };
    }, [activeActionMenuId]);

    const getSupplierName = (id?: string) => { if (!id) return null; return supplierMap.get(id)?.name; };

    // --- Note Editing ---
    const startEditNote = (tx: Transaction) => {
        setEditingNoteId(tx.id);
        setEditNoteContent(tx.note || '');
    };

    const cancelEditNote = () => {
        setEditingNoteId(null);
        setEditNoteContent('');
    };

    const saveEditNote = (id: string) => {
        if (onUpdateTransaction) {
            onUpdateTransaction(id, { note: editNoteContent });
        }
        setEditingNoteId(null);
        setEditNoteContent('');
    };

    // --- Deletion Logic ---
    const handleBulkDeleteClick = () => {
        if (!onDeleteTransactions || filters.selectedTxIds.size === 0) return;
        setDeleteModal({ isOpen: true, type: 'bulk' });
    };

    const handleRowDeleteClick = (id: string) => {
        if (!onDeleteTransaction) return;

        const tx = transactions.find(t => t.id === id);
        let warningMessage = '정말 이 기록을 삭제하시겠습니까?';

        if (tx && (tx.type === TransactionType.INBOUND || tx.type === TransactionType.RETURN)) {
            const riskyItems: string[] = [];
            tx.items.forEach(item => {
                const mat = materialMap.get(item.materialId);
                if (mat) {
                    const currentStock = mat.quantity;
                    const reducedStock = currentStock - item.quantity;
                    if (reducedStock < 0) {
                        riskyItems.push(`- ${mat.name} (${mat.spec}): 현재 ${currentStock} -> 삭제 후 ${reducedStock}`);
                    }
                }
            });

            if (riskyItems.length > 0) {
                warningMessage = `⚠️ [재고 부족 경고]\n\n이 입고 기록을 삭제하면 다음 자재의 재고가 마이너스가 됩니다.\n이미 출고(사용)된 자재일 수 있습니다.\n\n${riskyItems.join('\n')}\n\n그래도 삭제하시겠습니까?`;
            }
        }

        setDeleteModal({ isOpen: true, type: 'single', id, customMessage: warningMessage });
        setActiveActionMenuId(null);
    };

    const performDelete = () => {
        if (deleteModal.type === 'bulk' && onDeleteTransactions) {
            onDeleteTransactions(Array.from(filters.selectedTxIds));
            filters.setSelectedTxIds(new Set());
        } else if (deleteModal.type === 'single' && deleteModal.id && onDeleteTransaction) {
            onDeleteTransaction(deleteModal.id);
        }
        setDeleteModal({ isOpen: false, type: 'single' });
    };

    const toggleActionMenu = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        if (activeActionMenuId === id) {
            setActiveActionMenuId(null);
        } else {
            const rect = e.currentTarget.getBoundingClientRect();
            const scrollY = window.scrollY || document.documentElement.scrollTop;
            setMenuPosition({
                top: rect.bottom + scrollY + 4,
                right: document.documentElement.clientWidth - rect.right
            });
            setActiveActionMenuId(id);
        }
    };

    const handleHeaderClick = (menu: string) => {
        setActiveHeaderMenu(prev => prev === menu ? null : menu);
    };

    const ActiveFilterIndicator = () => {
        const activeFilters = [];
        if (filters.dateRange.start || filters.dateRange.end) activeFilters.push(`기간: ${filters.dateRange.start || '...'} ~ ${filters.dateRange.end || '...'}`);
        if (filters.filterType !== 'ALL') activeFilters.push(`구분: ${filters.filterType}`);
        if (filters.supplierFilter !== 'ALL') activeFilters.push(`대상: ${getSupplierName(filters.supplierFilter) || filters.supplierFilter}`);
        if (filters.selectedDate) activeFilters.push(`날짜: ${filters.selectedDate}`);

        if (activeFilters.length === 0) return null;

        return (
            <div className="flex flex-wrap gap-2 items-center mb-3 px-1">
                {activeFilters.map((f, i) => (
                    <span key={i} className="text-xs bg-brand-50 text-brand-700 px-2 py-1 rounded-full font-bold border border-brand-100 flex items-center gap-1 dark:bg-brand-900/20 dark:text-brand-300 dark:border-brand-700">
                        {f}
                    </span>
                ))}
                <button
                    onClick={filters.resetFilters}
                    className="text-xs text-slate-400 hover:text-red-500 underline ml-1 dark:text-slate-500 dark:hover:text-red-400"
                >
                    초기화
                </button>
            </div>
        );
    };

    const activeTx = useMemo(() => transactions.find(t => t.id === activeActionMenuId), [transactions, activeActionMenuId]);

    // --- Pagination Controls (shared between desktop and mobile) ---
    const PaginationControls = ({ className }: { className?: string }) => (
        <div className={`flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t border-slate-200 dark:border-slate-700 ${className || ''}`}>
            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <span>페이지당</span>
                <select
                    value={filters.itemsPerPage}
                    onChange={(e) => filters.setItemsPerPage(Number(e.target.value))}
                    className="border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1 bg-white dark:bg-slate-700 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
                >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                </select>
                <span>개</span>
                <span className="text-slate-400 dark:text-slate-500 ml-2">
                    (총 {filters.filteredTransactions.length}건)
                </span>
            </div>
            <div className="flex items-center gap-1">
                <button onClick={() => filters.setCurrentPage(1)} disabled={filters.currentPage === 1} className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors" title="첫 페이지"><ChevronsLeft size={18} /></button>
                <button onClick={() => filters.setCurrentPage(p => Math.max(1, p - 1))} disabled={filters.currentPage === 1} className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors" title="이전 페이지"><ChevronLeft size={18} /></button>
                <span className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200">{filters.currentPage} / {filters.totalPages}</span>
                <button onClick={() => filters.setCurrentPage(p => Math.min(filters.totalPages, p + 1))} disabled={filters.currentPage === filters.totalPages} className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors" title="다음 페이지"><ChevronRight size={18} /></button>
                <button onClick={() => filters.setCurrentPage(filters.totalPages)} disabled={filters.currentPage === filters.totalPages} className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors" title="마지막 페이지"><ChevronsRight size={18} /></button>
            </div>
        </div>
    );

    return (
        <div className="p-4 md:p-6 flex flex-col space-y-4 pb-20 lg:pb-4 bg-slate-50 dark:bg-slate-900 relative" ref={listTopRef}>

            {/* Top Controls & Calendar */}
            <div className="flex flex-col gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-card border border-slate-200/60 dark:border-slate-700 z-20">
                <div className="flex justify-between items-center">
                    <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                        <History className="text-slate-500 dark:text-slate-400" size={20} />
                        입출고 이력
                    </h2>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setShowCalendar(!showCalendar)}
                            className={`p-2 rounded-lg transition-colors border ${showCalendar ? 'bg-brand-50 text-brand-600 border-brand-200 dark:bg-brand-900/20 dark:text-brand-400 dark:border-brand-700' : 'bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600'}`}
                            title={showCalendar ? "달력 접기" : "달력 보기"}
                        >
                            <CalendarDays size={20} />
                        </button>
                    </div>
                </div>

                {showCalendar && (
                    <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                        <CalendarView
                            transactions={transactions}
                            selectedDate={filters.selectedDate}
                            onSelectDate={(date) => { filters.setSelectedDate(date); if (date) setShowCalendar(false); }}
                            onClose={() => setShowCalendar(false)}
                            onAddTransaction={onAddTransaction}
                        />
                    </div>
                )}

                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                        <input
                            type="text"
                            placeholder="품목명, 현장명, 메모 검색..."
                            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 dark:text-slate-100 dark:placeholder-slate-400 focus:bg-white dark:focus:bg-slate-600 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all shadow-sm"
                            value={filters.searchTerm}
                            onChange={(e) => filters.setSearchTerm(e.target.value)}
                        />
                    </div>
                    {filters.selectedTxIds.size > 0 && onDeleteTransactions && (
                        <button
                            onClick={handleBulkDeleteClick}
                            className="flex items-center gap-2 px-4 py-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg font-bold hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors whitespace-nowrap shadow-sm"
                        >
                            <Trash2 size={18} /> <span className="hidden sm:inline">삭제 ({filters.selectedTxIds.size})</span>
                        </button>
                    )}
                </div>
                {/* Type Filter Tabs */}
                <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-700/50 rounded-lg overflow-x-auto no-scrollbar">
                    {([
                        { value: 'ALL' as const, label: '전체' },
                        { value: TransactionType.ORDER, label: '발주' },
                        { value: TransactionType.INBOUND, label: '입고' },
                        { value: TransactionType.OUTBOUND, label: '출고' },
                    ] as const).map(tab => (
                        <button
                            key={tab.value}
                            onClick={() => filters.setFilterType(tab.value)}
                            className={`flex-1 min-w-[60px] py-1.5 px-3 rounded-md text-sm font-bold transition-all ${
                                filters.filterType === tab.value
                                    ? 'bg-white dark:bg-slate-800 text-brand-600 dark:text-brand-400 shadow-sm'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <ActiveFilterIndicator />
            </div>

            {/* --- Empty State --- */}
            {filters.filteredTransactions.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-800 rounded-xl border border-dashed border-slate-200/60 dark:border-slate-700">
                    <div className="p-4 bg-slate-100 dark:bg-slate-700/50 rounded-full mb-4">
                        <ClipboardList size={36} className="text-slate-300 dark:text-slate-500" />
                    </div>
                    <h3 className="text-lg font-medium text-slate-600 dark:text-slate-300">입출고 이력이 없습니다</h3>
                    <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">
                        {filters.searchTerm || filters.filterType !== 'ALL' || filters.selectedDate
                            ? '검색 조건을 변경해보세요.'
                            : '새 작업을 등록하면 여기에 표시됩니다.'}
                    </p>
                    {(filters.searchTerm || filters.filterType !== 'ALL' || filters.selectedDate) && (
                        <button
                            onClick={filters.resetFilters}
                            className="mt-3 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
                        >
                            필터 초기화
                        </button>
                    )}
                </div>
            ) : (
            <>
            {/* --- Desktop Table View --- */}
            <div className="hidden md:flex flex-col bg-white dark:bg-slate-800 rounded-xl shadow-card border border-slate-200/60 dark:border-slate-700 max-h-[calc(100vh-270px)]">
                <div className="overflow-auto flex-1 min-h-0">
                <TransactionHistoryTable
                    paginatedTransactions={filters.paginatedTransactions}
                    materialMap={materialMap}
                    supplierMap={supplierMap}
                    selectedTxIds={filters.selectedTxIds}
                    expandedItems={filters.expandedItems}
                    filteredTransactionsLength={filters.filteredTransactions.length}
                    editingNoteId={editingNoteId}
                    editNoteContent={editNoteContent}
                    activeHeaderMenu={activeHeaderMenu}
                    sortConfig={filters.sortConfig}
                    toggleSelection={filters.toggleSelection}
                    toggleSelectAll={filters.toggleSelectAll}
                    toggleExpand={filters.toggleExpand}
                    handleHeaderClick={handleHeaderClick}
                    startEditNote={startEditNote}
                    cancelEditNote={cancelEditNote}
                    saveEditNote={saveEditNote}
                    setEditNoteContent={setEditNoteContent}
                    handleAttachmentClick={attachment.handleAttachmentClick}
                    toggleActionMenu={toggleActionMenu}
                    onUpdateTransaction={onUpdateTransaction}
                />
                </div>
                {/* Desktop Pagination */}
                {filters.filteredTransactions.length > 0 && <PaginationControls className="border-t border-slate-200 dark:border-slate-700 shrink-0" />}
            </div>

            {/* --- Mobile List View --- */}
            <div className="md:hidden space-y-3">
                {filters.paginatedTransactions.map((tx) => {
                    const hasImages = !!tx.imageUrl || (tx.metadata?.additionalImages && tx.metadata.additionalImages.length > 0);
                    const imageCount = (tx.imageUrl ? 1 : 0) + (tx.metadata?.additionalImages?.length || 0);

                    return (
                        <div key={tx.id} className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200/60 dark:border-slate-700 flex flex-col gap-3 relative overflow-hidden" onClick={() => filters.toggleExpand(tx.id)}>
                            <div className="flex justify-between items-start pl-2">
                                <div className="flex flex-col gap-1">
                                    <span className="text-xs font-bold text-slate-400 dark:text-slate-500 flex items-center gap-1">{formatDate(tx.date)} {new Date(tx.date).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}</span>
                                    <div className="flex items-center gap-2"><span className={`text-xs font-bold px-2 py-0.5 rounded border ${getTypeColor(tx.type)}`}>{getTypeLabel(tx.type)}</span></div>
                                </div>

                                <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                                    {tx.documentUrl ? <button onClick={(e) => attachment.handleAttachmentClick(e, tx, 'document')} className="p-2 bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400 rounded-lg"><FileText size={16} /></button> : onUpdateTransaction && <button onClick={(e) => attachment.handleAttachmentClick(e, tx, 'document')} className="p-2 bg-slate-50 dark:bg-slate-700 text-slate-400 dark:text-slate-500 rounded-lg"><FileText size={16} /></button>}

                                    {hasImages ? (
                                        <button onClick={(e) => attachment.handleAttachmentClick(e, tx, 'image')} className="p-2 bg-slate-50 dark:bg-slate-700 text-blue-500 dark:text-blue-400 rounded-lg relative">
                                            <ImageIcon size={16} />
                                            {imageCount > 1 && <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold shadow-sm">{imageCount}</span>}
                                        </button>
                                    ) : (
                                        onUpdateTransaction && <button onClick={(e) => attachment.handleAttachmentClick(e, tx, 'image')} className="p-2 bg-slate-50 dark:bg-slate-700 text-slate-400 dark:text-slate-500 rounded-lg"><Camera size={16} /></button>
                                    )}
                                    <button onClick={(e) => toggleActionMenu(e, tx.id)} className="p-2 bg-slate-100 dark:bg-slate-600 text-slate-500 dark:text-slate-400 rounded-lg"><MoreHorizontal size={16} /></button>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Mobile Pagination Controls */}
            {filters.filteredTransactions.length > 0 && (
                <div className="md:hidden bg-white dark:bg-slate-800 rounded-xl shadow-card border border-slate-200/60 dark:border-slate-700">
                    <PaginationControls />
                </div>
            )}
            </>
            )}

            <input type="file" ref={attachment.fileInputRef} className="hidden" multiple accept="image/*,application/pdf" onChange={attachment.handleFileUpload} />

            {/* Attachment Manager Modal (Gallery) */}
            {attachment.activeAttachment && (
                <AttachmentGalleryModal
                    activeAttachment={attachment.activeAttachment}
                    isUploading={attachment.isUploading}
                    zoomScale={attachment.zoomScale}
                    panPosition={attachment.panPosition}
                    isDragging={attachment.isDragging}
                    imageRef={attachment.imageRef}
                    imageContainerRef={attachment.imageContainerRef}
                    fileInputRef={attachment.fileInputRef}
                    setActiveAttachment={attachment.setActiveAttachment}
                    setZoomScale={attachment.setZoomScale}
                    handleMouseDown={attachment.handleMouseDown}
                    handleMouseMove={attachment.handleMouseMove}
                    handleMouseUp={attachment.handleMouseUp}
                    handleWheel={attachment.handleWheel}
                    handleDeleteCurrentAttachment={attachment.handleDeleteCurrentAttachment}
                    openDocument={attachment.openDocument}
                    onUpdateTransaction={onUpdateTransaction}
                />
            )}

            {/* Action Menu Portal */}
            {activeActionMenuId && activeTx && menuPosition && createPortal(
                <>
                    <div className="fixed inset-0 z-50" onClick={() => setActiveActionMenuId(null)}></div>
                    <div ref={actionMenuRef} className="fixed bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200/60 dark:border-slate-700 z-50 w-48 animate-scale-in overflow-hidden text-left ring-1 ring-black/5 dark:ring-white/5" style={{ top: menuPosition.top, right: menuPosition.right }} onClick={(e) => e.stopPropagation()}>
                        <div className="bg-slate-50/50 dark:bg-slate-700/50 px-4 py-2 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">작업</div>
                        <button onClick={() => { setSelectedReceiptTransaction(activeTx); setActiveActionMenuId(null); }} className="w-full text-left px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-3 transition-colors">
                            <Printer size={14} className="text-slate-500 dark:text-slate-400" /> 인쇄 (명세서/발주서)
                        </button>
                        {onEditTransaction && (
                            <button onClick={() => { onEditTransaction(activeTx); setActiveActionMenuId(null); }} className="w-full text-left px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-3 transition-colors">
                                <PenTool size={14} className="text-blue-500 dark:text-blue-400" /> 수정 (재입력)
                            </button>
                        )}
                        {onDeleteTransaction && (
                            <div className="border-t border-slate-200/60 dark:border-slate-700 mt-1">
                                <button onClick={() => handleRowDeleteClick(activeTx.id)} className="w-full text-left px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-3 transition-colors">
                                    <Trash2 size={14} className="text-red-500 dark:text-red-400" /> 삭제
                                </button>
                            </div>
                        )}
                    </div>
                </>,
                document.body
            )}

            {selectedReceiptTransaction && <TransactionReceiptModal isOpen={!!selectedReceiptTransaction} onClose={() => setSelectedReceiptTransaction(null)} transaction={selectedReceiptTransaction} materials={materials} suppliers={suppliers} onDelete={(id) => onDeleteTransaction && onDeleteTransaction(id)} />}
            <ConfirmationModal isOpen={deleteModal.isOpen} onClose={() => setDeleteModal({ ...deleteModal, isOpen: false })} onConfirm={performDelete} title="기록 삭제" message={deleteModal.customMessage || (deleteModal.type === 'bulk' ? `선택된 ${filters.selectedTxIds.size}개의 기록을 삭제하시겠습니까?` : '정말 이 기록을 삭제하시겠습니까?')} confirmText="삭제하기" cancelText="취소" />
        </div>
    );
};

export default TransactionHistory;
