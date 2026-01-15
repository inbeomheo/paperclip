
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Transaction, Material, TransactionType, Supplier } from '../types';
import { ArrowDownLeft, ArrowUpRight, ShoppingCart, History, HardHat, ArrowRightLeft, MapPin, Search, Printer, CheckCircle2, XCircle, Clock, Camera, Users, X, CalendarDays, ChevronDown, ChevronUp, Edit2, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Loader2, Trash2, CheckSquare, Square, Filter, Calendar, RotateCcw, ArrowDownAZ, ArrowUpAZ, ArrowDownWideNarrow, ArrowUpNarrowWide, ListFilter, Image as ImageIcon, ImagePlus, RefreshCw, FileText, ExternalLink, Download, ZoomIn, ZoomOut, Move, Save, PenTool, MoreHorizontal } from 'lucide-react';
import TransactionReceiptModal from './TransactionReceiptModal';
import CalendarView from './CalendarView';
import ConfirmationModal from './ConfirmationModal';

interface TransactionHistoryProps {
    transactions: Transaction[];
    materials: Material[];
    suppliers: Supplier[];
    onUpdateTransaction?: (id: string, updates: Partial<Transaction>) => void;
    onDeleteTransaction?: (id: string) => void;
    onDeleteTransactions?: (ids: string[]) => void;
    onFileUpload?: (file: File) => Promise<string>;
    onAddTransaction?: (date: string) => void;
    onEditTransaction?: (tx: Transaction) => void; // New prop
}

type SortKey = 'date' | 'type' | 'itemCount' | 'target' | 'itemName';
type SortDirection = 'asc' | 'desc';

interface AttachmentState {
    txId: string;
    type: 'image' | 'document';
    images: string[]; // Changed to array for gallery
    currentIdx: number;
}

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

const TransactionHistory: React.FC<TransactionHistoryProps> = ({ transactions, materials, suppliers, onUpdateTransaction, onDeleteTransaction, onDeleteTransactions, onFileUpload, onAddTransaction, onEditTransaction }) => {
    const [activeAttachment, setActiveAttachment] = useState<AttachmentState | null>(null);
    const [selectedReceiptTransaction, setSelectedReceiptTransaction] = useState<Transaction | null>(null);

    // --- Note Editing State ---
    const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
    const [editNoteContent, setEditNoteContent] = useState('');

    // --- Image Viewer State ---
    const [zoomScale, setZoomScale] = useState(1);
    const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const dragStartRef = useRef({ x: 0, y: 0 });
    const imageRef = useRef<HTMLImageElement>(null);
    const imageContainerRef = useRef<HTMLDivElement>(null);

    // --- Filter & Sort States ---
    const [filterType, setFilterType] = useState<TransactionType | 'ALL'>('ALL');
    const [searchTerm, setSearchTerm] = useState('');

    // Advanced Filters
    const [dateRange, setDateRange] = useState<{ start: string; end: string }>({ start: '', end: '' });
    const [supplierFilter, setSupplierFilter] = useState<string>('ALL');
    const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'date', direction: 'desc' });

    // UI States
    const [activeHeaderMenu, setActiveHeaderMenu] = useState<string | null>(null);
    const [showCalendar, setShowCalendar] = useState(false);
    const [selectedDate, setSelectedDate] = useState<string | null>(null); // From Calendar View

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(20);
    const [selectedTxIds, setSelectedTxIds] = useState<Set<string>>(new Set());
    const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

    // Menu State
    const [activeActionMenuId, setActiveActionMenuId] = useState<string | null>(null);
    const [menuPosition, setMenuPosition] = useState<{ top: number, right: number } | null>(null);
    const actionMenuRef = useRef<HTMLDivElement>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);

    const listTopRef = useRef<HTMLDivElement>(null);
    const headerMenuRef = useRef<HTMLDivElement>(null);

    // Delete Modal State
    const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean, type: 'single' | 'bulk', id?: string, customMessage?: string }>({ isOpen: false, type: 'single' });

    const PREVIEW_LIMIT = 3;

    // Reset viewer when attachment opens/closes or changes image
    useEffect(() => {
        if (activeAttachment) {
            setZoomScale(1);
            setPanPosition({ x: 0, y: 0 });
        }
    }, [activeAttachment?.currentIdx, activeAttachment?.txId]);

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

    useEffect(() => { setCurrentPage(1); setSelectedTxIds(new Set()); }, [filterType, searchTerm, itemsPerPage, selectedDate, dateRange, supplierFilter, sortConfig]);

    const toggleExpand = (id: string) => setExpandedItems(prev => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
    const toggleSelection = (id: string) => setSelectedTxIds(prev => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });

    const getMaterialName = (id: string) => { const m = materials.find(mat => mat.id === id); return m ? m.name : 'Unknown'; };
    const getMaterialSpec = (id: string) => { const m = materials.find(mat => mat.id === id); return m ? m.spec : ''; };
    const getSupplierName = (id?: string) => { if (!id) return null; return suppliers.find(s => s.id === id)?.name; };

    // Fixed Date Format Logic
    const formatDate = (dateStr: string) => {
        if (!dateStr) return '-';
        try {
            const date = new Date(dateStr);
            const year = date.getFullYear().toString().slice(2);
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
            const weekday = weekdays[date.getDay()];

            return `${year}. ${month}. ${day}. (${weekday})`;
        } catch (e) {
            return dateStr;
        }
    };

    const formatTime = (dateStr: string) => {
        return new Date(dateStr).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    };

    // ... Filter Logic ...
    const filteredTransactions = useMemo(() => {
        return transactions.filter(tx => {
            // Date Range
            if (dateRange.start && tx.date < dateRange.start) return false;
            if (dateRange.end) {
                const endDate = new Date(dateRange.end);
                endDate.setHours(23, 59, 59, 999);
                if (new Date(tx.date) > endDate) return false;
            }

            // Calendar Selection (Local Time Check)
            if (selectedDate) {
                const txDate = new Date(tx.date);
                const y = txDate.getFullYear();
                const m = String(txDate.getMonth() + 1).padStart(2, '0');
                const d = String(txDate.getDate()).padStart(2, '0');
                const txDateStr = `${y}-${m}-${d}`;

                if (txDateStr !== selectedDate) return false;
            }

            // Type Filter
            if (filterType !== 'ALL' && tx.type !== filterType) return false;

            // Supplier/Target Filter
            if (supplierFilter !== 'ALL') {
                const target = tx.projectName || tx.targetLocation || tx.supplierId;
                if (target !== supplierFilter && tx.supplierId !== supplierFilter) return false;
            }

            // Search Term
            if (searchTerm) {
                const term = searchTerm.toLowerCase();
                const matMatch = tx.items.some(i => getMaterialName(i.materialId).toLowerCase().includes(term));
                const noteMatch = tx.note?.toLowerCase().includes(term);
                const targetMatch = (tx.projectName || tx.targetLocation || getSupplierName(tx.supplierId) || '').toLowerCase().includes(term);
                return matMatch || noteMatch || targetMatch;
            }
            return true;
        }).sort((a, b) => {
            const dir = sortConfig.direction === 'asc' ? 1 : -1;

            if (sortConfig.key === 'date') {
                const dateDiff = (new Date(a.date).getTime() - new Date(b.date).getTime()) * dir;
                if (dateDiff !== 0) return dateDiff;
                // Secondary Sort: Item Name (Always A-Z for consistency relative to the group)
                const nameA = getMaterialName(a.items[0]?.materialId || '');
                const nameB = getMaterialName(b.items[0]?.materialId || '');
                return nameA.localeCompare(nameB);
            }
            if (sortConfig.key === 'type') return a.type.localeCompare(b.type) * dir;
            if (sortConfig.key === 'itemCount') return (a.items.reduce((acc, i) => acc + i.quantity, 0) - b.items.reduce((acc, i) => acc + i.quantity, 0)) * dir;
            if (sortConfig.key === 'target') {
                const targetA = a.projectName || a.targetLocation || getSupplierName(a.supplierId) || '';
                const targetB = b.projectName || b.targetLocation || getSupplierName(b.supplierId) || '';
                return targetA.localeCompare(targetB) * dir;
            }
            if (sortConfig.key === 'itemName') {
                const nameA = getMaterialName(a.items[0]?.materialId || '');
                const nameB = getMaterialName(b.items[0]?.materialId || '');
                return nameA.localeCompare(nameB) * dir;
            }
            return 0;
        });
    }, [transactions, searchTerm, filterType, selectedDate, dateRange, supplierFilter, sortConfig, materials, suppliers]);

    const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / itemsPerPage));
    const paginatedTransactions = filteredTransactions.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const toggleSelectAll = () => {
        if (selectedTxIds.size === filteredTransactions.length) setSelectedTxIds(new Set());
        else setSelectedTxIds(new Set(filteredTransactions.map(t => t.id)));
    };

    const handleSort = (key: SortKey) => {
        setSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
        }));
    };

    const handleHeaderClick = (menu: string) => {
        setActiveHeaderMenu(prev => prev === menu ? null : menu);
    };

    const getTypeColor = (type: TransactionType) => {
        switch (type) {
            case TransactionType.INBOUND: return 'text-green-600 bg-green-50 border-green-200 dark:text-green-400 dark:bg-green-900/20 dark:border-green-700';
            case TransactionType.OUTBOUND: return 'text-orange-600 bg-orange-50 border-orange-200 dark:text-orange-400 dark:bg-orange-900/20 dark:border-orange-700';
            case TransactionType.ORDER: return 'text-blue-600 bg-blue-50 border-blue-200 dark:text-blue-400 dark:bg-blue-900/20 dark:border-blue-700';
            case TransactionType.TRANSFER: return 'text-purple-600 bg-purple-50 border-purple-200 dark:text-purple-400 dark:bg-purple-900/20 dark:border-purple-700';
            case TransactionType.RETURN: return 'text-cyan-600 bg-cyan-50 border-cyan-200 dark:text-cyan-400 dark:bg-cyan-900/20 dark:border-cyan-700';
            default: return 'text-slate-600 bg-slate-50 border-slate-200 dark:text-slate-400 dark:bg-slate-700/50 dark:border-slate-600';
        }
    };

    const getTypeIcon = (type: TransactionType) => {
        switch (type) {
            case TransactionType.INBOUND: return <ArrowUpRight size={14} />;
            case TransactionType.OUTBOUND: return <ArrowDownLeft size={14} />;
            case TransactionType.ORDER: return <ShoppingCart size={14} />;
            case TransactionType.TRANSFER: return <ArrowRightLeft size={14} />;
            case TransactionType.RETURN: return <RotateCcw size={14} />;
            default: return <History size={14} />;
        }
    };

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

    // --- Attachment Handling (Gallery Logic) ---

    const handleAttachmentClick = (e: React.MouseEvent, tx: Transaction, type: 'image' | 'document') => {
        e.stopPropagation();

        const images: string[] = [];
        if (tx.imageUrl) images.push(tx.imageUrl);
        if (tx.metadata?.additionalImages) {
            images.push(...tx.metadata.additionalImages);
        }

        if (type === 'image' && images.length > 0) {
            setActiveAttachment({ txId: tx.id, type, images, currentIdx: 0 });
        } else if (type === 'document' && tx.documentUrl) {
            setActiveAttachment({ txId: tx.id, type, images: [tx.documentUrl], currentIdx: 0 });
        } else if (type === 'image' && onUpdateTransaction) {
            // Open upload if no images but we want to add
            setActiveAttachment({ txId: tx.id, type: 'image', images: [], currentIdx: 0 });
            fileInputRef.current?.setAttribute('accept', 'image/*,application/pdf');
            fileInputRef.current?.click();
        } else if (type === 'document' && onUpdateTransaction) {
            // Open upload if no document but we want to add
            setActiveAttachment({ txId: tx.id, type: 'document', images: [], currentIdx: 0 });
            fileInputRef.current?.setAttribute('accept', 'application/pdf');
            fileInputRef.current?.click();
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0 || !activeAttachment) return;

        const isImageSlot = activeAttachment.type === 'image';

        setIsUploading(true);
        try {
            const uploadedUrls: string[] = [];
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                // Validation
                if (isImageSlot && !file.type.startsWith('image/') && file.type !== 'application/pdf') continue;
                if (!isImageSlot && file.type !== 'application/pdf') continue;

                let url: string;
                if (onFileUpload) {
                    url = await onFileUpload(file);
                } else {
                    url = await fileToBase64(file);
                }
                uploadedUrls.push(url);
            }

            if (onUpdateTransaction && uploadedUrls.length > 0) {
                // Get current images
                const currentImages = [...activeAttachment.images];
                const newImages = [...currentImages, ...uploadedUrls];

                const updatePayload = isImageSlot ? {
                    attachmentUrls: newImages // Use array helper in hook
                } : { documentUrl: uploadedUrls[0] }; // Document is still single for now

                onUpdateTransaction(activeAttachment.txId, updatePayload as any);

                // Update local state immediately for UX
                setActiveAttachment(prev => prev ? {
                    ...prev,
                    images: newImages,
                    currentIdx: newImages.length - 1 // Jump to new image
                } : null);
            }
        } catch (error) {
            console.error("Upload failed", error);
            alert("업로드 실패: " + (error instanceof Error ? error.message : "알 수 없는 오류"));
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleDeleteCurrentAttachment = async () => {
        if (!activeAttachment || !onUpdateTransaction) return;
        if (!window.confirm("정말 이 파일을 삭제하시겠습니까?")) return;

        if (activeAttachment.type === 'document') {
            onUpdateTransaction(activeAttachment.txId, { documentUrl: null } as any);
            setActiveAttachment(null);
        } else {
            // Remove current image from array
            const newImages = activeAttachment.images.filter((_, idx) => idx !== activeAttachment.currentIdx);

            onUpdateTransaction(activeAttachment.txId, { attachmentUrls: newImages } as any);

            if (newImages.length === 0) {
                setActiveAttachment(null);
            } else {
                setActiveAttachment({
                    ...activeAttachment,
                    images: newImages,
                    currentIdx: Math.max(0, activeAttachment.currentIdx - 1)
                });
            }
        }
    };

    // --- Image Pan & Zoom Logic ---
    const handleMouseDown = (e: React.MouseEvent) => {
        if (zoomScale > 1) {
            setIsDragging(true);
            dragStartRef.current = {
                x: e.clientX - panPosition.x,
                y: e.clientY - panPosition.y
            };
        }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (isDragging) {
            setPanPosition({
                x: e.clientX - dragStartRef.current.x,
                y: e.clientY - dragStartRef.current.y
            });
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    // Wheel Zoom Logic (Mouse Pointer Zoom)
    const handleWheel = (e: React.WheelEvent) => {
        e.stopPropagation();
        if (!imageContainerRef.current) return;
        const delta = e.deltaY > 0 ? -0.2 : 0.2;
        const newScale = Math.min(Math.max(zoomScale + delta, 1), 5);

        if (newScale === 1) {
            setZoomScale(1);
            setPanPosition({ x: 0, y: 0 });
            return;
        }

        const rect = imageContainerRef.current.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const relativeMouseX = mouseX - centerX;
        const relativeMouseY = mouseY - centerY;

        const scaleRatio = newScale / zoomScale;
        const newPanX = relativeMouseX - (relativeMouseX - panPosition.x) * scaleRatio;
        const newPanY = relativeMouseY - (relativeMouseY - panPosition.y) * scaleRatio;

        setZoomScale(newScale);
        setPanPosition({ x: newPanX, y: newPanY });
    };

    const openDocument = (url: string) => {
        if (!url) return;
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    // --- Deletion Logic ---

    const handleBulkDeleteClick = () => {
        if (!onDeleteTransactions || selectedTxIds.size === 0) return;
        setDeleteModal({ isOpen: true, type: 'bulk' });
    };

    const handleRowDeleteClick = (id: string) => {
        if (!onDeleteTransaction) return;

        const tx = transactions.find(t => t.id === id);
        let warningMessage = '정말 이 기록을 삭제하시겠습니까?';

        if (tx && (tx.type === TransactionType.INBOUND || tx.type === TransactionType.RETURN)) {
            const riskyItems: string[] = [];
            tx.items.forEach(item => {
                const mat = materials.find(m => m.id === item.materialId);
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
            onDeleteTransactions(Array.from(selectedTxIds));
            setSelectedTxIds(new Set());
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

    const ActiveFilterIndicator = () => {
        const filters = [];
        if (dateRange.start || dateRange.end) filters.push(`기간: ${dateRange.start || '...'} ~ ${dateRange.end || '...'}`);
        if (filterType !== 'ALL') filters.push(`구분: ${filterType}`);
        if (supplierFilter !== 'ALL') filters.push(`대상: ${getSupplierName(supplierFilter) || supplierFilter}`);
        if (selectedDate) filters.push(`날짜: ${selectedDate}`);

        if (filters.length === 0) return null;

        return (
            <div className="flex flex-wrap gap-2 items-center mb-3 px-1">
                {filters.map((f, i) => (
                    <span key={i} className="text-xs bg-brand-50 text-brand-700 px-2 py-1 rounded-full font-bold border border-brand-100 flex items-center gap-1 dark:bg-brand-900/20 dark:text-brand-300 dark:border-brand-700">
                        {f}
                    </span>
                ))}
                <button
                    onClick={() => {
                        setDateRange({ start: '', end: '' });
                        setFilterType('ALL');
                        setSupplierFilter('ALL');
                        setSelectedDate(null);
                    }}
                    className="text-xs text-slate-400 hover:text-red-500 underline ml-1 dark:text-slate-500 dark:hover:text-red-400"
                >
                    초기화
                </button>
            </div>
        );
    };

    const activeTx = useMemo(() => transactions.find(t => t.id === activeActionMenuId), [transactions, activeActionMenuId]);

    return (
        <div className="flex flex-col space-y-4 pb-20 md:pb-0 h-full relative" ref={listTopRef}>

            {/* ... (Top Controls & Calendar same as before) ... */}
            <div className="flex flex-col gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-card border border-slate-300 dark:border-slate-700 sticky top-0 md:static z-20">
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
                            selectedDate={selectedDate}
                            onSelectDate={(date) => { setSelectedDate(date); if (date) setShowCalendar(false); }}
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
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    {selectedTxIds.size > 0 && onDeleteTransactions && (
                        <button
                            onClick={handleBulkDeleteClick}
                            className="flex items-center gap-2 px-4 py-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg font-bold hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors whitespace-nowrap shadow-sm"
                        >
                            <Trash2 size={18} /> <span className="hidden sm:inline">삭제 ({selectedTxIds.size})</span>
                        </button>
                    )}
                </div>
                <ActiveFilterIndicator />
            </div>

            {/* --- Desktop Table View --- */}
            <div className="hidden md:block bg-white dark:bg-slate-800 rounded-xl shadow-card border border-slate-300 dark:border-slate-700 overflow-visible min-h-[400px] flex flex-col">
                {/* ... (Table Header & Body Logic same as before) ... */}
                {/* Update only the image button rendering */}
                <div className="overflow-visible flex-1">
                    <table className="w-full text-left border-collapse table-fixed">
                        <thead className="bg-slate-50/80 dark:bg-slate-700/80 backdrop-blur sticky top-0 z-30 border-b-2 border-slate-300 dark:border-slate-600">
                            <tr>
                                <th className="p-4 w-12 text-center text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider border-r border-slate-200 dark:border-slate-600">
                                    <button onClick={toggleSelectAll} className="text-slate-400 dark:text-slate-500 hover:text-brand-600 dark:hover:text-brand-400">
                                        {selectedTxIds.size > 0 && selectedTxIds.size === filteredTransactions.length ? <CheckSquare size={18} className="text-brand-600 dark:text-brand-400" /> : <Square size={18} />}
                                    </button>
                                </th>
                                <th className="p-4 w-40 relative group border-r border-slate-200 dark:border-slate-600">
                                    <button onClick={() => handleHeaderClick('date')} className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider hover:text-brand-600 dark:hover:text-brand-400 ${activeHeaderMenu === 'date' || dateRange.start ? 'text-brand-600 dark:text-brand-400' : 'text-slate-500 dark:text-slate-400'}`}>
                                        날짜 <ChevronDown size={14} className={`transition-transform ${activeHeaderMenu === 'date' ? 'rotate-180' : ''}`} />
                                    </button>
                                    {/* ... Date Menu ... */}
                                </th>
                                <th className="p-4 w-32 relative border-r border-slate-200 dark:border-slate-600 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">구분</th>
                                <th className="p-4 w-auto relative border-r border-slate-200 dark:border-slate-600 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">품목 내역</th>
                                <th className="p-4 w-48 relative border-r border-slate-200 dark:border-slate-600 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">상세 정보</th>
                                <th className="p-4 w-28 text-center text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">관리</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                            {paginatedTransactions.map((tx) => {
                                const isSelected = selectedTxIds.has(tx.id);
                                const isExpanded = expandedItems.has(tx.id);
                                const visibleItems = isExpanded ? tx.items : tx.items.slice(0, 3);
                                const remainingCount = tx.items.length - 3;
                                const isEditingNote = editingNoteId === tx.id;

                                // Check for images
                                const hasImages = !!tx.imageUrl || (tx.metadata?.additionalImages && tx.metadata.additionalImages.length > 0);
                                const imageCount = (tx.imageUrl ? 1 : 0) + (tx.metadata?.additionalImages?.length || 0);

                                return (
                                    <tr key={tx.id} className={`group hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors bg-white dark:bg-slate-800 ${isSelected ? 'bg-brand-50/30 dark:bg-brand-900/20' : ''}`} onClick={() => !isEditingNote && toggleSelection(tx.id)}>
                                        {/* ... Checkbox & Date & Type & Items columns ... */}
                                        <td className="p-4 text-center align-middle border-r border-slate-100 dark:border-slate-700" onClick={(e) => { e.stopPropagation(); !isEditingNote && toggleSelection(tx.id); }}>
                                            <button className="text-slate-400 dark:text-slate-500 hover:text-brand-600 dark:hover:text-brand-400">
                                                {isSelected ? <CheckSquare size={18} className="text-brand-600 dark:text-brand-400" /> : <Square size={18} />}
                                            </button>
                                        </td>
                                        <td className="p-4 align-middle whitespace-nowrap border-r border-slate-100 dark:border-slate-700">
                                            <div className="font-bold text-slate-800 dark:text-slate-100 text-sm mb-0.5">{formatDate(tx.date)}</div>
                                            <div className="text-xs text-slate-400 dark:text-slate-500">{formatTime(tx.date)}</div>
                                        </td>
                                        <td className="p-4 align-middle border-r border-slate-100 dark:border-slate-700">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border whitespace-nowrap shadow-sm ${getTypeColor(tx.type)}`}>
                                                {getTypeIcon(tx.type)} {tx.type}
                                            </span>
                                        </td>
                                        <td className="p-4 align-top py-4 border-r border-slate-100 dark:border-slate-700">
                                            {/* ... Items Rendering ... */}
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
                                                        <div className="flex items-center gap-1 shrink-0 ml-4 bg-slate-50 dark:bg-slate-700/50 px-1.5 py-0.5 rounded border border-slate-100 dark:border-slate-600">
                                                            <span className="font-bold text-slate-900 dark:text-slate-100">{item.quantity.toLocaleString()}</span>
                                                            <span className="text-xs text-slate-400 dark:text-slate-500">{materials.find(m => m.id === item.materialId)?.unit}</span>
                                                        </div>
                                                    </div>
                                                ))}
                                                {remainingCount > 0 && <button onClick={(e) => { e.stopPropagation(); toggleExpand(tx.id); }} className="text-xs text-slate-400 dark:text-slate-500 pl-3.5 hover:text-blue-600 dark:hover:text-blue-400 hover:underline flex items-center gap-1 transition-colors mt-1">{isExpanded ? '접기' : `+${remainingCount}개 품목 더보기`}</button>}
                                            </div>
                                            <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 p-2 rounded border border-transparent hover:border-slate-100 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors group/note" onClick={(e) => e.stopPropagation()}>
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
                                        <td className="p-4 align-middle border-r border-slate-100 dark:border-slate-700">
                                            {/* ... Info Badges ... */}
                                            <div className="flex flex-col gap-1.5">
                                                {(tx.projectName || tx.targetLocation || tx.supplierId) ? (
                                                    <>
                                                        {tx.projectName && <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-2 py-1 rounded w-fit"><HardHat size={12} className="text-orange-500 dark:text-orange-400 shrink-0" /><span className="truncate max-w-[120px]">{tx.projectName}</span></div>}
                                                        {tx.targetLocation && <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-2 py-1 rounded w-fit"><MapPin size={12} className="text-purple-500 dark:text-purple-400 shrink-0" /><span className="truncate max-w-[120px]">{tx.targetLocation}</span></div>}
                                                        {tx.supplierId && <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-2 py-1 rounded w-fit"><Users size={12} className="text-blue-500 dark:text-blue-400 shrink-0" /><span className="truncate max-w-[120px]">{getSupplierName(tx.supplierId)}</span></div>}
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
                {/* Desktop Pagination - inside table container */}
                {filteredTransactions.length > 0 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t border-slate-200 dark:border-slate-700 mt-auto">
                        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                            <span>페이지당</span>
                            <select
                                value={itemsPerPage}
                                onChange={(e) => setItemsPerPage(Number(e.target.value))}
                                className="border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1 bg-white dark:bg-slate-700 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
                            >
                                <option value={10}>10</option>
                                <option value={20}>20</option>
                                <option value={50}>50</option>
                                <option value={100}>100</option>
                            </select>
                            <span>개</span>
                            <span className="text-slate-400 dark:text-slate-500 ml-2">
                                (총 {filteredTransactions.length}건)
                            </span>
                        </div>
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => setCurrentPage(1)}
                                disabled={currentPage === 1}
                                className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                title="첫 페이지"
                            >
                                <ChevronsLeft size={18} />
                            </button>
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                title="이전 페이지"
                            >
                                <ChevronLeft size={18} />
                            </button>
                            <span className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                                {currentPage} / {totalPages}
                            </span>
                            <button
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                title="다음 페이지"
                            >
                                <ChevronRight size={18} />
                            </button>
                            <button
                                onClick={() => setCurrentPage(totalPages)}
                                disabled={currentPage === totalPages}
                                className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                title="마지막 페이지"
                            >
                                <ChevronsRight size={18} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* --- Mobile List View --- */}
            <div className="md:hidden space-y-3">
                {paginatedTransactions.map((tx) => {
                    const hasImages = !!tx.imageUrl || (tx.metadata?.additionalImages && tx.metadata.additionalImages.length > 0);
                    const imageCount = (tx.imageUrl ? 1 : 0) + (tx.metadata?.additionalImages?.length || 0);

                    return (
                        <div key={tx.id} className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-300 dark:border-slate-700 flex flex-col gap-3 relative overflow-hidden" onClick={() => toggleExpand(tx.id)}>
                            {/* ... (Mobile card rendering - update image button) ... */}
                            <div className="flex justify-between items-start pl-2">
                                <div className="flex flex-col gap-1">
                                    {/* ... date and type ... */}
                                    <span className="text-xs font-bold text-slate-400 dark:text-slate-500 flex items-center gap-1">{formatDate(tx.date)} {new Date(tx.date).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}</span>
                                    <div className="flex items-center gap-2"><span className={`text-xs font-bold px-2 py-0.5 rounded border ${getTypeColor(tx.type)}`}>{tx.type}</span></div>
                                </div>

                                <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                                    {tx.documentUrl ? <button onClick={(e) => handleAttachmentClick(e, tx, 'document')} className="p-2 bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400 rounded-lg"><FileText size={16} /></button> : onUpdateTransaction && <button onClick={(e) => handleAttachmentClick(e, tx, 'document')} className="p-2 bg-slate-50 dark:bg-slate-700 text-slate-400 dark:text-slate-500 rounded-lg"><FileText size={16} /></button>}

                                    {hasImages ? (
                                        <button onClick={(e) => handleAttachmentClick(e, tx, 'image')} className="p-2 bg-slate-50 dark:bg-slate-700 text-blue-500 dark:text-blue-400 rounded-lg relative">
                                            <ImageIcon size={16} />
                                            {imageCount > 1 && <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold shadow-sm">{imageCount}</span>}
                                        </button>
                                    ) : (
                                        onUpdateTransaction && <button onClick={(e) => handleAttachmentClick(e, tx, 'image')} className="p-2 bg-slate-50 dark:bg-slate-700 text-slate-400 dark:text-slate-500 rounded-lg"><Camera size={16} /></button>
                                    )}
                                    <button onClick={(e) => toggleActionMenu(e, tx.id)} className="p-2 bg-slate-100 dark:bg-slate-600 text-slate-500 dark:text-slate-400 rounded-lg"><MoreHorizontal size={16} /></button>
                                </div>
                            </div>
                            {/* ... items ... */}
                        </div>
                    );
                })}
            </div>

            {/* Mobile Pagination Controls - only visible on mobile */}
            {filteredTransactions.length > 0 && (
                <div className="md:hidden flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-card border border-slate-300 dark:border-slate-700">
                    <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                        <span>페이지당</span>
                        <select
                            value={itemsPerPage}
                            onChange={(e) => setItemsPerPage(Number(e.target.value))}
                            className="border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1 bg-white dark:bg-slate-700 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
                        >
                            <option value={10}>10</option>
                            <option value={20}>20</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                        </select>
                        <span>개</span>
                        <span className="text-slate-400 dark:text-slate-500 ml-2">
                            (총 {filteredTransactions.length}건)
                        </span>
                    </div>
                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => setCurrentPage(1)}
                            disabled={currentPage === 1}
                            className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            title="첫 페이지"
                        >
                            <ChevronsLeft size={18} />
                        </button>
                        <button
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            title="이전 페이지"
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <span className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                            {currentPage} / {totalPages}
                        </span>
                        <button
                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages}
                            className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            title="다음 페이지"
                        >
                            <ChevronRight size={18} />
                        </button>
                        <button
                            onClick={() => setCurrentPage(totalPages)}
                            disabled={currentPage === totalPages}
                            className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            title="마지막 페이지"
                        >
                            <ChevronsRight size={18} />
                        </button>
                    </div>
                </div>
            )}

            <input type="file" ref={fileInputRef} className="hidden" multiple accept="image/*,application/pdf" onChange={handleFileUpload} />

            {/* Attachment Manager Modal (Gallery) */}
            {activeAttachment && (
                <div className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center p-4 backdrop-blur-sm" onClick={() => !isUploading && setActiveAttachment(null)}>
                    <div className="relative max-w-full max-h-[80vh] flex-1 flex items-center justify-center overflow-hidden w-full" onClick={(e) => e.stopPropagation()}>
                        {/* Image/Doc Renderer */}
                        {activeAttachment.images.length > 0 ? (
                            (() => {
                                const currentUrl = activeAttachment.images[activeAttachment.currentIdx];
                                const isPdf = currentUrl.toLowerCase().includes('.pdf') || currentUrl.startsWith('data:application/pdf');

                                return isPdf ? (
                                    <div className="w-full h-full bg-slate-100 dark:bg-slate-900 rounded-lg overflow-hidden flex flex-col relative">
                                        <iframe src={currentUrl} className="w-full h-full min-h-[60vh] border-0 relative z-10" title="PDF Viewer" />
                                        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-20">
                                            <button onClick={() => openDocument(currentUrl)} className="bg-white/90 dark:bg-slate-800/90 backdrop-blur text-slate-800 dark:text-slate-100 px-4 py-2 rounded-full shadow-lg border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center gap-2 hover:bg-white dark:hover:bg-slate-700 transition-colors"><ExternalLink size={14} /> PDF 원본 열기</button>
                                        </div>
                                    </div>
                                ) : (
                                    <div
                                        ref={imageContainerRef}
                                        className="relative w-full h-full flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing"
                                        onMouseDown={handleMouseDown}
                                        onMouseMove={handleMouseMove}
                                        onMouseUp={handleMouseUp}
                                        onMouseLeave={handleMouseUp}
                                        onWheel={handleWheel}
                                    >
                                        <img
                                            ref={imageRef}
                                            src={currentUrl}
                                            alt="Attachment"
                                            className="max-w-full max-h-full object-contain transition-transform duration-100 ease-out"
                                            style={{ transform: `translate(${panPosition.x}px, ${panPosition.y}px) scale(${zoomScale})` }}
                                            draggable={false}
                                        />
                                    </div>
                                );
                            })()
                        ) : (
                            <div className="text-white text-center">파일이 없습니다.</div>
                        )}

                        {/* Left Arrow */}
                        {activeAttachment.images.length > 1 && (
                            <button
                                onClick={(e) => { e.stopPropagation(); setActiveAttachment(prev => prev ? ({ ...prev, currentIdx: (prev.currentIdx - 1 + prev.images.length) % prev.images.length }) : null); }}
                                className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 text-white p-3 rounded-full hover:bg-black/70 transition-colors z-20"
                            >
                                <ChevronLeft size={24} />
                            </button>
                        )}
                        {/* Right Arrow */}
                        {activeAttachment.images.length > 1 && (
                            <button
                                onClick={(e) => { e.stopPropagation(); setActiveAttachment(prev => prev ? ({ ...prev, currentIdx: (prev.currentIdx + 1) % prev.images.length }) : null); }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 text-white p-3 rounded-full hover:bg-black/70 transition-colors z-20"
                            >
                                <ChevronRight size={24} />
                            </button>
                        )}
                    </div>

                    {/* Gallery Strip */}
                    {activeAttachment.images.length > 1 && (
                        <div className="h-16 w-full flex justify-center gap-2 mt-4 px-4 overflow-x-auto no-scrollbar" onClick={(e) => e.stopPropagation()}>
                            {activeAttachment.images.map((img, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setActiveAttachment(prev => prev ? ({ ...prev, currentIdx: idx }) : null)}
                                    className={`w-12 h-12 rounded-lg border-2 overflow-hidden flex-shrink-0 transition-all ${idx === activeAttachment.currentIdx ? 'border-blue-500 dark:border-blue-400 scale-110' : 'border-transparent opacity-50 hover:opacity-100'}`}
                                >
                                    {(img.toLowerCase().includes('.pdf') || img.startsWith('data:application/pdf')) ? (
                                        <div className="w-full h-full bg-slate-800 dark:bg-slate-900 flex items-center justify-center text-red-400"><FileText size={20} /></div>
                                    ) : (
                                        <img src={img} alt={`thumb-${idx}`} className="w-full h-full object-cover" />
                                    )}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Action Toolbar */}
                    <div className="mt-4 flex items-center gap-3 bg-white/10 backdrop-blur-md p-2 rounded-2xl border border-white/10 animate-slide-up" onClick={(e) => e.stopPropagation()}>
                        {/* ... Zoom buttons ... */}
                        {activeAttachment.images.length > 0 && activeAttachment.type === 'image' && !(activeAttachment.images[activeAttachment.currentIdx].toLowerCase().includes('.pdf')) && (
                            <>
                                <button onClick={() => { /* ... zoom out logic ... */ setZoomScale(Math.max(1, zoomScale - 0.5)); }} className="p-2 hover:bg-white/10 rounded-xl text-white transition-colors disabled:opacity-50" disabled={zoomScale <= 1}><ZoomOut size={20} /></button>
                                <span className="text-white text-xs font-mono w-8 text-center">{Math.round(zoomScale * 100)}%</span>
                                <button onClick={() => { /* ... zoom in logic ... */ setZoomScale(Math.min(5, zoomScale + 0.5)); }} className="p-2 hover:bg-white/10 rounded-xl text-white transition-colors disabled:opacity-50" disabled={zoomScale >= 5}><ZoomIn size={20} /></button>
                                <div className="w-px h-6 bg-white/20"></div>
                            </>
                        )}

                        {/* Upload / Delete */}
                        {onUpdateTransaction && (
                            <>
                                <button
                                    onClick={() => {
                                        fileInputRef.current?.setAttribute('accept', activeAttachment.type === 'image' ? 'image/*' : 'application/pdf');
                                        fileInputRef.current?.setAttribute('multiple', activeAttachment.type === 'image' ? 'true' : 'false');
                                        fileInputRef.current?.click();
                                    }}
                                    disabled={isUploading}
                                    className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors text-sm font-medium"
                                >
                                    {isUploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
                                    {activeAttachment.type === 'image' ? '사진 추가' : '파일 변경'}
                                </button>

                                {activeAttachment.images.length > 0 && (
                                    <>
                                        <div className="w-px h-6 bg-white/20"></div>
                                        <button
                                            onClick={handleDeleteCurrentAttachment}
                                            disabled={isUploading}
                                            className="flex items-center gap-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/40 text-red-400 hover:text-red-200 rounded-xl transition-colors text-sm font-medium"
                                        >
                                            <Trash2 size={16} />
                                            {activeAttachment.type === 'image' ? '이 사진 삭제' : '삭제'}
                                        </button>
                                    </>
                                )}
                            </>
                        )}
                        <div className="w-px h-6 bg-white/20"></div>
                        <button className="p-2 hover:bg-white/10 rounded-xl text-white/50 hover:text-white transition-colors" onClick={() => setActiveAttachment(null)}>
                            <X size={20} />
                        </button>
                    </div>
                </div>
            )}

            {/* ... (Menu Portals, Receipt Modal etc.) ... */}
            {/* ... (Same as original) ... */}
            {activeActionMenuId && activeTx && menuPosition && createPortal(
                <>
                    <div className="fixed inset-0 z-[60]" onClick={() => setActiveActionMenuId(null)}></div>
                    <div ref={actionMenuRef} className="fixed bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 z-[70] w-48 animate-scale-in overflow-hidden text-left ring-1 ring-black/5 dark:ring-white/5" style={{ top: menuPosition.top, right: menuPosition.right }} onClick={(e) => e.stopPropagation()}>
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
                            <div className="border-t border-slate-100 dark:border-slate-700 mt-1">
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
            <ConfirmationModal isOpen={deleteModal.isOpen} onClose={() => setDeleteModal({ ...deleteModal, isOpen: false })} onConfirm={performDelete} title="기록 삭제" message={deleteModal.customMessage || (deleteModal.type === 'bulk' ? `선택된 ${selectedTxIds.size}개의 기록을 삭제하시겠습니까?` : '정말 이 기록을 삭제하시겠습니까?')} confirmText="삭제하기" cancelText="취소" />
        </div>
    );
};

export default TransactionHistory;
