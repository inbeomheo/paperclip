/**
 * InventoryGrid - 그리드 뷰 컴포넌트
 */

import React from 'react';
import { MapPin, Truck, MoreVertical, CheckSquare, Square, Package, StickyNote } from 'lucide-react';
import { Material, Supplier } from '../../types';
import { MaterialStats, MenuPosition } from './types';
import { getCategoryStyle } from './constants';
import SmartStatusBar from '../SmartStatusBar';

interface InventoryGridProps {
    materials: Material[];
    suppliers: Supplier[];
    materialStats: Record<string, MaterialStats>;
    selectedIds: Set<string>;
    searchTerm: string;
    onToggleSelection: (id: string) => void;
    onToggleActionMenu: (e: React.MouseEvent, id: string) => void;
    highlightMatch: (text: string, term: string) => React.ReactNode;
    getSupplierName: (id?: string) => string | null;
}

const InventoryGrid: React.FC<InventoryGridProps> = ({
    materials,
    suppliers,
    materialStats,
    selectedIds,
    searchTerm,
    onToggleSelection,
    onToggleActionMenu,
    highlightMatch,
    getSupplierName,
}) => {
    if (materials.length === 0) {
        return (
            <div className="col-span-full flex flex-col items-center justify-center py-20 text-center">
                <div className="bg-slate-50 dark:bg-white/[0.04] p-6 rounded-full mb-4 shadow-sm">
                    <Package size={48} className="text-slate-300 dark:text-slate-500" strokeWidth={1} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">
                    데이터가 없습니다
                </h3>
                <p className="text-slate-500 dark:text-slate-400 font-medium">
                    검색 조건에 맞는 자재를 찾을 수 없습니다.
                </p>
            </div>
        );
    }

    return (
        <>
            {materials.map(item => {
                const maxStock = item.maxStockLevel || 0;
                const minStock = item.minStockLevel || 0;
                const stats = materialStats[item.id] || {
                    totalOrdered: 0,
                    totalIn: 0,
                    totalOut: 0,
                    totalReturn: 0,
                    pendingOrder: 0,
                };
                const isCritical = item.quantity > 0 && item.quantity <= minStock;
                const isSelected = selectedIds.has(item.id);

                return (
                    <div
                        key={item.id}
                        className={`bg-white dark:bg-white/[0.04] rounded-[20px] shadow-sm border overflow-hidden flex flex-col transition-all hover:shadow-lg hover:-translate-y-1 ${
                            isCritical
                                ? 'border-rose-200 dark:border-rose-700'
                                : 'border-slate-200/60 dark:border-white/[0.3]'
                        } ${isSelected ? 'ring-2 ring-brand-500' : ''}`}
                        onClick={() => onToggleSelection(item.id)}
                        onContextMenu={(e) => {
                            e.preventDefault();
                            onToggleActionMenu(e, item.id);
                        }}
                    >
                        <div
                            className={`p-4 border-b flex justify-between items-start ${
                                isCritical
                                    ? 'bg-rose-50/30 dark:bg-rose-900/20 border-rose-200 dark:border-rose-700'
                                    : 'bg-slate-50/50 dark:bg-white/[0.04] border-slate-200 dark:border-white/[0.3]'
                            }`}
                        >
                            <div className="flex-1 min-w-0 pr-2">
                                <div className="flex items-center gap-2 mb-1">
                                    <span
                                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getCategoryStyle(
                                            item.category
                                        )}`}
                                    >
                                        {item.category}
                                    </span>
                                    {item.location && (
                                        <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-0.5">
                                            <MapPin size={10} /> {item.location}
                                        </span>
                                    )}
                                </div>
                                <h3
                                    className={`font-bold leading-tight ${
                                        isCritical
                                            ? 'text-rose-700 dark:text-rose-400'
                                            : 'text-slate-800 dark:text-slate-100'
                                    }`}
                                >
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
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onToggleSelection(item.id);
                                    }}
                                    className={`p-1.5 rounded-lg ${
                                        isSelected
                                            ? 'text-brand-600 dark:text-brand-400'
                                            : 'text-slate-300 dark:text-slate-500 hover:text-slate-500 dark:hover:text-slate-300'
                                    }`}
                                >
                                    {isSelected ? <CheckSquare size={18} /> : <Square size={18} />}
                                </button>
                                <button
                                    onClick={(e) => onToggleActionMenu(e, item.id)}
                                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.1] text-slate-400 dark:text-slate-500"
                                >
                                    <MoreVertical size={18} />
                                </button>
                            </div>
                        </div>
                        <div className="p-4">
                            <SmartStatusBar
                                current={item.quantity}
                                max={maxStock}
                                min={minStock}
                                stats={stats}
                                unit={item.unit}
                            />
                            <div className="flex justify-between mt-2 text-xs items-center pt-2 border-t border-slate-100 dark:border-white/[0.3]">
                                <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1">
                                    <Truck size={12} /> {getSupplierName(item.defaultSupplierId) || '거래처 미지정'}
                                </span>
                            </div>
                        </div>
                    </div>
                );
            })}
        </>
    );
};

export default React.memo(InventoryGrid);
