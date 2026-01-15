
import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Material, MaterialCategory, Supplier, TransactionType, Transaction } from '../types';
import { Search, MapPin, Edit2, Save, X, QrCode, Truck, Plus, MoreVertical, ShoppingCart, LogOut, ArrowRightLeft, History, CheckSquare, Square, Trash2, ChevronDown, LayoutList, LayoutGrid, MoreHorizontal, PenTool, ChevronLeft, ChevronRight, Package, Filter, CheckCircle, ArrowDownAZ, ArrowUpAZ, ArrowDownWideNarrow, ArrowUpNarrowWide, RotateCcw, AlertCircle, Loader2, Activity, ArrowDownLeft, StickyNote, Calculator, Clock, MousePointerClick, Settings, RefreshCw, Columns3, Eye, EyeOff, Lock, PanelRightOpen, PanelRightClose, Building2, Tag, Warehouse, FileText, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, BarChart3, GripVertical } from 'lucide-react';
import QRCodeModal from './QRCodeModal';
import BulkEditModal from './BulkEditModal';
import ConfirmationModal from './ConfirmationModal';
import SmartStatusBar from './SmartStatusBar';
import MaterialDetailPanel from './MaterialDetailPanel';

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
    onRecalculateStock?: () => Promise<number>; // Added for stock recalculation
}

type SortKey = 'name' | 'category' | 'stock' | 'supplier' | 'location';
type SortDirection = 'asc' | 'desc';
type SortConfigItem = { key: SortKey; direction: SortDirection };

// New Filter Type for Stock Status
type StockStatusFilter = 'ALL' | 'CRITICAL' | 'ORDER_NEEDED' | 'WAITING';

// Column visibility configuration
type ColumnId = 'checkbox' | 'item' | 'category' | 'stock' | 'location' | 'supplier' | 'actions';

interface ColumnConfig {
    id: ColumnId;
    label: string;
    required: boolean; // If true, column cannot be hidden
    defaultVisible: boolean;
}

const COLUMNS: ColumnConfig[] = [
    { id: 'checkbox', label: '선택', required: true, defaultVisible: true },
    { id: 'item', label: '품목 정보', required: true, defaultVisible: true },
    { id: 'category', label: '카테고리', required: false, defaultVisible: true },
    { id: 'stock', label: '진행 현황', required: true, defaultVisible: true },
    { id: 'location', label: '보관 위치', required: false, defaultVisible: true },
    { id: 'supplier', label: '거래처', required: false, defaultVisible: true },
    { id: 'actions', label: '관리', required: true, defaultVisible: true },
];

const COLUMN_STORAGE_KEY = 'inventoryListVisibleColumns';
const COLUMN_WIDTH_STORAGE_KEY = 'inventoryListColumnWidths';

// Default column widths (in pixels)
const DEFAULT_COLUMN_WIDTHS: Record<string, number> = {
    item: 280,
    category: 120,
    stock: 320,
    location: 140,
    supplier: 140,
};

const getCategoryStyle = (category: MaterialCategory) => {
    const baseStyle = "ring-1 ring-inset px-2.5 py-1 rounded-full text-xs font-semibold tracking-tight transition-colors";
    switch (category) {
        case MaterialCategory.PIPE: return `${baseStyle} bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-400/10 dark:text-blue-400 dark:ring-blue-400/30`;
        case MaterialCategory.FITTING: return `${baseStyle} bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-400/10 dark:text-orange-400 dark:ring-orange-400/30`;
        case MaterialCategory.VALVE: return `${baseStyle} bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-400/10 dark:text-emerald-400 dark:ring-emerald-400/30`;
        case MaterialCategory.FLANGE: return `${baseStyle} bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-400/10 dark:text-rose-400 dark:ring-rose-400/30`;
        case MaterialCategory.GASKET: return `${baseStyle} bg-purple-50 text-purple-700 ring-purple-600/20 dark:bg-purple-400/10 dark:text-purple-400 dark:ring-purple-400/30`;
        case MaterialCategory.STRUCTURAL: return `${baseStyle} bg-zinc-50 text-zinc-700 ring-zinc-500/20 dark:bg-zinc-400/10 dark:text-zinc-400 dark:ring-zinc-400/30`;
        case MaterialCategory.HILTI: return `${baseStyle} bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-400/10 dark:text-red-400 dark:ring-red-400/30`;
        case MaterialCategory.BOLT: return `${baseStyle} bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-700/50 dark:text-slate-300 dark:ring-slate-500/30`;
        case MaterialCategory.DUAL_WORK: return `${baseStyle} bg-teal-50 text-teal-700 ring-teal-600/20 dark:bg-teal-400/10 dark:text-teal-400 dark:ring-teal-400/30`;
        case MaterialCategory.SUPPLIED: return `${baseStyle} bg-pink-50 text-pink-700 ring-pink-600/20 dark:bg-pink-400/10 dark:text-pink-400 dark:ring-pink-400/30`;
        default: return `${baseStyle} bg-gray-50 text-gray-600 ring-gray-500/20 dark:bg-gray-700/30 dark:text-gray-400 dark:ring-gray-500/30`;
    }
};

// Natural Sort Comparator (숫자 인식 정렬)
const naturalSort = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' }).compare;

const InventoryList: React.FC<InventoryListProps> = ({ materials, suppliers, transactions = [], onUpdateMaterial, onBatchUpdateMaterials, onOpenAddMaterial, onDeleteMaterial, onDeleteMaterials, onQuickAction, onViewHistory, onRecalculateStock }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [showSuggestions, setShowSuggestions] = useState(false);

    // Excel-like Filters & Sorting
    // Default sort updated to 'category' to prevent mixing initially
    // Supports multi-column sorting (Shift+Click to add secondary sort)
    const [sortConfig, setSortConfig] = useState<SortConfigItem[]>([{ key: 'category', direction: 'asc' }]);
    const [activeHeaderMenu, setActiveHeaderMenu] = useState<string | null>(null);

    // Changed to array for multi-selection
    const [categoryFilters, setCategoryFilters] = useState<string[]>(['ALL']);

    const [supplierFilter, setSupplierFilter] = useState<string>('ALL');
    const [stockStatusFilter, setStockStatusFilter] = useState<StockStatusFilter>('ALL');

    const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const [editingId, setEditingId] = useState<string | null>(null);
    const [editForm, setEditForm] = useState<Partial<Material>>({});

    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [qrMaterial, setQrMaterial] = useState<Material | null>(null);
    const [isBulkEditModalOpen, setIsBulkEditModalOpen] = useState(false);
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

    // Delete Modal State
    const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean, type: 'single' | 'bulk', id?: string }>({ isOpen: false, type: 'single' });

    // Settings/Tools Menu State
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isRecalculating, setIsRecalculating] = useState(false);
    const [isColumnSettingsOpen, setIsColumnSettingsOpen] = useState(false);

    // Column width state with localStorage persistence
    const [columnWidths, setColumnWidths] = useState<Record<string, number>>(() => {
        try {
            const saved = localStorage.getItem(COLUMN_WIDTH_STORAGE_KEY);
            if (saved) {
                return { ...DEFAULT_COLUMN_WIDTHS, ...JSON.parse(saved) };
            }
        } catch (e) {
            console.error('Failed to load column widths:', e);
        }
        return { ...DEFAULT_COLUMN_WIDTHS };
    });

    // Column resizing state
    const [resizingColumn, setResizingColumn] = useState<string | null>(null);
    const [resizeStartX, setResizeStartX] = useState<number>(0);
    const [resizeStartWidth, setResizeStartWidth] = useState<number>(0);

    // Save column widths to localStorage
    useEffect(() => {
        try {
            localStorage.setItem(COLUMN_WIDTH_STORAGE_KEY, JSON.stringify(columnWidths));
        } catch (e) {
            console.error('Failed to save column widths:', e);
        }
    }, [columnWidths]);

    // Column resize handlers
    const handleResizeStart = useCallback((e: React.MouseEvent, columnId: string) => {
        e.preventDefault();
        e.stopPropagation();
        setResizingColumn(columnId);
        setResizeStartX(e.clientX);
        setResizeStartWidth(columnWidths[columnId] || DEFAULT_COLUMN_WIDTHS[columnId] || 100);
    }, [columnWidths]);

    useEffect(() => {
        if (!resizingColumn) return;

        const handleMouseMove = (e: MouseEvent) => {
            const diff = e.clientX - resizeStartX;
            const newWidth = Math.max(60, Math.min(600, resizeStartWidth + diff));
            setColumnWidths(prev => ({ ...prev, [resizingColumn]: newWidth }));
        };

        const handleMouseUp = () => {
            setResizingColumn(null);
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        };
    }, [resizingColumn, resizeStartX, resizeStartWidth]);

    // Action menu state
    const [activeActionMenuId, setActiveActionMenuId] = useState<string | null>(null);
    const [menuPosition, setMenuPosition] = useState<{ top: number, right: number } | null>(null);

    // Keyboard navigation state
    const [focusedIndex, setFocusedIndex] = useState<number>(-1);
    const [isTableFocused, setIsTableFocused] = useState(false);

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

    // Get the material for detail panel
    const detailMaterial = useMemo(() => {
        if (!detailMaterialId) return null;
        return materials.find(m => m.id === detailMaterialId) || null;
    }, [detailMaterialId, materials]);

    // Refs
    const actionMenuRef = useRef<HTMLDivElement>(null);
    const headerMenuRef = useRef<HTMLDivElement>(null);
    const listTopRef = useRef<HTMLDivElement>(null);
    const searchContainerRef = useRef<HTMLDivElement>(null);
    const settingsMenuRef = useRef<HTMLDivElement>(null);
    const columnSettingsRef = useRef<HTMLDivElement>(null);
    const tableContainerRef = useRef<HTMLDivElement>(null);
    const rowRefs = useRef<Map<number, HTMLTableRowElement>>(new Map());

    // Column visibility state with localStorage persistence
    const [visibleColumns, setVisibleColumns] = useState<Set<ColumnId>>(() => {
        try {
            const saved = localStorage.getItem(COLUMN_STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved) as ColumnId[];
                return new Set(parsed);
            }
        } catch (e) {
            console.error('Failed to load column settings:', e);
        }
        return new Set(COLUMNS.filter(c => c.defaultVisible).map(c => c.id));
    });

    // Save column settings to localStorage when changed
    useEffect(() => {
        try {
            localStorage.setItem(COLUMN_STORAGE_KEY, JSON.stringify([...visibleColumns]));
        } catch (e) {
            console.error('Failed to save column settings:', e);
        }
    }, [visibleColumns]);

    // Column visibility toggle function
    const toggleColumnVisibility = (columnId: ColumnId) => {
        const column = COLUMNS.find(c => c.id === columnId);
        if (column?.required) return; // Cannot toggle required columns

        setVisibleColumns(prev => {
            const newSet = new Set(prev);
            if (newSet.has(columnId)) {
                newSet.delete(columnId);
            } else {
                newSet.add(columnId);
            }
            return newSet;
        });
    };

    // Helper function for column visibility check
    const isColumnVisible = useCallback((columnId: ColumnId) => visibleColumns.has(columnId), [visibleColumns]);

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
                setShowSuggestions(false);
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

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, categoryFilters, supplierFilter, stockStatusFilter, sortConfig, itemsPerPage]);

    // Enhanced Statistics Logic for Project Lifecycle
    const materialStats = useMemo(() => {
        const stats: Record<string, { totalOrdered: number; totalIn: number; totalOut: number; totalReturn: number; pendingOrder: number }> = {};

        // Initialize
        materials.forEach(m => {
            stats[m.id] = { totalOrdered: 0, totalIn: 0, totalOut: 0, totalReturn: 0, pendingOrder: 0 };
        });

        transactions.forEach(t => {
            t.items.forEach(item => {
                if (!stats[item.materialId]) stats[item.materialId] = { totalOrdered: 0, totalIn: 0, totalOut: 0, totalReturn: 0, pendingOrder: 0 };

                if (t.type === TransactionType.INBOUND) {
                    stats[item.materialId].totalIn += item.quantity;
                } else if (t.type === TransactionType.OUTBOUND) {
                    stats[item.materialId].totalOut += item.quantity;
                } else if (t.type === TransactionType.RETURN) {
                    stats[item.materialId].totalReturn += item.quantity;
                } else if (t.type === TransactionType.ORDER) {
                    if (t.status !== 'CANCELLED') {
                        stats[item.materialId].totalOrdered += item.quantity;

                        // Calculate pending (remaining)
                        if (t.status !== 'COMPLETED') {
                            const received = item.receivedQuantity || 0;
                            const pending = Math.max(0, item.quantity - received);
                            stats[item.materialId].pendingOrder += pending;
                        }
                    }
                }
            });
        });
        return stats;
    }, [transactions, materials]);

    // --- Search Suggestions Logic ---
    const searchSuggestions = useMemo(() => {
        if (!searchTerm.trim()) return [];
        const lowerTerm = searchTerm.toLowerCase();
        // Find matches in Name or Spec
        const matches = materials
            .filter(m =>
                m.name.toLowerCase().includes(lowerTerm) ||
                m.spec.toLowerCase().includes(lowerTerm)
            )
            .map(m => `${m.name} (${m.spec})`) // Create distinct identifier
            .filter((value, index, self) => self.indexOf(value) === index) // Unique
            .sort(); // Alphabetical
        // Removed slice limit to show all results via scroll
        return matches;
    }, [materials, searchTerm]);

    const highlightMatch = (text: string, term: string) => {
        if (!term) return text;
        // Escape regex characters in term and parenthesis
        const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const parts = text.split(new RegExp(`(${escapedTerm})`, 'gi'));
        return parts.map((part, i) =>
            part.toLowerCase() === term.toLowerCase()
                ? <span key={i} className="text-brand-600 font-bold">{part}</span>
                : part
        );
    };

    const filteredMaterials = useMemo(() => {
        const term = searchTerm.toLowerCase();
        return materials
            .filter(m => {
                // Robust combined string search to support "Name (Spec)" format from suggestions
                // Includes: Name, Spec, Note, and explicit "Name (Spec)" format
                const combinedString = `${m.name} (${m.spec}) ${m.name} ${m.spec} ${m.note || ''}`.toLowerCase();
                const matchesSearch = combinedString.includes(term);

                // Multi-select Category Filter Logic
                const matchesCategory = categoryFilters.includes('ALL') || categoryFilters.includes(m.category);

                const matchesSupplier = supplierFilter === 'ALL' || m.defaultSupplierId === supplierFilter;

                let matchesStockStatus = true;
                if (stockStatusFilter !== 'ALL') {
                    const stats = materialStats[m.id] || { totalOrdered: 0, pendingOrder: 0 };
                    const max = m.maxStockLevel || 0;
                    const min = m.minStockLevel || 0;

                    if (stockStatusFilter === 'CRITICAL') {
                        // Ignore 0 stock items for critical alerts as per user request
                        matchesStockStatus = m.quantity > 0 && m.quantity <= min;
                    } else if (stockStatusFilter === 'ORDER_NEEDED') {
                        // Total Ordered < Target AND Current Stock < Target
                        matchesStockStatus = (stats.totalOrdered < max) && (m.quantity < max);
                    } else if (stockStatusFilter === 'WAITING') {
                        matchesStockStatus = stats.pendingOrder > 0;
                    }
                }

                return matchesSearch && matchesCategory && matchesSupplier && matchesStockStatus;
            })
            .sort((a, b) => {
                // Multi-column sorting: iterate through sortConfig array
                for (const config of sortConfig) {
                    const dir = config.direction === 'asc' ? 1 : -1;
                    let diff = 0;

                    switch (config.key) {
                        case 'category':
                            diff = a.category.localeCompare(b.category) * dir;
                            if (diff !== 0) return diff;
                            break;

                        case 'name':
                            diff = a.name.localeCompare(b.name) * dir;
                            if (diff !== 0) return diff;
                            // Secondary: spec (natural sort)
                            diff = naturalSort(a.spec, b.spec) * dir;
                            if (diff !== 0) return diff;
                            break;

                        case 'stock':
                            const ratioA = a.maxStockLevel > 0 ? a.quantity / a.maxStockLevel : a.quantity;
                            const ratioB = b.maxStockLevel > 0 ? b.quantity / b.maxStockLevel : b.quantity;
                            if (a.maxStockLevel === 0 && b.maxStockLevel === 0) {
                                diff = (a.quantity - b.quantity) * dir;
                            } else {
                                diff = (ratioA - ratioB) * dir;
                            }
                            if (diff !== 0) return diff;
                            break;

                        case 'location':
                            diff = (a.location || '').localeCompare(b.location || '') * dir;
                            if (diff !== 0) return diff;
                            break;

                        case 'supplier':
                            const supA = suppliers.find(s => s.id === a.defaultSupplierId)?.name || '';
                            const supB = suppliers.find(s => s.id === b.defaultSupplierId)?.name || '';
                            diff = supA.localeCompare(supB) * dir;
                            if (diff !== 0) return diff;
                            break;
                    }
                }

                // Final tie-breaker: name then spec
                const nameDiff = a.name.localeCompare(b.name);
                if (nameDiff !== 0) return nameDiff;
                return naturalSort(a.spec, b.spec);
            });
    }, [materials, searchTerm, categoryFilters, supplierFilter, stockStatusFilter, sortConfig, materialStats]);

    const totalFilteredQuantity = useMemo(() => {
        return filteredMaterials.reduce((acc, curr) => acc + curr.quantity, 0);
    }, [filteredMaterials]);

    // Selected Item Calculations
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

    // Calculate Total Pending Order for current filter (Global)
    const totalPendingOrder = useMemo(() => {
        return filteredMaterials.reduce((acc, curr) => {
            const stats = materialStats[curr.id];
            return acc + (stats?.pendingOrder || 0);
        }, 0);
    }, [filteredMaterials, materialStats]);

    const toggleCategoryFilter = (cat: string) => {
        setCategoryFilters(prev => {
            if (cat === 'ALL') return ['ALL'];

            const newFilters = prev.filter(c => c !== 'ALL');
            if (newFilters.includes(cat)) {
                const remaining = newFilters.filter(c => c !== cat);
                return remaining.length === 0 ? ['ALL'] : remaining;
            } else {
                return [...newFilters, cat];
            }
        });
    };

    const totalPages = Math.max(1, Math.ceil(filteredMaterials.length / itemsPerPage));
    const paginatedMaterials = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        return filteredMaterials.slice(start, start + itemsPerPage);
    }, [filteredMaterials, currentPage, itemsPerPage]);

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setCurrentPage(newPage);
            listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    };

    // Multi-column sort handler: Shift+Click adds secondary sort, regular click replaces
    const handleSort = (key: SortKey, e?: React.MouseEvent) => {
        const isShiftKey = e?.shiftKey;

        setSortConfig(prev => {
            const existingIndex = prev.findIndex(s => s.key === key);

            if (isShiftKey) {
                // Shift+Click: Add or toggle in multi-sort
                if (existingIndex >= 0) {
                    // Toggle direction of existing sort key
                    const newConfig = [...prev];
                    newConfig[existingIndex] = {
                        ...newConfig[existingIndex],
                        direction: newConfig[existingIndex].direction === 'asc' ? 'desc' : 'asc'
                    };
                    return newConfig;
                } else {
                    // Add new sort key (max 3 levels)
                    if (prev.length >= 3) {
                        return [...prev.slice(1), { key, direction: 'asc' }];
                    }
                    return [...prev, { key, direction: 'asc' }];
                }
            } else {
                // Regular click: Replace with single sort
                if (existingIndex >= 0 && prev.length === 1) {
                    // Toggle direction if same key
                    return [{ key, direction: prev[0].direction === 'asc' ? 'desc' : 'asc' }];
                }
                return [{ key, direction: 'asc' }];
            }
        });
        setActiveHeaderMenu(null);
    };

    // Helper to get sort index for display (1-based)
    const getSortIndex = (key: SortKey): number | null => {
        if (sortConfig.length <= 1) return null;
        const index = sortConfig.findIndex(s => s.key === key);
        return index >= 0 ? index + 1 : null;
    };

    // Helper to get sort direction for a key
    const getSortDirection = (key: SortKey): SortDirection | null => {
        const item = sortConfig.find(s => s.key === key);
        return item?.direction || null;
    };

    const startEditing = (item: Material) => {
        setEditingId(item.id);
        setEditForm({
            quantity: item.quantity,
            location: item.location,
            minStockLevel: item.minStockLevel,
            maxStockLevel: item.maxStockLevel,
            defaultSupplierId: item.defaultSupplierId,
            category: item.category,
            note: item.note || ''
        });
        setActiveActionMenuId(null);
    };

    const cancelEditing = () => {
        setEditingId(null);
        setEditForm({});
    };

    const saveEditing = (id: string) => {
        if (onUpdateMaterial) {
            onUpdateMaterial(id, editForm);
        }
        setEditingId(null);
        setEditForm({});
    };

    const handleEditChange = (field: keyof Material, value: string | number) => {
        setEditForm(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const getSupplierName = (id?: string) => {
        if (!id) return null;
        return suppliers.find(s => s.id === id)?.name;
    }

    const toggleActionMenu = (e: React.MouseEvent, id: string) => {
        e.preventDefault();
        e.stopPropagation();
        if (activeActionMenuId === id) {
            setActiveActionMenuId(null);
        } else {
            // Calculate position for the Portal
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

    const toggleSelection = (id: string) => {
        const newSelection = new Set(selectedIds);
        if (newSelection.has(id)) newSelection.delete(id);
        else newSelection.add(id);
        setSelectedIds(newSelection);
    };

    const toggleSelectAll = () => {
        if (selectedIds.size === filteredMaterials.length) setSelectedIds(new Set());
        else setSelectedIds(new Set(filteredMaterials.map(m => m.id)));
    };

    const handleBatchAction = (type: TransactionType) => {
        const selectedMaterials = materials.filter(m => selectedIds.has(m.id));
        if (onQuickAction && selectedMaterials.length > 0) {
            onQuickAction(type, selectedMaterials);
            setSelectedIds(new Set());
        }
    };

    const confirmBulkEdit = (updates: Partial<Material>) => {
        if (onBatchUpdateMaterials && selectedIds.size > 0) {
            onBatchUpdateMaterials(Array.from(selectedIds), updates);
            setSelectedIds(new Set());
        }
    };

    // --- Keyboard Navigation ---
    // Reset focused index when page changes or data changes
    useEffect(() => {
        setFocusedIndex(-1);
    }, [currentPage, searchTerm, categoryFilters, supplierFilter, stockStatusFilter, sortConfig]);

    // Scroll focused row into view
    useEffect(() => {
        if (focusedIndex >= 0 && isTableFocused) {
            const row = rowRefs.current.get(focusedIndex);
            if (row) {
                row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }
    }, [focusedIndex, isTableFocused]);

    // Keyboard navigation handler for table
    const handleTableKeyDown = useCallback((e: React.KeyboardEvent) => {
        // Skip if editing or if a menu is open
        if (editingId || activeActionMenuId || activeHeaderMenu) return;

        const itemCount = paginatedMaterials.length;
        if (itemCount === 0) return;

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setFocusedIndex(prev => {
                    const next = prev < itemCount - 1 ? prev + 1 : prev;
                    return next;
                });
                break;

            case 'ArrowUp':
                e.preventDefault();
                setFocusedIndex(prev => {
                    const next = prev > 0 ? prev - 1 : 0;
                    return next;
                });
                break;

            case 'Enter':
                e.preventDefault();
                if (focusedIndex >= 0 && focusedIndex < itemCount) {
                    const item = paginatedMaterials[focusedIndex];
                    if (isSplitViewEnabled) {
                        // Show in detail panel
                        setDetailMaterialId(item.id);
                    } else if (onViewHistory) {
                        // Open material history
                        onViewHistory(item);
                    }
                }
                break;

            case ' ': // Space
                e.preventDefault();
                if (focusedIndex >= 0 && focusedIndex < itemCount) {
                    const item = paginatedMaterials[focusedIndex];
                    toggleSelection(item.id);
                }
                break;

            case 'a':
            case 'A':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    toggleSelectAll();
                }
                break;

            case 'Home':
                e.preventDefault();
                setFocusedIndex(0);
                break;

            case 'End':
                e.preventDefault();
                setFocusedIndex(itemCount - 1);
                break;

            case 'PageDown':
                e.preventDefault();
                setFocusedIndex(prev => Math.min(prev + 10, itemCount - 1));
                break;

            case 'PageUp':
                e.preventDefault();
                setFocusedIndex(prev => Math.max(prev - 10, 0));
                break;

            case 'Escape':
                // Clear focus
                setFocusedIndex(-1);
                tableContainerRef.current?.blur();
                break;
        }
    }, [editingId, activeActionMenuId, activeHeaderMenu, paginatedMaterials, focusedIndex, onViewHistory, toggleSelection, toggleSelectAll, isSplitViewEnabled]);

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
            setSelectedIds(new Set());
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
            } catch (e: any) {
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
    const isFloatingBarVisible = selectedIds.size > 0;

    const DISPLAY_LIMIT = 100;

    return (
        <div className="p-2 md:p-4 flex flex-col space-y-3 md:space-y-4 relative pb-32 lg:pb-24 bg-slate-50 dark:bg-slate-900 min-h-screen">

            {/* 1. Header Toolbar (Redesigned) */}
            <div className="relative sticky top-4 z-30 px-2 md:px-0" ref={listTopRef}>
                <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl rounded-[24px] shadow-card border border-white/20 dark:border-white/5 ring-1 ring-black/5">

                    {/* Row 1: Search & Controls */}
                    <div className="p-3 md:p-4 border-b border-slate-100/50 dark:border-white/10 flex flex-col md:flex-row gap-3 items-center justify-between">
                        {/* Search Input */}
                        <div className="relative flex-1 w-full md:max-w-xl flex items-center gap-2" ref={searchContainerRef}>
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                                <input
                                    type="text"
                                    placeholder="자재명, 규격, 비고 검색..."
                                    className="w-full pl-10 pr-4 py-3 rounded-2xl border-none bg-slate-100/70 dark:bg-slate-700/50 dark:text-slate-100 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-600 focus:ring-2 focus:ring-brand-500 outline-none transition-all shadow-inner hover:bg-slate-100 dark:hover:bg-slate-700"
                                    value={searchTerm}
                                    onChange={(e) => { setSearchTerm(e.target.value); setShowSuggestions(true); }}
                                    onFocus={() => setShowSuggestions(true)}
                                />

                                {/* Search Suggestions Dropdown */}
                                {showSuggestions && searchSuggestions.length > 0 && (
                                    <div className="absolute top-full left-0 w-full bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl border border-slate-200/50 dark:border-slate-700 rounded-2xl shadow-xl mt-2 z-[60] overflow-hidden max-h-60 overflow-y-auto animate-scale-in ring-1 ring-black/5">
                                        {searchSuggestions.slice(0, DISPLAY_LIMIT).map((suggestion, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => {
                                                    setSearchTerm(suggestion);
                                                    setShowSuggestions(false);
                                                }}
                                                className="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 border-b border-slate-100 dark:border-slate-700 last:border-0 text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-colors"
                                            >
                                                <Search size={14} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                                <span className="truncate">{highlightMatch(suggestion, searchTerm)}</span>
                                            </button>
                                        ))}
                                        {searchSuggestions.length > DISPLAY_LIMIT && (
                                            <div className="px-4 py-2 text-xs text-center text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-700/50 italic">
                                                ... 외 {searchSuggestions.length - DISPLAY_LIMIT}개 결과
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Mobile Filter */}
                            <button
                                onClick={() => setIsMobileFilterOpen(true)}
                                className={`md:hidden p-3 rounded-2xl transition-all shadow-sm ${!categoryFilters.includes('ALL') || stockStatusFilter !== 'ALL' || supplierFilter !== 'ALL'
                                    ? 'bg-brand-50 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 ring-1 ring-brand-200 dark:ring-brand-700'
                                    : 'bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400 ring-1 ring-slate-200 dark:ring-slate-600'
                                    }`}
                            >
                                <Filter size={20} />
                            </button>
                        </div>

                        {/* View & Settings Buttons */}
                        <div className="flex items-center gap-2 justify-end w-full md:w-auto">
                            <div className="hidden md:flex items-center bg-slate-100 dark:bg-slate-700 rounded-lg p-1 border border-slate-200 dark:border-slate-600 shrink-0">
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
                                        : COLUMNS.filter(c => !c.required && !visibleColumns.has(c.id)).length > 0
                                            ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 border-brand-200 dark:border-brand-700'
                                            : 'bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600'
                                        }`}
                                    title="열 표시 설정"
                                >
                                    <Columns3 size={20} />
                                </button>

                                {isColumnSettingsOpen && (
                                    <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 z-50 animate-scale-in overflow-hidden">
                                        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
                                            <Columns3 size={14} className="text-brand-500" />
                                            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">열 표시 설정</span>
                                        </div>
                                        <div className="p-2">
                                            {COLUMNS.map(col => {
                                                const isVisible = visibleColumns.has(col.id);
                                                const isRequired = col.required;
                                                return (
                                                    <button
                                                        key={col.id}
                                                        onClick={() => !isRequired && toggleColumnVisibility(col.id)}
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
                                        <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50">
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
                                    <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 z-50 animate-scale-in overflow-hidden p-1">
                                        <div className="px-3 py-2 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700 mb-1">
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
                    <div className="px-4 py-2 bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700 flex flex-col md:flex-row justify-between items-center gap-2 text-xs text-slate-500 dark:text-slate-400">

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
                                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1 ${isSelected ? getCategoryStyle(cat) : 'bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-600 border border-slate-200 dark:border-slate-600 shadow-sm'}`}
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
            <div className={`fixed z-[100] bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 w-[90%] md:w-auto md:min-w-[400px] bg-[#1d1d1f]/90 dark:bg-[#2c2c2e]/90 text-white p-2 pl-5 pr-2 shadow-float backdrop-blur-2xl rounded-full flex items-center justify-between border border-white/10 transition-all duration-500 cubic-bezier(0.16, 1, 0.3, 1) ${isFloatingBarVisible ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-32 opacity-0 scale-95 pointer-events-none'}`}>
                <div className="flex items-center gap-3 mr-4">
                    <span className="bg-white text-slate-900 text-[10px] font-black px-2 py-0.5 rounded-full">{selectedIds.size}</span>
                    <span className="text-xs font-medium text-slate-300">선택됨</span>
                    <div className="h-4 w-px bg-white/20 mx-1"></div>
                    <button onClick={() => setSelectedIds(new Set())} className="text-xs text-white hover:text-brand-300 font-bold transition-colors">취소</button>
                </div>
                <div className="flex items-center gap-1">
                    {onBatchUpdateMaterials && <button onClick={() => setIsBulkEditModalOpen(true)} className="p-2.5 hover:bg-white/10 rounded-full text-slate-300 hover:text-white transition-colors" title="일괄 수정"><PenTool size={18} /></button>}
                    <button onClick={() => handleBatchAction(TransactionType.ORDER)} className="p-2.5 hover:bg-white/10 rounded-full text-brand-300 hover:text-brand-100 transition-colors" title="발주"><ShoppingCart size={18} /></button>
                    <button onClick={() => handleBatchAction(TransactionType.OUTBOUND)} className="p-2.5 hover:bg-white/10 rounded-full text-orange-300 hover:text-orange-100 transition-colors" title="출고"><LogOut size={18} /></button>
                    {onDeleteMaterials && <button onClick={handleBulkDelete} className="p-2.5 bg-red-600 hover:bg-red-500 rounded-full text-white transition-colors ml-1 shadow-md" title="삭제"><Trash2 size={18} /></button>}
                </div>
            </div>

            {/* 3. Main Content List with Split View Support */}
            <div className={`flex-1 min-h-[400px] flex gap-4 ${viewMode === 'table' ? '' : ''}`}>
                {/* Left: List Panel */}
                <div className={`${isSplitViewEnabled && detailMaterial && viewMode === 'table' ? 'flex-1 min-w-0' : 'w-full'} ${viewMode === 'table' ? 'bg-white dark:bg-slate-800 md:rounded-2xl md:shadow-card md:border md:border-slate-200/60 md:dark:border-slate-700/60 overflow-hidden' : ''} transition-all duration-300`}>

                    {/* Desktop Table View - 스크롤 성능 최적화, Sticky 헤더 지원, 키보드 탐색 */}
                    <div
                        ref={tableContainerRef}
                        tabIndex={0}
                        onKeyDown={handleTableKeyDown}
                        onFocus={() => setIsTableFocused(true)}
                        onBlur={() => setIsTableFocused(false)}
                        className={`overflow-auto custom-scrollbar scroll-container max-h-[calc(100vh-280px)] outline-none focus:ring-2 focus:ring-brand-500/50 focus:ring-inset rounded-2xl ${viewMode === 'table' ? 'hidden lg:block' : 'hidden'}`}
                    >
                        <table className="w-full text-left border-collapse flex-1 table-fixed min-w-[1000px]">
                            <thead className="bg-slate-50/90 dark:bg-slate-700/90 backdrop-blur-md sticky top-0 z-20 border-b border-slate-200 dark:border-slate-600">
                                <tr>
                                    <th className="p-4 w-12 text-center whitespace-nowrap rounded-tl-xl border-r border-slate-200 dark:border-slate-600">
                                        <button onClick={toggleSelectAll} className="text-slate-400 dark:text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                                            {selectedIds.size > 0 && selectedIds.size === filteredMaterials.length ? <CheckSquare size={18} className="text-brand-600 dark:text-brand-400" /> : <Square size={18} />}
                                        </button>
                                    </th>

                                    {/* Header: Item Name (Sortable, Resizable) */}
                                    <th className="p-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider relative group border-r border-slate-200 dark:border-slate-600" style={{ width: columnWidths.item }}>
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
                                    {isColumnVisible('category') && (
                                        <th className="p-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider relative group border-r border-slate-200 dark:border-slate-600" style={{ width: columnWidths.category }}>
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
                                                <div ref={headerMenuRef} className="absolute left-0 top-full mt-2 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 z-50 animate-scale-in p-1">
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
                                    <th className="p-4 text-right pr-8 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider relative group border-r border-slate-200 dark:border-slate-600" style={{ width: columnWidths.stock }}>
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
                                            <div ref={headerMenuRef} className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 z-50 animate-scale-in overflow-hidden">
                                                <div className="px-4 py-2 bg-slate-50 dark:bg-slate-700/50 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-slate-700">재고 상태 필터</div>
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
                                    {isColumnVisible('location') && (
                                        <th className="p-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider relative group border-r border-slate-200 dark:border-slate-600" style={{ width: columnWidths.location }}>
                                            보관 위치
                                            {/* Column Resizer */}
                                            <div
                                                className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-brand-500 group-hover:bg-slate-300 dark:group-hover:bg-slate-500 transition-colors"
                                                onMouseDown={(e) => handleResizeStart(e, 'location')}
                                            />
                                        </th>
                                    )}

                                    {/* Header: Supplier (Filterable, Resizable) */}
                                    {isColumnVisible('supplier') && (
                                        <th className="p-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider relative group border-r border-slate-200 dark:border-slate-600" style={{ width: columnWidths.supplier }}>
                                            <button onClick={() => setActiveHeaderMenu(prev => prev === 'supplier' ? null : 'supplier')} className={`flex items-center gap-2 hover:text-brand-600 dark:hover:text-brand-400 ${supplierFilter !== 'ALL' ? 'text-brand-600 dark:text-brand-400' : ''}`}>
                                                거래처
                                                <Filter size={12} className={supplierFilter !== 'ALL' ? 'fill-current' : ''} />
                                            </button>
                                            {activeHeaderMenu === 'supplier' && (
                                                <div ref={headerMenuRef} className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 z-50 animate-scale-in p-2">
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

                                    <th className="p-4 w-24 text-center text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider rounded-tr-xl">관리</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                                {paginatedMaterials.length === 0 ? (
                                    <tr><td colSpan={4 + (isColumnVisible('category') ? 1 : 0) + (isColumnVisible('location') ? 1 : 0) + (isColumnVisible('supplier') ? 1 : 0)} className="p-24 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="bg-slate-50 dark:bg-slate-700/50 p-6 rounded-full mb-4">
                                                <Package size={40} className="text-slate-300 dark:text-slate-500" strokeWidth={1.5} />
                                            </div>
                                            <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-2">데이터가 없습니다</h3>
                                            <p className="text-slate-500 dark:text-slate-400 text-sm">검색 조건에 맞는 자재를 찾을 수 없습니다.</p>
                                        </div>
                                    </td></tr>
                                ) : (
                                    paginatedMaterials.map((item, index) => {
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
                                                className={`transition-colors group hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer ${isSelected ? 'bg-brand-50/50 dark:bg-brand-900/20' : ''} ${isCritical ? 'bg-red-50/30 dark:bg-red-900/20' : ''} ${isFocused ? 'ring-2 ring-inset ring-brand-500 bg-brand-50 dark:bg-brand-900/30' : ''} ${isDetailSelected && isSplitViewEnabled ? 'bg-brand-100 dark:bg-brand-900/40 ring-2 ring-brand-400' : ''}`}
                                                onClick={() => {
                                                    if (isEditing) return;
                                                    if (isSplitViewEnabled) {
                                                        setDetailMaterialId(item.id);
                                                    } else {
                                                        toggleSelection(item.id);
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
                                                <td className="p-4 text-center whitespace-nowrap border-r border-slate-100 dark:border-slate-700" onClick={(e) => e.stopPropagation()}>
                                                    <button onClick={() => toggleSelection(item.id)} className="text-slate-400 dark:text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                                                        {isSelected ? <CheckSquare size={18} className="text-brand-600 dark:text-brand-400" /> : <Square size={18} />}
                                                    </button>
                                                </td>
                                                <td className="p-4 border-r border-slate-100 dark:border-slate-700">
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
                                                                        {highlightMatch(item.name, searchTerm)}
                                                                    </div>
                                                                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                                                                        {highlightMatch(item.spec, searchTerm)}
                                                                    </div>
                                                                </div>
                                                                {isCritical && <AlertCircle size={14} className="text-red-500 dark:text-red-400 shrink-0" />}
                                                            </div>
                                                            {item.note && (
                                                                <div className="text-[10px] text-slate-400 dark:text-slate-500 italic bg-slate-50 dark:bg-slate-700/50 px-1.5 py-0.5 rounded border border-slate-100 dark:border-slate-600 w-fit max-w-[200px] truncate flex items-center gap-1">
                                                                    <StickyNote size={8} /> {highlightMatch(item.note, searchTerm)}
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </td>
                                                {isColumnVisible('category') && (
                                                    <td className="p-4 border-r border-slate-100 dark:border-slate-700">
                                                        {isEditing ? (
                                                            <select
                                                                value={editForm.category}
                                                                onChange={(e) => handleEditChange('category', e.target.value)}
                                                                className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-brand-500 bg-white dark:bg-slate-700 dark:text-slate-100"
                                                            >
                                                                {Object.values(MaterialCategory).map(cat => (
                                                                    <option key={cat} value={cat}>{cat}</option>
                                                                ))}
                                                            </select>
                                                        ) : (
                                                            <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold ${getCategoryStyle(item.category)}`}>
                                                                {item.category}
                                                            </span>
                                                        )}
                                                    </td>
                                                )}

                                                <td className="p-4 pr-8 text-right align-top border-r border-slate-100 dark:border-slate-700" onClick={(e) => isEditing && e.stopPropagation()}>
                                                    {isEditing ? (
                                                        <div className="flex gap-2 justify-end">
                                                            <input type="number" value={editForm.quantity} onChange={(e) => handleEditChange('quantity', parseInt(e.target.value) || 0)} onWheel={(e) => e.currentTarget.blur()} className="w-16 border border-slate-300 dark:border-slate-600 rounded px-1 py-1 text-right text-sm font-bold bg-white dark:bg-slate-700 dark:text-slate-100" />
                                                        </div>
                                                    ) : (
                                                        <SmartStatusBar current={item.quantity} max={maxStock} min={minStock} stats={stats} unit={item.unit} />
                                                    )}
                                                </td>

                                                {isColumnVisible('location') && (
                                                    <td className="p-4 text-sm text-slate-600 dark:text-slate-300 border-r border-slate-100 dark:border-slate-700">
                                                        {isEditing ? (
                                                            <input type="text" value={editForm.location || ''} onChange={(e) => handleEditChange('location', e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-xs bg-white dark:bg-slate-700 dark:text-slate-100" />
                                                        ) : (
                                                            item.location ? <span className="flex items-center gap-1"><MapPin size={12} className="text-slate-400 dark:text-slate-500" /> {item.location}</span> : <span className="text-slate-300 dark:text-slate-600">-</span>
                                                        )}
                                                    </td>
                                                )}

                                                {isColumnVisible('supplier') && (
                                                    <td className="p-4 text-sm text-slate-600 dark:text-slate-300 border-r border-slate-100 dark:border-slate-700">
                                                        {isEditing ? (
                                                            <select value={editForm.defaultSupplierId || ''} onChange={(e) => handleEditChange('defaultSupplierId', e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-xs bg-white dark:bg-slate-700 dark:text-slate-100">
                                                                <option value="">미지정</option>
                                                                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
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
                                                            <button onClick={cancelEditing} className="p-1.5 bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded hover:bg-slate-100 dark:hover:bg-slate-600 border border-slate-200 dark:border-slate-600"><X size={14} /></button>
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
                        {paginatedMaterials.map(item => {
                            const minStock = item.minStockLevel || 0;
                            const maxStock = item.maxStockLevel || 0;
                            const isCritical = item.quantity > 0 && item.quantity <= minStock;
                            const isSelected = selectedIds.has(item.id);
                            const stats = materialStats[item.id] || { totalOrdered: 0, totalIn: 0, totalOut: 0, totalReturn: 0, pendingOrder: 0 };

                            return (
                                <div
                                    key={item.id}
                                    className={`bg-white dark:bg-slate-800 p-5 rounded-[24px] shadow-card border relative overflow-hidden transition-all duration-300 active:scale-[0.98] ${isCritical ? 'border-red-200 dark:border-red-900/50 bg-red-50/10' : 'border-white/50 dark:border-slate-700'} ${isSelected ? 'ring-2 ring-brand-500 ring-offset-2 dark:ring-offset-slate-900' : ''}`}
                                    onClick={() => toggleSelection(item.id)}
                                >
                                    {/* Critical Indicator Strip */}
                                    {isCritical && <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-red-500"></div>}

                                    {/* Selection Overlay */}
                                    {isSelected && <div className="absolute inset-0 bg-brand-500/5 dark:bg-brand-500/10 z-0 pointer-events-none"></div>}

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
                                                    {highlightMatch(item.name, searchTerm)}
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tracking-tight">
                                                    {highlightMatch(item.spec, searchTerm)}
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
                                                <div className="w-full flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 italic mt-1 pl-1 border-l-2 border-slate-100 dark:border-slate-700">
                                                    <StickyNote size={12} className="shrink-0" />
                                                    <span className="truncate">{highlightMatch(item.note, searchTerm)}</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Bottom Row: Smart Bar & Big Quantity */}
                                        <div className="flex items-end justify-between gap-4 pt-3 border-t border-slate-50 dark:border-slate-700/50">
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

                        {paginatedMaterials.length === 0 && (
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
                                    onClick={() => { setSearchTerm(''); setCategoryFilters(['ALL']); setStockStatusFilter('ALL'); setSupplierFilter('ALL'); }}
                                    className="mt-6 px-6 py-3 bg-brand-500 hover:bg-brand-600 active:bg-brand-700 text-white rounded-full text-sm font-bold transition-all shadow-lg shadow-brand-500/30 flex items-center gap-2"
                                >
                                    <RotateCcw size={16} />초기화
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Universal Grid View (Desktop & Mobile) */}
                    <div className={`${viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4' : 'hidden'}`}>
                        {paginatedMaterials.map(item => {
                            const maxStock = item.maxStockLevel || 0;
                            const minStock = item.minStockLevel || 0;
                            const stats = materialStats[item.id] || { totalOrdered: 0, totalIn: 0, totalOut: 0, totalReturn: 0, pendingOrder: 0 };
                            const isCritical = item.quantity > 0 && item.quantity <= minStock;
                            const isSelected = selectedIds.has(item.id);

                            return (
                                <div
                                    key={item.id}
                                    className={`bg-white dark:bg-slate-800 rounded-[20px] shadow-sm border overflow-hidden flex flex-col transition-all hover:shadow-lg hover:-translate-y-1 ${isCritical ? 'border-rose-200 dark:border-rose-700' : 'border-slate-200/60 dark:border-slate-700'} ${isSelected ? 'ring-2 ring-brand-500' : ''}`}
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
                                                {highlightMatch(item.name, searchTerm)}
                                            </h3>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                                                {highlightMatch(item.spec, searchTerm)}
                                            </p>
                                            {item.note && (
                                                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 italic flex items-center gap-1 truncate">
                                                    <StickyNote size={10} /> {highlightMatch(item.note, searchTerm)}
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
                                        <div className="flex justify-between mt-2 text-xs items-center pt-2 border-t border-slate-100 dark:border-slate-700">
                                            <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1"><Truck size={12} /> {getSupplierName(item.defaultSupplierId) || '거래처 미지정'}</span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        {paginatedMaterials.length === 0 && (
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
                                <span>총 <span className="font-bold text-slate-700 dark:text-slate-200">{filteredMaterials.length}</span>개 중 <span className="font-bold text-slate-700 dark:text-slate-200">{(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredMaterials.length)}</span> 표시</span>
                                <select value={itemsPerPage} onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }} className="ml-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-xs rounded px-2 py-1 outline-none">
                                    <option value={10}>10개씩</option>
                                    <option value={20}>20개씩</option>
                                    <option value={50}>50개씩</option>
                                    <option value={100}>100개씩</option>
                                </select>
                            </div>

                            <div className="flex items-center justify-center gap-2 w-full lg:w-auto">
                                <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50"><ChevronLeft size={16} /></button>
                                <span className="text-sm font-bold text-slate-800 dark:text-slate-100 px-3">{currentPage} / {totalPages}</span>
                                <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages} className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50"><ChevronRight size={16} /></button>
                            </div>
                        </div>
                    )}
                </div>
                {/* End Left: List Panel */}

                {/* Right: Detail Panel (Split View) */}
                {isSplitViewEnabled && detailMaterial && viewMode === 'table' && (
                    <div className="hidden xl:block w-[400px] shrink-0 h-[calc(100vh-280px)] bg-white dark:bg-slate-800 rounded-xl shadow-card border border-slate-200 dark:border-slate-700 overflow-hidden animate-slide-left">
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
                    <div className="fixed inset-0 z-[60]" onClick={() => setActiveActionMenuId(null)}></div>
                    <div
                        ref={actionMenuRef}
                        className="fixed bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 z-[70] w-48 animate-scale-in overflow-hidden text-left ring-1 ring-black/5 dark:ring-white/5"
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
                        <div className="bg-slate-50/50 dark:bg-slate-700/50 px-4 py-2 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-t border-slate-100 dark:border-slate-700 mt-1">관리</div>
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
                            <div className="border-t border-slate-100 dark:border-slate-700 mt-1">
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
                <div className="fixed inset-0 z-[100] flex justify-end">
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
                                <select value={supplierFilter} onChange={(e) => setSupplierFilter(e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                                    <option value="ALL">전체 보기</option>
                                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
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
