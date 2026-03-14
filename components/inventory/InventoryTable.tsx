/**
 * InventoryTable — DataTable 기반 자재현황 테이블 뷰
 * InventoryList.tsx에서 분리됨
 */

import React, { useMemo } from 'react';
import { Material, MaterialCategory, Supplier } from '../../types';
import { CheckSquare, Square, MinusSquare, MapPin, Edit2, StickyNote, Filter, AlertCircle, ArrowDownAZ, ArrowUpAZ, ArrowDownWideNarrow, ArrowUpNarrowWide } from 'lucide-react';
import SmartStatusBar from '../SmartStatusBar';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { DataTable } from '../ui/data-table';
import { SELECT } from '../../utils';
import { getCategoryStyle } from './constants';
import type { MaterialStats, MenuPosition } from './types';

export interface InventoryTableProps {
    data: Material[];
    materialStats: Record<string, MaterialStats>;
    suppliers: Supplier[];
    selectedIds: Set<string>;
    filteredMaterialsLength: number;
    toggleSelection: (id: string) => void;
    toggleSelectAll: () => void;
    columnVisibility: Record<string, boolean>;
    columnSizing: Record<string, number>;
    onColumnSizingChange: (sizing: Record<string, number>) => void;
    handleSort: (key: string, e?: React.MouseEvent) => void;
    getSortDirection: (key: string) => 'asc' | 'desc' | false;
    getSortIndex: (key: string) => number | null;
    editingId: string | null;
    editForm: any;
    handleEditChange: (field: string, value: any) => void;
    saveEditing: (id: string) => void;
    cancelEditing: () => void;
    activeHeaderMenu: string | null;
    setActiveHeaderMenu: React.Dispatch<React.SetStateAction<string | null>>;
    headerMenuRef: React.RefObject<HTMLDivElement | null>;
    categoryFilters: string[];
    setCategoryFilters: (filters: string[]) => void;
    toggleCategoryFilter: (cat: string) => void;
    stockStatusFilter: string;
    setStockStatusFilter: (filter: string) => void;
    supplierFilter: string;
    setSupplierFilter: (filter: string) => void;
    nameSearch: string;
    specSearch: string;
    highlightMatch: (text: string, ...terms: string[]) => React.ReactNode;
    getSupplierName: (id?: string) => string | null | undefined;
    activeActionMenuId: string | null;
    toggleActionMenu: (e: React.MouseEvent, id: string) => void;
    isTableFocused: boolean;
    focusedIndex: number;
    isSplitViewEnabled: boolean;
    detailMaterialId: string | null;
    setDetailMaterialId: (id: string | null) => void;
    onViewHistory?: (material: Material) => void;
    setMenuPosition: (pos: MenuPosition | null) => void;
    setActiveActionMenuId: (id: string | null) => void;
    rowRef: (index: number, el: HTMLTableRowElement | null) => void;
}

const InventoryTable: React.FC<InventoryTableProps> = ({
    data, materialStats, suppliers,
    selectedIds, filteredMaterialsLength, toggleSelection, toggleSelectAll,
    columnVisibility, columnSizing, onColumnSizingChange,
    handleSort, getSortDirection, getSortIndex,
    editingId, editForm, handleEditChange, saveEditing, cancelEditing,
    activeHeaderMenu, setActiveHeaderMenu, headerMenuRef,
    categoryFilters, setCategoryFilters, toggleCategoryFilter,
    stockStatusFilter, setStockStatusFilter,
    supplierFilter, setSupplierFilter,
    nameSearch, specSearch, highlightMatch, getSupplierName,
    activeActionMenuId, toggleActionMenu,
    isTableFocused, focusedIndex, isSplitViewEnabled, detailMaterialId, setDetailMaterialId,
    onViewHistory, setMenuPosition, setActiveActionMenuId, rowRef,
}) => {
    const columnHelper = createColumnHelper<Material>();

    const columns = useMemo<ColumnDef<Material, any>[]>(() => [
        // 선택 체크박스 (리사이즈 비활성)
        columnHelper.display({
            id: 'checkbox',
            enableResizing: false,
            header: () => {
                const isAllSelected = selectedIds.size > 0 && selectedIds.size === filteredMaterialsLength;
                const isIndeterminate = selectedIds.size > 0 && selectedIds.size < filteredMaterialsLength;
                return (
                    <button
                        onClick={toggleSelectAll}
                        aria-label={isAllSelected ? '전체 선택 해제' : '전체 선택'}
                        className="text-slate-400 dark:text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                    >
                        {isAllSelected
                            ? <CheckSquare size={18} className="text-brand-600 dark:text-brand-400" />
                            : isIndeterminate
                                ? <MinusSquare size={18} className="text-brand-600 dark:text-brand-400" />
                                : <Square size={18} />}
                    </button>
                );
            },
            size: 48,
            cell: ({ row }) => {
                const isSelected = selectedIds.has(row.original.id);
                return (
                    <div className="text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <button
                            onClick={() => toggleSelection(row.original.id)}
                            aria-label={`${row.original.name} 선택`}
                            className="text-slate-400 dark:text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                        >
                            {isSelected ? <CheckSquare size={18} className="text-brand-600 dark:text-brand-400" /> : <Square size={18} />}
                        </button>
                    </div>
                );
            },
        }),
        // 품목 정보
        columnHelper.display({
            id: 'item',
            header: () => (
                <button onClick={(e) => handleSort('name', e)} className={`flex items-center gap-2 hover:text-brand-600 dark:hover:text-brand-400 ${getSortDirection('name') ? 'text-brand-600 dark:text-brand-400' : ''}`}>
                    품목 정보 (비고)
                    {getSortDirection('name') && (getSortDirection('name') === 'asc' ? <ArrowDownAZ size={14} /> : <ArrowUpAZ size={14} />)}
                    {getSortIndex('name') && <span className="ml-1 text-[10px] bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 px-1 rounded">{getSortIndex('name')}</span>}
                </button>
            ),
            size: columnSizing.item || 280,
            cell: ({ row }) => {
                const item = row.original;
                const isEditing = editingId === item.id;
                const isCritical = item.quantity > 0 && item.quantity <= (item.minStockLevel || 0);

                if (isEditing) {
                    return (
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
                    );
                }

                return (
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
                            <div className="text-[10px] text-slate-400 dark:text-slate-300 italic bg-slate-50 dark:bg-slate-700/50 px-1.5 py-0.5 rounded border border-slate-200/60 dark:border-slate-600 w-fit max-w-[200px] truncate flex items-center gap-1">
                                <StickyNote size={8} /> {highlightMatch(item.note, nameSearch, specSearch)}
                            </div>
                        )}
                    </div>
                );
            },
        }),
        // 카테고리 (리사이즈 비활성)
        columnHelper.display({
            id: 'category',
            enableResizing: false,
            header: () => (
                <div className="flex items-center gap-2">
                    <button onClick={(e) => handleSort('category', e)} className={`flex items-center gap-1 hover:text-brand-600 dark:hover:text-brand-400 ${getSortDirection('category') ? 'text-brand-600 dark:text-brand-400' : ''}`}>
                        카테고리
                        {getSortDirection('category') && (getSortDirection('category') === 'asc' ? <ArrowDownAZ size={14} /> : <ArrowUpAZ size={14} />)}
                        {getSortIndex('category') && <span className="ml-1 text-[10px] bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 px-1 rounded">{getSortIndex('category')}</span>}
                    </button>
                    <button onClick={() => setActiveHeaderMenu(prev => prev === 'category' ? null : 'category')} className={`hover:text-brand-600 dark:hover:text-brand-400 ${!categoryFilters.includes('ALL') ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400 dark:text-slate-500'}`}>
                        <Filter size={12} className={!categoryFilters.includes('ALL') ? 'fill-current' : ''} />
                    </button>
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
                </div>
            ),
            size: columnSizing.category || 120,
            cell: ({ row }) => {
                const item = row.original;
                const isEditing = editingId === item.id;

                if (isEditing) {
                    return (
                        <select
                            value={editForm.category}
                            onChange={(e) => handleEditChange('category', e.target.value)}
                            className={`w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-brand-500 ${SELECT.base}`}
                        >
                            {Object.values(MaterialCategory).map(cat => (
                                <option key={cat} value={cat} className={SELECT.option}>{cat}</option>
                            ))}
                        </select>
                    );
                }
                return (
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold ${getCategoryStyle(item.category)}`}>
                        {item.category}
                    </span>
                );
            },
        }),
        // 진행 현황
        columnHelper.display({
            id: 'stock',
            header: () => (
                <div className="flex items-center justify-end gap-3">
                    <button onClick={() => setActiveHeaderMenu(prev => prev === 'status' ? null : 'status')} className={`flex items-center gap-1 hover:text-brand-600 dark:hover:text-brand-400 ${stockStatusFilter !== 'ALL' ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400 dark:text-slate-500'}`}>
                        <Filter size={12} className={stockStatusFilter !== 'ALL' ? 'fill-current' : ''} />
                    </button>
                    <button onClick={(e) => handleSort('stock', e)} className={`flex items-center gap-2 hover:text-brand-600 dark:hover:text-brand-400 ${getSortDirection('stock') ? 'text-brand-600 dark:text-brand-400' : ''}`}>
                        진행 현황 (사용/재고/입고대기)
                        {getSortDirection('stock') && (getSortDirection('stock') === 'asc' ? <ArrowUpNarrowWide size={14} /> : <ArrowDownWideNarrow size={14} />)}
                        {getSortIndex('stock') && <span className="ml-1 text-[10px] bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 px-1 rounded">{getSortIndex('stock')}</span>}
                    </button>
                    {activeHeaderMenu === 'status' && (
                        <div ref={headerMenuRef} className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-float border border-slate-200/60 dark:border-slate-700 z-50 animate-scale-in overflow-hidden">
                            <div className="px-4 py-2 bg-slate-50 dark:bg-slate-700/50 text-[10px] font-bold text-slate-400 dark:text-slate-300 uppercase tracking-wider border-b border-slate-200/60 dark:border-slate-700">재고 상태 필터</div>
                            <button onClick={() => { setStockStatusFilter('ALL'); setActiveHeaderMenu(null); }} className={`w-full text-left px-4 py-2.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 ${stockStatusFilter === 'ALL' ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/30' : 'text-slate-600 dark:text-slate-300'}`}>전체 보기</button>
                            <button onClick={() => { setStockStatusFilter('CRITICAL'); setActiveHeaderMenu(null); }} className={`w-full text-left px-4 py-2.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 ${stockStatusFilter === 'CRITICAL' ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/30' : 'text-slate-600 dark:text-slate-300'}`}><div className="w-2 h-2 rounded-full bg-rose-500"></div> 재고 부족 (위험)</button>
                            <button onClick={() => { setStockStatusFilter('ORDER_NEEDED'); setActiveHeaderMenu(null); }} className={`w-full text-left px-4 py-2.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 ${stockStatusFilter === 'ORDER_NEEDED' ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30' : 'text-slate-600 dark:text-slate-300'}`}><div className="w-2 h-2 rounded-full bg-amber-500"></div> 발주 필요 (부족)</button>
                            <button onClick={() => { setStockStatusFilter('WAITING'); setActiveHeaderMenu(null); }} className={`w-full text-left px-4 py-2.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 ${stockStatusFilter === 'WAITING' ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30' : 'text-slate-600 dark:text-slate-300'}`}><div className="w-2 h-2 rounded-full bg-blue-500"></div> 입고 대기 중</button>
                        </div>
                    )}
                </div>
            ),
            size: columnSizing.stock || 320,
            cell: ({ row }) => {
                const item = row.original;
                const isEditing = editingId === item.id;
                const stats = materialStats[item.id] || { totalOrdered: 0, totalIn: 0, totalOut: 0, totalReturn: 0, pendingOrder: 0 };

                if (isEditing) {
                    return (
                        <div className="flex gap-2 justify-end" onClick={(e) => e.stopPropagation()}>
                            <input type="number" value={editForm.quantity} onChange={(e) => handleEditChange('quantity', parseInt(e.target.value) || 0)} onWheel={(e) => e.currentTarget.blur()} className="w-16 border border-slate-300 dark:border-slate-600 rounded px-1 py-1 text-right text-sm font-bold bg-white dark:bg-slate-700 dark:text-slate-100" />
                        </div>
                    );
                }
                return (
                    <div className="text-right pr-4">
                        <SmartStatusBar current={item.quantity} max={item.maxStockLevel || 0} min={item.minStockLevel || 0} stats={stats} unit={item.unit} />
                    </div>
                );
            },
        }),
        // 보관 위치 (리사이즈 비활성)
        columnHelper.display({
            id: 'location',
            enableResizing: false,
            header: '보관 위치',
            size: columnSizing.location || 140,
            cell: ({ row }) => {
                const item = row.original;
                const isEditing = editingId === item.id;

                if (isEditing) {
                    return <input type="text" value={editForm.location || ''} onChange={(e) => handleEditChange('location', e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-xs bg-white dark:bg-slate-700 dark:text-slate-100" />;
                }
                return item.location
                    ? <span className="flex items-center gap-1 text-sm text-slate-600 dark:text-slate-300"><MapPin size={12} className="text-slate-400 dark:text-slate-500" /> {item.location}</span>
                    : <span className="text-slate-300 dark:text-slate-500">-</span>;
            },
        }),
        // 거래처 (리사이즈 비활성)
        columnHelper.display({
            id: 'supplier',
            enableResizing: false,
            header: () => (
                <div>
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
                </div>
            ),
            size: columnSizing.supplier || 140,
            cell: ({ row }) => {
                const item = row.original;
                const isEditing = editingId === item.id;

                if (isEditing) {
                    return (
                        <select value={editForm.defaultSupplierId || ''} onChange={(e) => handleEditChange('defaultSupplierId', e.target.value)} className={`w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-xs ${SELECT.base}`}>
                            <option value="" className={SELECT.option}>미지정</option>
                            {suppliers.map(s => <option key={s.id} value={s.id} className={SELECT.option}>{s.name}</option>)}
                        </select>
                    );
                }
                return (
                    <span className="text-sm text-slate-600 dark:text-slate-300">
                        {getSupplierName(item.defaultSupplierId) || <span className="text-slate-300 dark:text-slate-500">-</span>}
                    </span>
                );
            },
        }),
        // 관리 컬럼 제거 — 우클릭 컨텍스트 메뉴로 대체
        // 인라인 편집 저장/취소는 Enter/Escape 키보드로 처리
    ], [
        columnHelper, selectedIds, filteredMaterialsLength, columnSizing,
        editingId, editForm, activeHeaderMenu, activeActionMenuId,
        categoryFilters, stockStatusFilter, supplierFilter, materialStats, suppliers,
        nameSearch, specSearch, isTableFocused, focusedIndex,
        toggleSelectAll, toggleSelection, handleSort, getSortDirection, getSortIndex,
        handleEditChange,
        setActiveHeaderMenu, setCategoryFilters, toggleCategoryFilter,
        setStockStatusFilter, setSupplierFilter,
        highlightMatch, getSupplierName,
    ]);

    return (
        <DataTable
            data={data}
            columns={columns}
            getRowId={(m) => m.id}
            enableColumnVisibility
            columnVisibility={columnVisibility}
            enablePagination
            initialPageSize={20}
            enableSorting
            enableColumnResize
            storageKey="inventory"
            columnSizing={columnSizing}
            onColumnSizingChange={onColumnSizingChange}
            tableFixed
            tableClassName="flex-1"
            className="overflow-visible border-0 shadow-none rounded-none bg-transparent dark:bg-transparent"
            rowRef={rowRef}
            onRowClick={(item) => {
                if (editingId === item.id) return;
                if (isSplitViewEnabled) {
                    setDetailMaterialId(item.id);
                } else {
                    onViewHistory && onViewHistory(item);
                }
            }}
            onRowDoubleClick={(item) => onViewHistory && onViewHistory(item)}
            onRowContextMenu={(e, item) => {
                e.preventDefault();
                e.stopPropagation();
                const scrollY = window.scrollY || document.documentElement.scrollTop;
                setMenuPosition({ top: e.clientY + scrollY, right: document.documentElement.clientWidth - e.clientX });
                setActiveActionMenuId(item.id);
            }}
            rowClassName={(item, index) => {
                const isSelected = selectedIds.has(item.id);
                const isCritical = item.quantity > 0 && item.quantity <= (item.minStockLevel || 0);
                const isFocused = isTableFocused && focusedIndex === index;
                const isDetailSelected = detailMaterialId === item.id;
                return [
                    isSelected && 'bg-brand-50/50 dark:bg-brand-500/25',
                    isCritical && 'bg-red-50/30 dark:bg-red-900/20',
                    isFocused && 'ring-2 ring-inset ring-brand-500 bg-brand-50 dark:bg-brand-500/30',
                    isDetailSelected && isSplitViewEnabled && 'bg-brand-100 dark:bg-brand-500/35 ring-2 ring-brand-400',
                ].filter(Boolean).join(' ');
            }}
            emptyTitle="데이터가 없습니다"
            emptyDescription="검색 조건에 맞는 자재를 찾을 수 없습니다."
            emptyIcon={Package}
        />
    );
};

// Package icon needed for empty state
import { Package } from 'lucide-react';

export default InventoryTable;
