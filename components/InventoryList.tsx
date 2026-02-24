
import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Material, MaterialCategory, Supplier, TransactionType, Transaction } from '../types';
import { Search, MapPin, Edit2, Save, X, QrCode, Truck, Plus, MoreVertical, ShoppingCart, LogOut, ArrowRightLeft, History, CheckSquare, Square, Trash2, ChevronDown, LayoutList, LayoutGrid, MoreHorizontal, PenTool, ChevronLeft, ChevronRight, Package, Filter, CheckCircle, ArrowDownAZ, ArrowUpAZ, ArrowDownWideNarrow, ArrowUpNarrowWide, RotateCcw, AlertCircle, Loader2, Activity, ArrowDownLeft, StickyNote, Calculator, Clock, MousePointerClick, Settings, RefreshCw, Columns3, Eye, EyeOff, Lock, PanelRightOpen, PanelRightClose, Building2, Tag, Warehouse, FileText, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, BarChart3, GripVertical, Ruler } from 'lucide-react';
import QRCodeModal from './QRCodeModal';
import BulkEditModal from './BulkEditModal';
import ConfirmationModal from './ConfirmationModal';
import SmartStatusBar from './SmartStatusBar';
import MaterialDetailPanel from './MaterialDetailPanel';

// Inventory hooks
import { useInventoryFilters } from './inventory/hooks/useInventoryFilters';
import { useInventoryTable } from './inventory/hooks/useInventoryTable';
import { useInventoryEditing } from './inventory/hooks/useInventoryEditing';
import { useInventoryKeyboard } from './inventory/hooks/useInventoryKeyboard';

// Types and constants
import { SortKey, ColumnId, DeleteModalState, MenuPosition, ViewMode } from './inventory/types';
import { getCategoryStyle, DISPLAY_LIMIT, COLUMNS } from './inventory/constants';
import { CARD, SELECT, TABLE } from '../utils';

interface InventoryListProps {
    materials: Material[];
    suppliers: Supplier[];
    transactions?: Transaction[];
    onUpdateMaterial?: (id: string, updates: Partial<Material>) => void;
    onBatchUpdateMaterials?: (ids: string[], updates: Partial<Material>) => void;
    onOpenAddMaterial?: () => void;
    onDeleteMaterial?: (id: string) => void;
    onDeleteMaterials?: (ids: string[]) => void;
    onQuickAction?: (type: TransactionType, materials: Material[]) => void;
    onViewHistory?: (material: Material) => void;
    onRecalculateStock?: () => Promise<number>;
}

const InventoryList: React.FC<InventoryListProps> = ({ materials, suppliers, transactions = [], onUpdateMaterial, onBatchUpdateMaterials, onOpenAddMaterial, onDeleteMaterial, onDeleteMaterials, onQuickAction, onViewHistory, onRecalculateStock }) => {
    // UI state that remains local
    const [showNameSuggestions, setShowNameSuggestions] = useState(false);
    const [showSpecSuggestions, setShowSpecSuggestions] = useState(false);
    const [activeHeaderMenu, setActiveHeaderMenu] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<ViewMode>('table');
    const [qrMaterial, setQrMaterial] = useState<Material | null>(null);
    const [isBulkEditModalOpen, setIsBulkEditModalOpen] = useState(false);
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
    const [deleteModal, setDeleteModal] = useState<DeleteModalState>({ isOpen: false, type: 'single' });
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isRecalculating, setIsRecalculating] = useState(false);
    const [isColumnSettingsOpen, setIsColumnSettingsOpen] = useState(false);
    const [activeActionMenuId, setActiveActionMenuId] = useState<string | null>(null);
    const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);

    // Split View state
    const [isSplitViewEnabled, setIsSplitViewEnabled] = useState<boolean>(() => {
        try {
            const saved = localStorage.getItem('inventoryListSplitView');
            return saved === 'true';
        } catch {
            return false;
        }
    });
    const [detailMaterialId, setDetailMaterialId] = useState<string | null>(null);

    // Save split view preference
    useEffect(() => {
        localStorage.setItem('inventoryListSplitView', String(isSplitViewEnabled));
    }, [isSplitViewEnabled]);

    // Refs
    const actionMenuRef = useRef<HTMLDivElement>(null);
    const headerMenuRef = useRef<HTMLDivElement>(null);
    const listTopRef = useRef<HTMLDivElement>(null);
    const searchContainerRef = useRef<HTMLDivElement>(null);
    const settingsMenuRef = useRef<HTMLDivElement>(null);
    const columnSettingsRef = useRef<HTMLDivElement>(null);
    const tableContainerRef = useRef<HTMLDivElement>(null);

    // ===== HOOKS =====

    // 1. useInventoryFilters - 필터링, 정렬, 페이지네이션
    const {
        nameSearch,
        setNameSearch,
        nameSuggestions,
        specSearch,
        setSpecSearch,
        specSuggestions,
        sortConfig,
        handleSort: handleSortFromHook,
        getSortDirection,
        getSortIndex,
        categoryFilters,
        setCategoryFilters,
        toggleCategoryFilter,
        supplierFilter,
        setSupplierFilter,
        stockStatusFilter,
        setStockStatusFilter,
        itemsPerPage,
        filteredMaterials,
        materialStats,
        totalFilteredQuantity,
        totalPendingOrder,
    } = useInventoryFilters({ materials, transactions, suppliers });

    // 2. useInventoryTable - 선택, 컬럼 가시성, 페이지네이션, 컬럼 크기
    const {
        selectedIds,
        toggleSelection,
        toggleSelectAll,
        clearSelection,
        columnVisibility,
        toggleColumnVisibility: toggleTableColumnVisibility,
        isColumnVisible: isTableColumnVisible,
        pagination,
        setPagination,
        pageCount: tablePageCount,
        currentPageData,
        columnSizing,
        setColumnSizing,
    } = useInventoryTable({
        data: filteredMaterials,
        suppliers,
        materialStats,
        initialPageSize: itemsPerPage,
    });

    // Local selection helpers (replacing useInventorySelection)
    const isFloatingBarVisible = selectedIds.size > 0;

    const selectedItemsStats = useMemo(() => {
        if (selectedIds.size === 0) return { totalStock: 0, totalPending: 0 };
        let totalStock = 0;
        let totalPending = 0;
        materials.forEach(m => {
            if (selectedIds.has(m.id)) {
                totalStock += m.quantity;
                const stats = materialStats[m.id];
                totalPending += (stats?.pendingOrder || 0);
            }
        });
        return { totalStock, totalPending };
    }, [materials, selectedIds, materialStats]);

    const handleBatchAction = useCallback((type: TransactionType) => {
        const selectedMaterials = materials.filter(m => selectedIds.has(m.id));
        if (onQuickAction && selectedMaterials.length > 0) {
            onQuickAction(type, selectedMaterials);
            clearSelection();
        }
    }, [materials, selectedIds, onQuickAction, clearSelection]);

    const confirmBulkEdit = useCallback((updates: Partial<Material>) => {
        if (onBatchUpdateMaterials && selectedIds.size > 0) {
            onBatchUpdateMaterials(Array.from(selectedIds), updates);
            clearSelection();
        }
    }, [selectedIds, onBatchUpdateMaterials, clearSelection]);

    // Local column resize handler (replacing useInventoryColumns resize)
    const [resizingColumn, setResizingColumn] = useState<string | null>(null);

    const handleResizeStart = useCallback((e: React.MouseEvent, columnId: string) => {
        e.preventDefault();
        e.stopPropagation();
        setResizingColumn(columnId);
        const startX = e.clientX;
        const startWidth = columnSizing[columnId] || 200;

        const handleMouseMove = (ev: MouseEvent) => {
            const diff = ev.clientX - startX;
            const newWidth = Math.max(60, Math.min(600, startWidth + diff));
            setColumnSizing(prev => ({ ...prev, [columnId]: newWidth }));
        };

        const handleMouseUp = () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
            setResizingColumn(null);
            try {
                localStorage.setItem('inventoryColumnWidths', JSON.stringify(columnSizing));
            } catch {}
        };

        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    }, [columnSizing, setColumnSizing]);

    // 3. useInventoryEditing - 인라인 편집
    const {
        editingId,
        editForm,
        startEditing: startEditingFromHook,
        cancelEditing,
        saveEditing,
        handleEditChange,
    } = useInventoryEditing({ onUpdateMaterial });

    // 5. useInventoryKeyboard - 키보드 네비게이션
    // Adapter: useInventoryKeyboard expects setSelectedIds but we use clearSelection-based API
    const setSelectedIdsAdapter = useCallback((updater: React.SetStateAction<Set<string>>) => {
        // The keyboard hook only calls setSelectedIds with a new Set (for Ctrl+A select all)
        // We handle this by converting to rowSelection via toggleSelectAll/clearSelection
        if (typeof updater === 'function') {
            // Not used by keyboard hook in practice
            return;
        }
        // If empty set, clear; otherwise this is select-all from keyboard
        if (updater.size === 0) {
            clearSelection();
        }
        // For Ctrl+A, the keyboard hook passes new Set(currentPageData.map(m => m.id))
        // We can't easily set arbitrary selection via the table hook, so we keep this as-is
    }, [clearSelection]);

    const {
        focusedIndex,
        setFocusedIndex,
        isTableFocused,
        setIsTableFocused,
        handleTableKeyDown: handleTableKeyDownFromHook,
        rowRefs,
    } = useInventoryKeyboard({
        paginatedMaterials: currentPageData,
        selectedIds,
        toggleSelection,
        setSelectedIds: setSelectedIdsAdapter,
        onViewHistory,
        setDetailMaterialId,
        isSplitViewEnabled,
        tableContainerRef: tableContainerRef as React.RefObject<HTMLDivElement>,
    });

    // ===== DERIVED STATE =====

    // Get the material for detail panel
    const detailMaterial = useMemo(() => {
        if (!detailMaterialId) return null;
        return materials.find(m => m.id === detailMaterialId) || null;
    }, [detailMaterialId, materials]);

    // ===== LOCAL HANDLERS =====

    // Wrap hook handlers to add local side effects
    const handleSort = useCallback((key: SortKey, e?: React.MouseEvent) => {
        handleSortFromHook(key, e);
        setActiveHeaderMenu(null);
    }, [handleSortFromHook]);

    const handlePageChange = useCallback((newPage: number) => {
        setPagination(prev => ({ ...prev, pageIndex: newPage - 1 }));
        listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, [setPagination]);

    const startEditing = useCallback((item: Material) => {
        startEditingFromHook(item);
        setActiveActionMenuId(null);
    }, [startEditingFromHook]);

    const handleTableKeyDown = useCallback((e: React.KeyboardEvent) => {
        // Skip if editing or if a menu is open
        if (editingId || activeActionMenuId || activeHeaderMenu) return;
        handleTableKeyDownFromHook(e);
    }, [editingId, activeActionMenuId, activeHeaderMenu, handleTableKeyDownFromHook]);

    // ===== LOCAL UTILITIES =====

    const highlightMatch = (text: string, ...terms: string[]) => {
        const activeTerms = terms.filter(t => t.trim());
        if (activeTerms.length === 0) return text;
        const escapedTerms = activeTerms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        const regex = new RegExp(`(${escapedTerms.join('|')})`, 'gi');
        const parts = text.split(regex);
        return parts.map((part, i) =>
            activeTerms.some(t => part.toLowerCase() === t.toLowerCase())
                ? <span key={i} className="text-brand-600 font-bold">{part}</span>
                : part
        );
    };

    const getSupplierName = (id?: string) => {
        if (!id) return null;
        return suppliers.find(s => s.id === id)?.name;
    };

    const toggleActionMenu = (e: React.MouseEvent, id: string) => {
        e.preventDefault();
        e.stopPropagation();
        if (activeActionMenuId === id) {
            setActiveActionMenuId(null);
        } else {
            const rect = e.currentTarget.getBoundingClientRect();
            const scrollY = window.scrollY || document.documentElement.scrollTop;
            setMenuPosition({
                top: rect.bottom + scrollY,
                right: document.documentElement.clientWidth - rect.right
            });
            setActiveActionMenuId(id);
        }
    };

    const handleAction = (type: TransactionType, material: Material) => {
        if (onQuickAction) {
            onQuickAction(type, [material]);
        }
        setActiveActionMenuId(null);
    };

    // ===== EFFECTS =====

    // Close menus when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (actionMenuRef.current && !actionMenuRef.current.contains(event.target as Node)) {
                setActiveActionMenuId(null);
            }
            if (headerMenuRef.current && !headerMenuRef.current.contains(event.target as Node)) {
                setActiveHeaderMenu(null);
            }
            if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
                setShowNameSuggestions(false);
                setShowSpecSuggestions(false);
            }
            if (settingsMenuRef.current && !settingsMenuRef.current.contains(event.target as Node)) {
                setIsSettingsOpen(false);
            }
            if (columnSettingsRef.current && !columnSettingsRef.current.contains(event.target as Node)) {
                setIsColumnSettingsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Close menu on scroll or resize to prevent misaligned portal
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

    // --- Delete Modal Handlers ---
    const handleBulkDelete = () => {
        if (selectedIds.size > 0 && onDeleteMaterials) {
            setDeleteModal({ isOpen: true, type: 'bulk' });
        }
    };

    const handleSingleDelete = (id: string) => {
        if (onDeleteMaterial) {
            setDeleteModal({ isOpen: true, type: 'single', id });
            setActiveActionMenuId(null);
        }
    };

    const performDelete = () => {
        if (deleteModal.type === 'bulk' && onDeleteMaterials) {
            onDeleteMaterials(Array.from(selectedIds));
            clearSelection();
        } else if (deleteModal.type === 'single' && deleteModal.id && onDeleteMaterial) {
            onDeleteMaterial(deleteModal.id);
        }
        setDeleteModal({ ...deleteModal, isOpen: false });
    };

    // --- Recalculate Logic ---
    const handleRecalculateClick = async () => {
        if (!onRecalculateStock) return;

        const confirmMsg = "모든 자재의 재고 수량을 '입출고 이력'을 기반으로 재계산하시겠습니까?\n\n이 작업은 되돌릴 수 없으며, 현재 수동으로 설정된 재고 수치가 이력 합산 값으로 덮어씌워집니다.";

        if (window.confirm(confirmMsg)) {
            setIsRecalculating(true);
            try {
                const count = await onRecalculateStock();
                alert(`총 ${count}개 자재의 재고가 재계산되었습니다.`);
            } catch (e: unknown) {
                console.error("Recalculation failed", e);
                alert("재계산 중 오류가 발생했습니다.");
            } finally {
                setIsRecalculating(false);
                setIsSettingsOpen(false);
            }
        }
    };

    // SmartStatusBar는 별도 파일(./SmartStatusBar.tsx)로 분리되어 React.memo로 최적화됨

    const activeItem = useMemo(() => materials.find(m => m.id === activeActionMenuId), [materials, activeActionMenuId]);

    return (
        <div className="p-4 md:p-6 flex flex-col space-y-3 md:space-y-4 relative pb-20 lg:pb-4 bg-slate-50 dark:bg-slate-900">

            {/* 1. Header Toolbar (Redesigned) */}
            <div className="relative z-40 px-2 md:px-0" ref={listTopRef}>
                <div className={`bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl ${CARD.section} ring-1 ring-black/5`}>

                    {/* Row 1: Search & Controls */}
                    <div className="p-3 md:p-4 border-b border-slate-200/60/50 dark:border-slate-700/50 flex flex-col md:flex-row gap-3 items-center justify-between">
                        {/* Search Inputs (name + spec 분리) */}
                        <div className="relative flex-1 w-full md:max-w-2xl flex items-center gap-2" ref={searchContainerRef}>
                            {/* 자재명 검색 */}
                            <div className="relative flex-[2] min-w-0">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                                <input
                                    type="text"
                                    placeholder="자재명 검색..."
                                    className="w-full pl-10 pr-4 py-3 rounded-2xl border-none bg-slate-100/70 dark:bg-slate-700/50 dark:text-slate-100 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-600 focus:ring-2 focus:ring-brand-500 outline-none transition-all shadow-inner hover:bg-slate-100 dark:hover:bg-slate-700"
                                    value={nameSearch}
                                    onChange={(e) => { setNameSearch(e.target.value); setShowNameSuggestions(true); setShowSpecSuggestions(false); }}
                                    onFocus={() => { setShowNameSuggestions(true); setShowSpecSuggestions(false); }}
                                />
                                {showNameSuggestions && nameSuggestions.length > 0 && (
                                    <div className="absolute top-full left-0 w-full bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl border border-slate-200/50 dark:border-slate-700 rounded-2xl shadow-float mt-2 z-50 overflow-hidden max-h-60 overflow-y-auto animate-scale-in ring-1 ring-black/5">
                                        {nameSuggestions.slice(0, DISPLAY_LIMIT).map((suggestion, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => {
                                                    setNameSearch(suggestion);
                                                    setShowNameSuggestions(false);
                                                }}
                                                className="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 border-b border-slate-200/60 dark:border-slate-700 last:border-0 text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-colors"
                                            >
                                                <Search size={14} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                                <span className="truncate">{highlightMatch(suggestion, nameSearch)}</span>
                                            </button>
                                        ))}
                                        {nameSuggestions.length > DISPLAY_LIMIT && (
                                            <div className="px-4 py-2 text-xs text-center text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-700/50 italic">
                                                ... 외 {nameSuggestions.length - DISPLAY_LIMIT}개 결과
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* 사이즈(규격) 검색 */}
                            <div className="relative flex-1 min-w-0">
                                <Ruler className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                                <input
                                    type="text"
                                    placeholder="사이즈..."
                                    className="w-full pl-10 pr-4 py-3 rounded-2xl border-none bg-slate-100/70 dark:bg-slate-700/50 dark:text-slate-100 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-600 focus:ring-2 focus:ring-brand-500 outline-none transition-all shadow-inner hover:bg-slate-100 dark:hover:bg-slate-700"
                                    value={specSearch}
                                    onChange={(e) => { setSpecSearch(e.target.value); setShowSpecSuggestions(true); setShowNameSuggestions(false); }}
                                    onFocus={() => { setShowSpecSuggestions(true); setShowNameSuggestions(false); }}
                                />
                                {showSpecSuggestions && specSuggestions.length > 0 && (
                                    <div className="absolute top-full left-0 w-full bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl border border-slate-200/50 dark:border-slate-700 rounded-2xl shadow-float mt-2 z-50 overflow-hidden max-h-60 overflow-y-auto animate-scale-in ring-1 ring-black/5">
                                        {specSuggestions.slice(0, DISPLAY_LIMIT).map((suggestion, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => {
                                                    setSpecSearch(suggestion);
                                                    setShowSpecSuggestions(false);
                                                }}
                                                className="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 border-b border-slate-200/60 dark:border-slate-700 last:border-0 text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-colors"
                                            >
                                                <Ruler size={14} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                                <span className="truncate">{highlightMatch(suggestion, specSearch)}</span>
                                            </button>
                                        ))}
                                        {specSuggestions.length > DISPLAY_LIMIT && (
                                            <div className="px-4 py-2 text-xs text-center text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-700/50 italic">
                                                ... 외 {specSuggestions.length - DISPLAY_LIMIT}개 결과
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Mobile Filter */}
                            <button
                                onClick={() => setIsMobileFilterOpen(true)}
                                className={`md:hidden p-3 rounded-2xl transition-all shadow-sm shrink-0 ${!categoryFilters.includes('ALL') || stockStatusFilter !== 'ALL' || supplierFilter !== 'ALL'
                                    ? 'bg-brand-50 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 ring-1 ring-brand-200 dark:ring-brand-700'
                                    : 'bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400 ring-1 ring-slate-200 dark:ring-slate-600'
                                    }`}
                            >
                                <Filter size={20} />
                            </button>
                        </div>

                        {/* View & Settings Buttons */}
                        <div className="flex items-center gap-2 justify-end w-full md:w-auto">
                            <div className="hidden md:flex items-center bg-slate-100 dark:bg-slate-700 rounded-lg p-1 border border-slate-200/60 dark:border-slate-600 shrink-0">
                                <button onClick={() => setViewMode('table')} className={`p-2 rounded-md transition-all ${viewMode === 'table' ? 'bg-white dark:bg-slate-600 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`} title="리스트 뷰"><LayoutList size={18} /></button>
                                <button onClick={() => setViewMode('grid')} className={`p-2 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white dark:bg-slate-600 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`} title="그리드 뷰"><LayoutGrid size={18} /></button>
                            </div>

                            {/* Split View Toggle (Desktop Only, Table Mode) */}
                            {viewMode === 'table' && (
                                <button
                                    onClick={() => {
                                        setIsSplitViewEnabled(!isSplitViewEnabled);
                                        if (!isSplitViewEnabled) setDetailMaterialId(null);
                                    }}
                                    className={`hidden xl:flex p-2.5 rounded-xl border transition-all items-center gap-1.5 ${isSplitViewEnabled
                                        ? 'bg-brand-600 dark:bg-brand-500 text-white border-brand-600 dark:border-brand-500'
                                        : 'bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600'
                                        }`}
                                    title={isSplitViewEnabled ? "Split View 끄기" : "Split View 켜기"}
                                >
                                    {isSplitViewEnabled ? <PanelRightClose size={18} /> : <PanelRightOpen size={18} />}
                                    <span className="text-xs font-medium hidden 2xl:inline">Split</span>
                                </button>
                            )}

                            {/* Column Settings Button (Desktop Only) */}
                            <div className="relative hidden lg:block" ref={columnSettingsRef}>
                                <button
                                    onClick={() => setIsColumnSettingsOpen(!isColumnSettingsOpen)}
                                    className={`p-2.5 rounded-xl border transition-all ${isColumnSettingsOpen
                                        ? 'bg-brand-600 dark:bg-brand-500 text-white border-brand-600 dark:border-brand-500'
                                        : COLUMNS.filter(c => !c.required && !isTableColumnVisible(c.id)).length > 0
                                            ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 border-brand-200 dark:border-brand-700'
                                            : 'bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600'
                                        }`}
                                    title="열 표시 설정"
                                >
                                    <Columns3 size={20} />
                                </button>

                                {isColumnSettingsOpen && (
                                    <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-float border border-slate-200/60 dark:border-slate-700 z-50 animate-scale-in overflow-hidden">
                                        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200/60 dark:border-slate-700 flex items-center gap-2">
                                            <Columns3 size={14} className="text-brand-500" />
                                            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">열 표시 설정</span>
                                        </div>
                                        <div className="p-2">
                                            {COLUMNS.map(col => {
                                                const isVisible = isTableColumnVisible(col.id);
                                                const isRequired = col.required;
                                                return (
                                                    <button
                                                        key={col.id}
                                                        onClick={() => !isRequired && toggleTableColumnVisibility(col.id)}
                                                        disabled={isRequired}
                                                        className={`w-full text-left px-3 py-2.5 text-xs font-medium rounded flex items-center justify-between gap-2 transition-colors ${isRequired
                                                            ? 'text-slate-400 dark:text-slate-500 cursor-not-allowed'
                                                            : isVisible
                                                                ? 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                                                                : 'text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700'
                                                            }`}
                                                    >
                                                        <span className="flex items-center gap-2">
                                                            {isRequired && <Lock size={10} className="text-slate-400" />}
                                                            {col.label}
                                                        </span>
                                                        {isRequired ? (
                                                            <span className="text-[10px] text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded">필수</span>
                                                        ) : isVisible ? (
                                                            <Eye size={14} className="text-brand-500" />
                                                        ) : (
                                                            <EyeOff size={14} className="text-slate-300 dark:text-slate-600" />
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        <div className="px-3 py-2 border-t border-slate-200/60 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50">
                                            <p className="text-[10px] text-slate-400 dark:text-slate-500 text-center">
                                                설정은 자동으로 저장됩니다
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="relative" ref={settingsMenuRef}>
                                <button
                                    onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                                    className={`p-2.5 rounded-xl border transition-all ${isSettingsOpen ? 'bg-slate-800 dark:bg-slate-600 text-white border-slate-800 dark:border-slate-600' : 'bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600'}`}
                                    title="관리 도구"
                                >
                                    {isRecalculating ? <Loader2 size={20} className="animate-spin" /> : <Settings size={20} />}
                                </button>

                                {isSettingsOpen && (
                                    <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-float border border-slate-200/60 dark:border-slate-700 z-50 animate-scale-in overflow-hidden p-1">
                                        <div className="px-3 py-2 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200/60 dark:border-slate-700 mb-1">
                                            고급 관리
                                        </div>
                                        {onRecalculateStock && (
                                            <button
                                                onClick={handleRecalculateClick}
                                                disabled={isRecalculating}
                                                className="w-full text-left px-3 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-700 dark:hover:text-blue-400 rounded flex items-center gap-2 transition-colors disabled:opacity-50"
                                            >
                                                {isRecalculating ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                                                재고 재계산 (이력 기반 복구)
                                            </button>
                                        )}
                                        {onOpenAddMaterial && (
                                            <button
                                                onClick={() => { setIsSettingsOpen(false); onOpenAddMaterial(); }}
                                                className="w-full text-left px-3 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 rounded flex items-center gap-2 transition-colors md:hidden"
                                            >
                                                <Plus size={14} />
                                                새 자재 등록
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Row 2: Status Bar & Legend */}
                    <div className="px-4 py-2 bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200/60 dark:border-slate-700 flex flex-col md:flex-row justify-between items-center gap-2 text-xs text-slate-500 dark:text-slate-400">

                        {/* Summary Stats */}
                        <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto no-scrollbar">
                            <div className="flex items-center gap-1.5">
                                <Calculator size={14} className="text-slate-400 dark:text-slate-500" />
                                <span>재고: <strong className="text-brand-600 dark:text-brand-400 text-sm">{totalFilteredQuantity.toLocaleString()}</strong></span>
                            </div>
                            <div className="w-px h-3 bg-slate-300 dark:bg-slate-600"></div>
                            <div className="flex items-center gap-1.5">
                                <Clock size={14} className="text-blue-400 dark:text-blue-500" />
                                <span>대기: <strong className="text-blue-600 dark:text-blue-400 text-sm">{totalPendingOrder.toLocaleString()}</strong></span>
                            </div>

                            {selectedIds.size > 0 && (
                                <>
                                    <div className="w-px h-3 bg-slate-300 dark:bg-slate-600"></div>
                                    <div className="flex items-center gap-1.5 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-full text-blue-600 dark:text-blue-300 animate-fade-in font-medium">
                                        <MousePointerClick size={12} />
                                        <span>선택 <strong className="text-sm">{selectedIds.size}</strong>건</span>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Color Legend */}
                        <div className="flex items-center gap-3 shrink-0">
                            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 hidden sm:inline">범례:</span>
                            <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 bg-orange-400 rounded-sm"></div>
                                <span className="text-[10px]">사용</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 bg-emerald-500 rounded-sm"></div>
                                <span className="text-[10px]">재고</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 bg-blue-500 rounded-sm"></div>
                                <span className="text-[10px]">대기</span>
                            </div>
                        </div>
                    </div>

                    {/* Row 3: Categories */}
                    <div className="hidden md:flex items-center gap-2 overflow-x-auto no-scrollbar px-4 py-2.5 bg-white/50 dark:bg-slate-800/50 rounded-b-[24px]">
                        <button
                            onClick={() => setCategoryFilters(['ALL'])}
                            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap shadow-sm border ${categoryFilters.includes('ALL') ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 border-transparent' : 'bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600'}`}
                        >
                            <Package size={14} /> 전체
                        </button>
                        <div className="w-px h-4 bg-slate-200 dark:bg-slate-600 mx-1 shrink-0"></div>
                        {Object.values(MaterialCategory).map(cat => {
                            const isSelected = categoryFilters.includes(cat);
                            return (
                                <button
                                    key={cat}
                                    onClick={() => toggleCategoryFilter(cat)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1 ${isSelected ? getCategoryStyle(cat) : 'bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-600 border border-slate-200/60 dark:border-slate-600 shadow-sm'}`}
                                >
                                    {cat}
                                    {isSelected && <CheckCircle size={10} className="fill-current opacity-50" />}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* 2. Floating Action Bar */}
            <div className={`fixed z-60 bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 w-[90%] md:w-auto md:min-w-[400px] bg-dark-surface/90 dark:bg-dark-elevated/90 text-white p-2 pl-5 pr-2 shadow-float backdrop-blur-2xl rounded-full flex items-center justify-between border border-white/10 transition-all duration-500 cubic-bezier(0.16, 1, 0.3, 1) ${isFloatingBarVisible ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-32 opacity-0 scale-95 pointer-events-none'}`}>
                <div className="flex items-center gap-3 mr-4">
                    <span className="bg-white text-slate-900 text-[10px] font-black px-2 py-0.5 rounded-full">{selectedIds.size}</span>
                    <span className="text-xs font-medium text-slate-300">선택됨</span>
                    <div className="h-4 w-px bg-white/20 mx-1"></div>
                    <button onClick={() => clearSelection()} className="text-xs text-white hover:text-brand-300 font-bold transition-colors">취소</button>
                </div>
                <div className="flex items-center gap-1">
                    {onBatchUpdateMaterials && <button onClick={() => setIsBulkEditModalOpen(true)} className="p-2.5 hover:bg-white/10 rounded-full text-slate-300 hover:text-white transition-colors" title="일괄 수정"><PenTool size={18} /></button>}
                    <button onClick={() => handleBatchAction(TransactionType.ORDER)} className="p-2.5 hover:bg-white/10 rounded-full text-brand-300 hover:text-brand-100 transition-colors" title="발주"><ShoppingCart size={18} /></button>
                    <button onClick={() => handleBatchAction(TransactionType.OUTBOUND)} className="p-2.5 hover:bg-white/10 rounded-full text-orange-300 hover:text-orange-100 transition-colors" title="출고"><LogOut size={18} /></button>
                    {onDeleteMaterials && <button onClick={handleBulkDelete} className="p-2.5 bg-red-600 hover:bg-red-500 rounded-full text-white transition-colors ml-1 shadow-md" title="삭제"><Trash2 size={18} /></button>}
                </div>
            </div>

            {/* 3. Main Content List with Split View Support */}
            <div className={`flex-1 min-h-[300px] flex gap-4 ${viewMode === 'table' ? '' : ''}`}>
                {/* Left: List Panel */}
                <div className={`${isSplitViewEnabled && detailMaterial && viewMode === 'table' ? 'flex-1 min-w-0' : 'w-full'} ${viewMode === 'table' ? 'bg-white dark:bg-slate-800 md:rounded-2xl md:shadow-card md:border md:border-slate-200/60 md:dark:border-slate-700/60 overflow-hidden' : ''} transition-all duration-300`}>

                    {/* Desktop Table View - 스크롤 성능 최적화, Sticky 헤더 지원, 키보드 탐색 */}
                    <div
                        ref={tableContainerRef}
                        tabIndex={0}
                        onKeyDown={handleTableKeyDown}
                        onFocus={() => setIsTableFocused(true)}
                        onBlur={() => setIsTableFocused(false)}
                        className={`overflow-auto custom-scrollbar scroll-container max-h-[calc(100vh-370px)] outline-none focus:ring-2 focus:ring-brand-500/50 focus:ring-inset rounded-2xl ${viewMode === 'table' ? 'hidden lg:block' : 'hidden'}`}
                    >
                        <table className={`${TABLE.base} flex-1 table-fixed`}>
                            <thead className={TABLE.thead}>
                                <tr>
                                    <th className={`p-4 w-12 text-center whitespace-nowrap ${TABLE.thBorder}`}>
                                        <button onClick={toggleSelectAll} className="text-slate-400 dark:text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                                            {selectedIds.size > 0 && selectedIds.size === filteredMaterials.length ? <CheckSquare size={18} className="text-brand-600 dark:text-brand-400" /> : <Square size={18} />}
                                        </button>
                                    </th>

                                    {/* Header: Item Name (Sortable, Resizable) */}
                                    <th className={`${TABLE.th} relative group ${TABLE.thBorder}`} style={{ width: columnSizing.item }}>
                                        <button onClick={(e) => handleSort('name', e)} className={`flex items-center gap-2 hover:text-brand-600 dark:hover:text-brand-400 ${getSortDirection('name') ? 'text-brand-600 dark:text-brand-400' : ''}`}>
                                            품목 정보 (비고)
                                            {getSortDirection('name') && (getSortDirection('name') === 'asc' ? <ArrowDownAZ size={14} /> : <ArrowUpAZ size={14} />)}
                                            {getSortIndex('name') && <span className="ml-1 text-[10px] bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 px-1 rounded">{getSortIndex('name')}</span>}
                                        </button>
                                        {/* Column Resizer */}
                                        <div
                                            className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-brand-500 group-hover:bg-slate-300 dark:group-hover:bg-slate-500 transition-colors"
                                            onMouseDown={(e) => handleResizeStart(e, 'item')}
                                        />
                                    </th>

                                    {/* Header: Category (Filterable Multi-Select & Sortable, Resizable) */}
                                    {isTableColumnVisible('category') && (
                                        <th className={`${TABLE.th} relative group ${TABLE.thBorder}`} style={{ width: columnSizing.category }}>
                                            <div className="flex items-center gap-2">
                                                <button onClick={(e) => handleSort('category', e)} className={`flex items-center gap-1 hover:text-brand-600 dark:hover:text-brand-400 ${getSortDirection('category') ? 'text-brand-600 dark:text-brand-400' : ''}`}>
                                                    카테고리
                                                    {getSortDirection('category') && (getSortDirection('category') === 'asc' ? <ArrowDownAZ size={14} /> : <ArrowUpAZ size={14} />)}
                                                    {getSortIndex('category') && <span className="ml-1 text-[10px] bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 px-1 rounded">{getSortIndex('category')}</span>}
                                                </button>
                                                <button onClick={() => setActiveHeaderMenu(prev => prev === 'category' ? null : 'category')} className={`hover:text-brand-600 dark:hover:text-brand-400 ${!categoryFilters.includes('ALL') ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400 dark:text-slate-500'}`}>
                                                    <Filter size={12} className={!categoryFilters.includes('ALL') ? 'fill-current' : ''} />
                                                </button>
                                            </div>
                                            {/* Column Resizer */}
                                            <div
                                                className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-brand-500 group-hover:bg-slate-300 dark:group-hover:bg-slate-500 transition-colors z-10"
                                                onMouseDown={(e) => handleResizeStart(e, 'category')}
                                            />
                                            {activeHeaderMenu === 'category' && (
                                                <div ref={headerMenuRef} className="absolute left-0 top-full mt-2 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-float border border-slate-200/60 dark:border-slate-700 z-50 animate-scale-in p-1">
                                                    <button onClick={() => { setCategoryFilters(['ALL']); }} className={`w-full text-left px-3 py-2 text-xs font-bold rounded hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 ${categoryFilters.includes('ALL') ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/30' : 'text-slate-600 dark:text-slate-300'}`}>
                                                        {categoryFilters.includes('ALL') ? <CheckSquare size={14} /> : <Square size={14} />}
                                                        전체
                                                    </button>
                                                    <div className="h-px bg-slate-100 dark:bg-slate-700 my-1"></div>
                                                    {Object.values(MaterialCategory).map(cat => {
                                                        const isChecked = categoryFilters.includes(cat);
                                                        return (
                                                            <button key={cat} onClick={() => toggleCategoryFilter(cat)} className={`w-full text-left px-3 py-2 text-xs font-medium rounded hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 ${isChecked ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/30' : 'text-slate-600 dark:text-slate-300'}`}>
                                                                {isChecked ? <CheckSquare size={14} /> : <Square size={14} />}
                                                                {cat}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </th>
                                    )}

                                    {/* Header: Stock Status (Filterable & Sortable, Resizable) */}
                                    <th className={`${TABLE.th} text-right pr-8 relative group ${TABLE.thBorder}`} style={{ width: columnSizing.stock }}>
                                        <div className="flex items-center justify-end gap-3">
                                            <button onClick={() => setActiveHeaderMenu(prev => prev === 'status' ? null : 'status')} className={`flex items-center gap-1 hover:text-brand-600 dark:hover:text-brand-400 ${stockStatusFilter !== 'ALL' ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400 dark:text-slate-500'}`}>
                                                <Filter size={12} className={stockStatusFilter !== 'ALL' ? 'fill-current' : ''} />
                                            </button>
                                            <button onClick={(e) => handleSort('stock', e)} className={`flex items-center gap-2 hover:text-brand-600 dark:hover:text-brand-400 ${getSortDirection('stock') ? 'text-brand-600 dark:text-brand-400' : ''}`}>
                                                진행 현황 (사용/재고/입고대기)
                                                {getSortDirection('stock') && (getSortDirection('stock') === 'asc' ? <ArrowUpNarrowWide size={14} /> : <ArrowDownWideNarrow size={14} />)}
                                                {getSortIndex('stock') && <span className="ml-1 text-[10px] bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 px-1 rounded">{getSortIndex('stock')}</span>}
                                            </button>
                                        </div>
                                        {activeHeaderMenu === 'status' && (
                                            <div ref={headerMenuRef} className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-float border border-slate-200/60 dark:border-slate-700 z-50 animate-scale-in overflow-hidden">
                                                <div className="px-4 py-2 bg-slate-50 dark:bg-slate-700/50 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-200/60 dark:border-slate-700">재고 상태 필터</div>
                                                <button onClick={() => { setStockStatusFilter('ALL'); setActiveHeaderMenu(null); }} className={`w-full text-left px-4 py-2.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 ${stockStatusFilter === 'ALL' ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/30' : 'text-slate-600 dark:text-slate-300'}`}>
                                                    전체 보기
                                                </button>
                                                <button onClick={() => { setStockStatusFilter('CRITICAL'); setActiveHeaderMenu(null); }} className={`w-full text-left px-4 py-2.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 ${stockStatusFilter === 'CRITICAL' ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/30' : 'text-slate-600 dark:text-slate-300'}`}>
                                                    <div className="w-2 h-2 rounded-full bg-rose-500"></div> 재고 부족 (위험)
                                                </button>
                                                <button onClick={() => { setStockStatusFilter('ORDER_NEEDED'); setActiveHeaderMenu(null); }} className={`w-full text-left px-4 py-2.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 ${stockStatusFilter === 'ORDER_NEEDED' ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30' : 'text-slate-600 dark:text-slate-300'}`}>
                                                    <div className="w-2 h-2 rounded-full bg-amber-500"></div> 발주 필요 (부족)
                                                </button>
                                                <button onClick={() => { setStockStatusFilter('WAITING'); setActiveHeaderMenu(null); }} className={`w-full text-left px-4 py-2.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 ${stockStatusFilter === 'WAITING' ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30' : 'text-slate-600 dark:text-slate-300'}`}>
                                                    <div className="w-2 h-2 rounded-full bg-blue-500"></div> 입고 대기 중
                                                </button>
                                            </div>
                                        )}
                                        {/* Column Resizer */}
                                        <div
                                            className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-brand-500 group-hover:bg-slate-300 dark:group-hover:bg-slate-500 transition-colors z-10"
                                            onMouseDown={(e) => handleResizeStart(e, 'stock')}
                                        />
                                    </th>

                                    {/* Header: Location (Resizable) */}
                                    {isTableColumnVisible('location') && (
                                        <th className={`${TABLE.th} relative group ${TABLE.thBorder}`} style={{ width: columnSizing.location }}>
                                            보관 위치
                                            {/* Column Resizer */}
                                            <div
                                                className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-brand-500 group-hover:bg-slate-300 dark:group-hover:bg-slate-500 transition-colors"
                                                onMouseDown={(e) => handleResizeStart(e, 'location')}
                                            />
                                        </th>
                                    )}

                                    {/* Header: Supplier (Filterable, Resizable) */}
                                    {isTableColumnVisible('supplier') && (
                                        <th className={`${TABLE.th} relative group ${TABLE.thBorder}`} style={{ width: columnSizing.supplier }}>
                                            <button onClick={() => setActiveHeaderMenu(prev => prev === 'supplier' ? null : 'supplier')} className={`flex items-center gap-2 hover:text-brand-600 dark:hover:text-brand-400 ${supplierFilter !== 'ALL' ? 'text-brand-600 dark:text-brand-400' : ''}`}>
                                                거래처
                                                <Filter size={12} className={supplierFilter !== 'ALL' ? 'fill-current' : ''} />
                                            </button>
                                            {activeHeaderMenu === 'supplier' && (
                                                <div ref={headerMenuRef} className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-float border border-slate-200/60 dark:border-slate-700 z-50 animate-scale-in p-2">
                                                    <div className="max-h-48 overflow-y-auto custom-scrollbar">
                                                        <button onClick={() => { setSupplierFilter('ALL'); setActiveHeaderMenu(null); }} className="w-full text-left px-3 py-2 text-xs font-bold rounded hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300">전체 보기</button>
                                                        {suppliers.map(s => (
                                                            <button key={s.id} onClick={() => { setSupplierFilter(s.id); setActiveHeaderMenu(null); }} className={`w-full text-left px-3 py-2 text-xs font-medium rounded hover:bg-slate-50 dark:hover:bg-slate-700 truncate ${supplierFilter === s.id ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/30' : 'text-slate-600 dark:text-slate-300'}`}>
                                                                {s.name}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            {/* Column Resizer */}
                                            <div
                                                className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-brand-500 group-hover:bg-slate-300 dark:group-hover:bg-slate-500 transition-colors z-10"
                                                onMouseDown={(e) => handleResizeStart(e, 'supplier')}
                                            />
                                        </th>
                                    )}

                                    <th className={`${TABLE.th} w-24 text-center`}>관리</th>
                                </tr>
                            </thead>
                            <tbody className={TABLE.tbodyDivider}>
                                {currentPageData.length === 0 ? (
                                    <tr><td colSpan={4 + (isTableColumnVisible('category') ? 1 : 0) + (isTableColumnVisible('location') ? 1 : 0) + (isTableColumnVisible('supplier') ? 1 : 0)} className="p-24 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="bg-slate-50 dark:bg-slate-700/50 p-6 rounded-full mb-4">
                                                <Package size={40} className="text-slate-300 dark:text-slate-500" strokeWidth={1.5} />
                                            </div>
                                            <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-2">데이터가 없습니다</h3>
                                            <p className="text-slate-500 dark:text-slate-400 text-sm">검색 조건에 맞는 자재를 찾을 수 없습니다.</p>
                                        </div>
                                    </td></tr>
                                ) : (
                                    currentPageData.map((item, index) => {
                                        const isEditing = editingId === item.id;
                                        const isSelected = selectedIds.has(item.id);
                                        const maxStock = item.maxStockLevel || 0;
                                        const minStock = item.minStockLevel || 0;
                                        const stats = materialStats[item.id] || { totalOrdered: 0, totalIn: 0, totalOut: 0, totalReturn: 0, pendingOrder: 0 };

                                        const isCritical = item.quantity > 0 && item.quantity <= minStock;
                                        const isFocused = isTableFocused && focusedIndex === index;

                                        const isDetailSelected = detailMaterialId === item.id;

                                        return (
                                            <tr
                                                key={item.id}
                                                ref={(el) => {
                                                    if (el) rowRefs.current.set(index, el);
                                                    else rowRefs.current.delete(index);
                                                }}
                                                className={`transition-colors duration-150 group hover:bg-brand-50/50 dark:hover:bg-brand-500/10 cursor-pointer ${isSelected ? 'bg-brand-50/50 dark:bg-brand-500/25' : ''} ${isCritical ? 'bg-red-50/30 dark:bg-red-900/20' : ''} ${isFocused ? 'ring-2 ring-inset ring-brand-500 bg-brand-50 dark:bg-brand-500/30' : ''} ${isDetailSelected && isSplitViewEnabled ? 'bg-brand-100 dark:bg-brand-500/35 ring-2 ring-brand-400' : ''}`}
                                                onClick={() => {
                                                    if (isEditing) return;
                                                    if (isSplitViewEnabled) {
                                                        setDetailMaterialId(item.id);
                                                    } else {
                                                        onViewHistory && onViewHistory(item);
                                                    }
                                                }}
                                                onDoubleClick={() => onViewHistory && onViewHistory(item)}
                                                onContextMenu={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    const scrollY = window.scrollY || document.documentElement.scrollTop;
                                                    setMenuPosition({
                                                        top: e.clientY + scrollY,
                                                        right: document.documentElement.clientWidth - e.clientX
                                                    });
                                                    setActiveActionMenuId(item.id);
                                                }}
                                            >
                                                <td className={`p-4 text-center whitespace-nowrap ${TABLE.tdBorder}`} onClick={(e) => e.stopPropagation()}>
                                                    <button onClick={() => toggleSelection(item.id)} className="text-slate-400 dark:text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                                                        {isSelected ? <CheckSquare size={18} className="text-brand-600 dark:text-brand-400" /> : <Square size={18} />}
                                                    </button>
                                                </td>
                                                <td className={`p-4 ${TABLE.tdBorder}`}>
                                                    {isEditing ? (
                                                        <div className="flex flex-col gap-2">
                                                            <div className="opacity-50">
                                                                <div className="font-bold text-sm dark:text-slate-200">{item.name}</div>
                                                                <div className="text-xs font-mono dark:text-slate-400">{item.spec}</div>
                                                            </div>
                                                            <input
                                                                type="text"
                                                                value={editForm.note || ''}
                                                                onChange={(e) => handleEditChange('note', e.target.value)}
                                                                className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-xs focus:ring-2 focus:ring-brand-500 outline-none bg-white dark:bg-slate-700 dark:text-slate-100"
                                                                placeholder="비고 입력 (특이사항)"
                                                                autoFocus
                                                            />
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-col gap-1">
                                                            <div className="flex items-center gap-2">
                                                                <div>
                                                                    <div className={`font-bold text-sm ${isCritical ? 'text-red-700 dark:text-red-400' : 'text-slate-800 dark:text-slate-100'}`}>
                                                                        {highlightMatch(item.name, nameSearch)}
                                                                    </div>
                                                                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                                                                        {highlightMatch(item.spec, specSearch)}
                                                                    </div>
                                                                </div>
                                                                {isCritical && <AlertCircle size={14} className="text-red-500 dark:text-red-400 shrink-0" />}
                                                            </div>
                                                            {item.note && (
                                                                <div className="text-[10px] text-slate-400 dark:text-slate-500 italic bg-slate-50 dark:bg-slate-700/50 px-1.5 py-0.5 rounded border border-slate-200/60 dark:border-slate-600 w-fit max-w-[200px] truncate flex items-center gap-1">
                                                                    <StickyNote size={8} /> {highlightMatch(item.note, nameSearch, specSearch)}
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </td>
                                                {isTableColumnVisible('category') && (
                                                    <td className={`p-4 ${TABLE.tdBorder}`}>
                                                        {isEditing ? (
                                                            <select
                                                                value={editForm.category}
                                                                onChange={(e) => handleEditChange('category', e.target.value)}
                                                                className={`w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-brand-500 ${SELECT.base}`}
                                                            >
                                                                {Object.values(MaterialCategory).map(cat => (
                                                                    <option key={cat} value={cat} className={SELECT.option}>{cat}</option>
                                                                ))}
                                                            </select>
                                                        ) : (
                                                            <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold ${getCategoryStyle(item.category)}`}>
                                                                {item.category}
                                                            </span>
                                                        )}
                                                    </td>
                                                )}

                                                <td className={`p-4 pr-8 text-right align-top ${TABLE.tdBorder}`} onClick={(e) => isEditing && e.stopPropagation()}>
                                                    {isEditing ? (
                                                        <div className="flex gap-2 justify-end">
                                                            <input type="number" value={editForm.quantity} onChange={(e) => handleEditChange('quantity', parseInt(e.target.value) || 0)} onWheel={(e) => e.currentTarget.blur()} className="w-16 border border-slate-300 dark:border-slate-600 rounded px-1 py-1 text-right text-sm font-bold bg-white dark:bg-slate-700 dark:text-slate-100" />
                                                        </div>
                                                    ) : (
                                                        <SmartStatusBar current={item.quantity} max={maxStock} min={minStock} stats={stats} unit={item.unit} />
                                                    )}
                                                </td>

                                                {isTableColumnVisible('location') && (
                                                    <td className={`p-4 text-sm text-slate-600 dark:text-slate-300 ${TABLE.tdBorder}`}>
                                                        {isEditing ? (
                                                            <input type="text" value={editForm.location || ''} onChange={(e) => handleEditChange('location', e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-xs bg-white dark:bg-slate-700 dark:text-slate-100" />
                                                        ) : (
                                                            item.location ? <span className="flex items-center gap-1"><MapPin size={12} className="text-slate-400 dark:text-slate-500" /> {item.location}</span> : <span className="text-slate-300 dark:text-slate-600">-</span>
                                                        )}
                                                    </td>
                                                )}

                                                {isTableColumnVisible('supplier') && (
                                                    <td className={`p-4 text-sm text-slate-600 dark:text-slate-300 ${TABLE.tdBorder}`}>
                                                        {isEditing ? (
                                                            <select value={editForm.defaultSupplierId || ''} onChange={(e) => handleEditChange('defaultSupplierId', e.target.value)} className={`w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-xs ${SELECT.base}`}>
                                                                <option value="" className={SELECT.option}>미지정</option>
                                                                {suppliers.map(s => <option key={s.id} value={s.id} className={SELECT.option}>{s.name}</option>)}
                                                            </select>
                                                        ) : (
                                                            getSupplierName(item.defaultSupplierId) || <span className="text-slate-300 dark:text-slate-600">-</span>
                                                        )}
                                                    </td>
                                                )}

                                                <td className="p-4 text-center overflow-visible whitespace-nowrap relative" onClick={(e) => e.stopPropagation()}>
                                                    {isEditing ? (
                                                        <div className="flex justify-center gap-1">
                                                            <button onClick={() => saveEditing(item.id)} className="p-1.5 bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 rounded hover:bg-brand-100 dark:hover:bg-brand-900/50 border border-brand-200 dark:border-brand-700"><Save size={14} /></button>
                                                            <button onClick={cancelEditing} className="p-1.5 bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded hover:bg-slate-100 dark:hover:bg-slate-600 border border-slate-200/60 dark:border-slate-600"><X size={14} /></button>
                                                        </div>
                                                    ) : (
                                                        <div className="relative inline-block">
                                                            <button onClick={(e) => toggleActionMenu(e, item.id)} className={`p-1.5 rounded-lg transition-colors ${activeActionMenuId === item.id ? 'bg-slate-100 dark:bg-slate-600 text-slate-900 dark:text-slate-100' : 'text-slate-400 dark:text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700'}`}>
                                                                <MoreHorizontal size={18} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile List View (Optimized Card Style) - 렌더링 최적화 */}
                    <div className={`lg:hidden flex-col optimized-list scroll-container ${viewMode === 'table' ? 'flex' : 'hidden'} space-y-4`}>
                        {currentPageData.map(item => {
                            const minStock = item.minStockLevel || 0;
                            const maxStock = item.maxStockLevel || 0;
                            const isCritical = item.quantity > 0 && item.quantity <= minStock;
                            const isSelected = selectedIds.has(item.id);
                            const stats = materialStats[item.id] || { totalOrdered: 0, totalIn: 0, totalOut: 0, totalReturn: 0, pendingOrder: 0 };

                            return (
                                <div
                                    key={item.id}
                                    className={`bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-card border relative overflow-hidden transition-all duration-300 active:scale-[0.98] ${isCritical ? 'border-red-200 dark:border-red-900/50 bg-red-50/10' : 'border-slate-200/60 dark:border-slate-700'} ${isSelected ? 'ring-2 ring-brand-500 ring-offset-2 dark:ring-offset-slate-900' : ''}`}
                                    onClick={() => toggleSelection(item.id)}
                                >
                                    {/* Critical Indicator Strip */}
                                    {isCritical && <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-red-500"></div>}

                                    {/* Selection Overlay */}
                                    {isSelected && <div className="absolute inset-0 bg-brand-500/5 dark:bg-brand-500/25 z-0 pointer-events-none"></div>}

                                    <div className="relative z-10 pl-2">
                                        {/* Header */}
                                        <div className="flex justify-between items-start mb-3">
                                            <div className="flex flex-col gap-1.5 pr-8">
                                                <div className="flex items-center gap-2">
                                                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${getCategoryStyle(item.category)}`}>
                                                        {item.category}
                                                    </span>
                                                    {isCritical && (
                                                        <span className="flex items-center gap-1 text-[10px] font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 px-2 py-0.5 rounded-full ring-1 ring-red-100 dark:ring-red-900/50">
                                                            <AlertCircle size={10} /> 부족
                                                        </span>
                                                    )}
                                                </div>
                                                <h3 className="text-[17px] font-bold text-slate-900 dark:text-slate-100 leading-tight">
                                                    {highlightMatch(item.name, nameSearch)}
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tracking-tight">
                                                    {highlightMatch(item.spec, specSearch)}
                                                </p>
                                            </div>

                                            <button
                                                onClick={(e) => toggleActionMenu(e, item.id)}
                                                className="p-2 -mr-2 -mt-2 text-slate-300 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-300 transition-colors rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 active:bg-slate-200 dark:active:bg-slate-600"
                                            >
                                                <MoreVertical size={20} />
                                            </button>
                                        </div>

                                        {/* Info Grid */}
                                        <div className="flex flex-wrap gap-x-4 gap-y-2 mb-4">
                                            {item.location && (
                                                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50 px-2 py-1 rounded-md">
                                                    <MapPin size={12} className="shrink-0 text-slate-400" />
                                                    <span className="truncate max-w-[120px]">{item.location}</span>
                                                </div>
                                            )}
                                            {getSupplierName(item.defaultSupplierId) && (
                                                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50 px-2 py-1 rounded-md">
                                                    <Truck size={12} className="shrink-0 text-slate-400" />
                                                    <span className="truncate max-w-[120px]">{getSupplierName(item.defaultSupplierId)}</span>
                                                </div>
                                            )}
                                            {item.note && (
                                                <div className="w-full flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 italic mt-1 pl-1 border-l-2 border-slate-200/60 dark:border-slate-700">
                                                    <StickyNote size={12} className="shrink-0" />
                                                    <span className="truncate">{highlightMatch(item.note, nameSearch, specSearch)}</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Bottom Row: Smart Bar & Big Quantity */}
                                        <div className="flex items-end justify-between gap-4 pt-3 border-t border-slate-200/60 dark:border-slate-700/50">
                                            <div className="flex-1 pb-1">
                                                <SmartStatusBar current={item.quantity} max={maxStock} min={minStock} stats={stats} unit={item.unit} />
                                            </div>
                                            <div className="text-right shrink-0">
                                                <div className={`text-xl font-black leading-none tracking-tight ${isCritical ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-100'}`}>
                                                    {item.quantity.toLocaleString()}
                                                    <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 ml-1">{item.unit}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}

                        {currentPageData.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                                <div className="bg-white dark:bg-slate-800 p-6 rounded-full mb-4 shadow-soft animate-bounce-soft">
                                    <Package size={48} className="text-slate-300 dark:text-slate-600" strokeWidth={1} />
                                </div>
                                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-2">데이터가 없습니다</h3>
                                <p className="text-sm text-slate-400 dark:text-slate-500 max-w-[240px] mx-auto leading-relaxed">
                                    검색 조건에 맞는 자재가 없습니다.<br />
                                    필터를 초기화하거나 검색어를 변경해보세요.
                                </p>
                                <button
                                    onClick={() => { setNameSearch(''); setSpecSearch(''); setCategoryFilters(['ALL']); setStockStatusFilter('ALL'); setSupplierFilter('ALL'); }}
                                    className="mt-6 px-6 py-3 bg-brand-500 hover:bg-brand-600 active:bg-brand-700 text-white rounded-full text-sm font-bold transition-all shadow-lg shadow-brand-500/30 flex items-center gap-2"
                                >
                                    <RotateCcw size={16} />초기화
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Universal Grid View (Desktop & Mobile) */}
                    <div className={`${viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4' : 'hidden'}`}>
                        {currentPageData.map(item => {
                            const maxStock = item.maxStockLevel || 0;
                            const minStock = item.minStockLevel || 0;
                            const stats = materialStats[item.id] || { totalOrdered: 0, totalIn: 0, totalOut: 0, totalReturn: 0, pendingOrder: 0 };
                            const isCritical = item.quantity > 0 && item.quantity <= minStock;
                            const isSelected = selectedIds.has(item.id);

                            return (
                                <div
                                    key={item.id}
                                    className={`bg-white dark:bg-slate-800 rounded-xl shadow-sm border overflow-hidden flex flex-col transition-all hover:shadow-lg hover:-translate-y-1 ${isCritical ? 'border-rose-200 dark:border-rose-700' : 'border-slate-200/60 dark:border-slate-700'} ${isSelected ? 'ring-2 ring-brand-500' : ''}`}
                                    onClick={() => toggleSelection(item.id)}
                                    onContextMenu={(e) => {
                                        e.preventDefault();
                                        const scrollY = window.scrollY || document.documentElement.scrollTop;
                                        setMenuPosition({
                                            top: e.clientY + scrollY,
                                            right: document.documentElement.clientWidth - e.clientX
                                        });
                                        setActiveActionMenuId(item.id);
                                    }}
                                >
                                    <div className={`p-4 border-b flex justify-between items-start ${isCritical ? 'bg-rose-50/30 dark:bg-rose-900/20 border-rose-200 dark:border-rose-700' : 'bg-slate-50/50 dark:bg-slate-700/50 border-slate-200 dark:border-slate-700'}`}>
                                        <div className="flex-1 min-w-0 pr-2">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getCategoryStyle(item.category)}`}>{item.category}</span>
                                                {item.location && <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-0.5"><MapPin size={10} /> {item.location}</span>}
                                            </div>
                                            <h3 className={`font-bold leading-tight ${isCritical ? 'text-rose-700 dark:text-rose-400' : 'text-slate-800 dark:text-slate-100'}`}>
                                                {highlightMatch(item.name, nameSearch)}
                                            </h3>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                                                {highlightMatch(item.spec, specSearch)}
                                            </p>
                                            {item.note && (
                                                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 italic flex items-center gap-1 truncate">
                                                    <StickyNote size={10} /> {highlightMatch(item.note, nameSearch, specSearch)}
                                                </p>
                                            )}
                                        </div>
                                        <div className="relative flex gap-1">
                                            <button onClick={(e) => { e.stopPropagation(); toggleSelection(item.id); }} className={`p-1.5 rounded-lg ${isSelected ? 'text-brand-600 dark:text-brand-400' : 'text-slate-300 dark:text-slate-500 hover:text-slate-500 dark:hover:text-slate-300'}`}>
                                                {isSelected ? <CheckSquare size={18} /> : <Square size={18} />}
                                            </button>
                                            <button onClick={(e) => toggleActionMenu(e, item.id)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-400 dark:text-slate-500"><MoreVertical size={18} /></button>
                                        </div>
                                    </div>
                                    <div className="p-4">
                                        <SmartStatusBar current={item.quantity} max={maxStock} min={minStock} stats={stats} unit={item.unit} />
                                        <div className="flex justify-between mt-2 text-xs items-center pt-2 border-t border-slate-200/60 dark:border-slate-700">
                                            <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1"><Truck size={12} /> {getSupplierName(item.defaultSupplierId) || '거래처 미지정'}</span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        {currentPageData.length === 0 && (
                            <div className="col-span-full flex flex-col items-center justify-center py-20 text-center">
                                <div className="bg-slate-50 dark:bg-slate-700/50 p-6 rounded-full mb-4 shadow-sm">
                                    <Package size={48} className="text-slate-300 dark:text-slate-500" strokeWidth={1} />
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">데이터가 없습니다</h3>
                                <p className="text-slate-500 dark:text-slate-400 font-medium">검색 조건에 맞는 자재를 찾을 수 없습니다.</p>
                            </div>
                        )}
                    </div>

                    {/* Pagination Footer */}
                    {filteredMaterials.length > 0 && (
                        <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between bg-white dark:bg-slate-800 lg:bg-slate-50/50 lg:dark:bg-slate-800/50 rounded-b-xl shrink-0 sticky bottom-0 lg:static z-10 shadow-t-sm lg:shadow-none">
                            <div className="text-xs text-slate-500 dark:text-slate-400 hidden lg:flex items-center gap-4">
                                <span>총 <span className="font-bold text-slate-700 dark:text-slate-200">{filteredMaterials.length}</span>개 중 <span className="font-bold text-slate-700 dark:text-slate-200">{pagination.pageIndex * pagination.pageSize + 1} - {Math.min((pagination.pageIndex + 1) * pagination.pageSize, filteredMaterials.length)}</span> 표시</span>
                                <select value={pagination.pageSize} onChange={(e) => { setPagination(prev => ({ ...prev, pageSize: Number(e.target.value), pageIndex: 0 })); }} className={`ml-2 ${SELECT.base} border border-slate-300 dark:border-slate-600 text-slate-700 text-xs rounded px-2 py-1 outline-none`}>
                                    <option value={10} className={SELECT.option}>10개씩</option>
                                    <option value={20} className={SELECT.option}>20개씩</option>
                                    <option value={50} className={SELECT.option}>50개씩</option>
                                    <option value={100} className={SELECT.option}>100개씩</option>
                                </select>
                            </div>

                            <div className="flex items-center justify-center gap-2 w-full lg:w-auto">
                                <button onClick={() => handlePageChange(pagination.pageIndex)} disabled={pagination.pageIndex === 0} className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50"><ChevronLeft size={16} /></button>
                                <span className="text-sm font-bold text-slate-800 dark:text-slate-100 px-3">{pagination.pageIndex + 1} / {tablePageCount}</span>
                                <button onClick={() => handlePageChange(pagination.pageIndex + 2)} disabled={pagination.pageIndex + 1 >= tablePageCount} className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50"><ChevronRight size={16} /></button>
                            </div>
                        </div>
                    )}
                </div>
                {/* End Left: List Panel */}

                {/* Right: Detail Panel (Split View) */}
                {isSplitViewEnabled && detailMaterial && viewMode === 'table' && (
                    <div className={`hidden xl:block w-[400px] shrink-0 h-[calc(100vh-280px)] bg-white dark:bg-slate-800 ${CARD.section} overflow-hidden animate-slide-left`}>
                        <MaterialDetailPanel
                            material={detailMaterial}
                            supplier={suppliers.find(s => s.id === detailMaterial.defaultSupplierId)}
                            transactions={transactions}
                            stats={materialStats[detailMaterial.id] || { totalOrdered: 0, totalIn: 0, totalOut: 0, totalReturn: 0, pendingOrder: 0 }}
                            onClose={() => setDetailMaterialId(null)}
                            onViewHistory={() => {
                                if (onViewHistory) onViewHistory(detailMaterial);
                            }}
                            onQuickAction={(type) => {
                                if (onQuickAction) {
                                    onQuickAction(type, [detailMaterial]);
                                }
                            }}
                        />
                    </div>
                )}
            </div>
            {/* End Main Content with Split View */}

            {/* ... (Menu Portals remain the same) ... */}
            {activeActionMenuId && activeItem && menuPosition && createPortal(
                <>
                    <div className="fixed inset-0 z-50" onClick={() => setActiveActionMenuId(null)}></div>
                    <div
                        ref={actionMenuRef}
                        className="fixed bg-white dark:bg-slate-800 rounded-xl shadow-float border border-slate-200/60 dark:border-slate-700 z-50 w-48 animate-scale-in overflow-hidden text-left ring-1 ring-black/5 dark:ring-slate-700"
                        style={{ top: menuPosition.top + 8, right: menuPosition.right }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="bg-slate-50/50 dark:bg-slate-700/50 px-4 py-2 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">재고 작업</div>
                        <button onClick={() => handleAction(TransactionType.OUTBOUND, activeItem)} className="w-full text-left px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-orange-50 dark:hover:bg-orange-900/30 hover:text-orange-700 dark:hover:text-orange-400 flex items-center gap-3 transition-colors">
                            <LogOut size={14} className="text-orange-500" /> 출고/사용 등록
                        </button>
                        <button onClick={() => handleAction(TransactionType.ORDER, activeItem)} className="w-full text-left px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-brand-50 dark:hover:bg-brand-900/30 hover:text-brand-700 dark:hover:text-brand-400 flex items-center gap-3 transition-colors">
                            <ShoppingCart size={14} className="text-brand-500" /> 추가 발주
                        </button>
                        <div className="bg-slate-50/50 dark:bg-slate-700/50 px-4 py-2 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-t border-slate-200/60 dark:border-slate-700 mt-1">관리</div>
                        <button onClick={() => { setQrMaterial(activeItem); setActiveActionMenuId(null); }} className="w-full text-left px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-3 transition-colors">
                            <QrCode size={14} className="text-slate-500 dark:text-slate-400" /> QR 코드
                        </button>
                        <button onClick={() => { if (onViewHistory && activeItem) onViewHistory(activeItem); setActiveActionMenuId(null); }} className="w-full text-left px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-3 transition-colors">
                            <History size={14} className="text-slate-500 dark:text-slate-400" /> 이력 보기
                        </button>
                        {onUpdateMaterial && (
                            <button onClick={() => startEditing(activeItem)} className="w-full text-left px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-3 transition-colors">
                                <Edit2 size={14} className="text-slate-500 dark:text-slate-400" /> 수정
                            </button>
                        )}
                        {onDeleteMaterial && (
                            <div className="border-t border-slate-200/60 dark:border-slate-700 mt-1">
                                <button onClick={() => handleSingleDelete(activeItem.id)} className="w-full text-left px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 flex items-center gap-3 transition-colors">
                                    <Trash2 size={14} className="text-red-500 dark:text-red-400" /> 삭제
                                </button>
                            </div>
                        )}
                    </div>
                </>,
                document.body
            )}

            {/* Mobile Filter Drawer */}
            {isMobileFilterOpen && createPortal(
                <div className="fixed inset-0 z-70 flex justify-end">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsMobileFilterOpen(false)}></div>
                    <div className="bg-white dark:bg-slate-800 w-3/4 max-w-sm h-full shadow-2xl relative z-10 flex flex-col animate-slide-left">
                        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-700">
                            <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">필터 설정</h3>
                            <button onClick={() => setIsMobileFilterOpen(false)}><X size={20} className="text-slate-500 dark:text-slate-400" /></button>
                        </div>
                        <div className="p-4 space-y-6 overflow-y-auto flex-1">
                            {/* Category Filter - Multi Select */}
                            <div>
                                <label className="block text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">카테고리</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button onClick={() => setCategoryFilters(['ALL'])} className={`py-2 text-xs rounded border ${categoryFilters.includes('ALL') ? 'bg-slate-800 dark:bg-slate-600 text-white border-slate-800 dark:border-slate-600' : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600'}`}>전체</button>
                                    {Object.values(MaterialCategory).map(cat => {
                                        const isChecked = categoryFilters.includes(cat);
                                        return (
                                            <button key={cat} onClick={() => toggleCategoryFilter(cat)} className={`py-2 text-xs rounded border flex items-center justify-center gap-1 ${isChecked ? 'bg-brand-500 text-white border-brand-500' : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600'}`}>
                                                {isChecked && <CheckCircle size={10} fill="currentColor" />}
                                                {cat}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Stock Status Filter */}
                            <div>
                                <label className="block text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">재고 상태</label>
                                <div className="space-y-2">
                                    <button onClick={() => setStockStatusFilter('ALL')} className={`w-full py-2 text-xs rounded border text-left px-3 ${stockStatusFilter === 'ALL' ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400 border-brand-200 dark:border-brand-700' : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600'}`}>전체 보기</button>
                                    <button onClick={() => setStockStatusFilter('CRITICAL')} className={`w-full py-2 text-xs rounded border text-left px-3 flex items-center gap-2 ${stockStatusFilter === 'CRITICAL' ? 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-700' : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600'}`}><div className="w-2 h-2 rounded-full bg-rose-500"></div> 재고 부족 (위험)</button>
                                    <button onClick={() => setStockStatusFilter('ORDER_NEEDED')} className={`w-full py-2 text-xs rounded border text-left px-3 flex items-center gap-2 ${stockStatusFilter === 'ORDER_NEEDED' ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-700' : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600'}`}><div className="w-2 h-2 rounded-full bg-amber-500"></div> 발주 필요</button>
                                    <button onClick={() => setStockStatusFilter('WAITING')} className={`w-full py-2 text-xs rounded border text-left px-3 flex items-center gap-2 ${stockStatusFilter === 'WAITING' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-700' : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600'}`}><div className="w-2 h-2 rounded-full bg-blue-500"></div> 입고 대기 중</button>
                                </div>
                            </div>

                            {/* Supplier Filter */}
                            <div>
                                <label className="block text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">거래처</label>
                                <select value={supplierFilter} onChange={(e) => setSupplierFilter(e.target.value)} className={`w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-700 ${SELECT.base}`}>
                                    <option value="ALL" className={SELECT.option}>전체 보기</option>
                                    {suppliers.map(s => <option key={s.id} value={s.id} className={SELECT.option}>{s.name}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700">
                            <button onClick={() => setIsMobileFilterOpen(false)} className="w-full bg-brand-600 hover:bg-brand-700 text-white py-3 rounded-xl font-bold shadow-md">필터 적용</button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            <QRCodeModal isOpen={!!qrMaterial} onClose={() => setQrMaterial(null)} material={qrMaterial} />
            <BulkEditModal isOpen={isBulkEditModalOpen} onClose={() => setIsBulkEditModalOpen(false)} selectedCount={selectedIds.size} suppliers={suppliers} onConfirm={confirmBulkEdit} />

            {/* Delete Confirmation Modal */}
            <ConfirmationModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ ...deleteModal, isOpen: false })}
                onConfirm={performDelete}
                title="자재 삭제"
                message={deleteModal.type === 'bulk'
                    ? `선택된 ${selectedIds.size}개의 자재를 삭제하시겠습니까?`
                    : '정말 이 자재를 삭제하시겠습니까?'}
                confirmText="삭제하기"
                cancelText="취소"
            />
        </div>
    );
};

export default InventoryList;
