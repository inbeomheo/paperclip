/**
 * InventoryPagination - 페이지네이션 컴포넌트
 */

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface InventoryPaginationProps {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    onPageChange: (page: number) => void;
    onItemsPerPageChange: (count: number) => void;
}

const InventoryPagination: React.FC<InventoryPaginationProps> = ({
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    onPageChange,
    onItemsPerPageChange,
}) => {
    const startItem = (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);

    return (
        <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between bg-white dark:bg-white/[0.04] lg:bg-slate-50/50 lg:dark:bg-white/[0.04] rounded-b-xl shrink-0 sticky bottom-0 lg:static z-10 shadow-t-sm lg:shadow-none">
            <div className="text-xs text-slate-500 dark:text-slate-400 hidden lg:flex items-center gap-4">
                <span>
                    총 <span className="font-bold text-slate-700 dark:text-slate-200">{totalItems}</span>개 중{' '}
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                        {startItem} - {endItem}
                    </span>{' '}
                    표시
                </span>
                <select
                    value={itemsPerPage}
                    onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
                    className="ml-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-100 text-xs rounded px-2 py-1 outline-none"
                >
                    <option value={10} className="bg-white dark:bg-slate-800 dark:text-slate-100">10개씩</option>
                    <option value={20} className="bg-white dark:bg-slate-800 dark:text-slate-100">20개씩</option>
                    <option value={50} className="bg-white dark:bg-slate-800 dark:text-slate-100">50개씩</option>
                    <option value={100} className="bg-white dark:bg-slate-800 dark:text-slate-100">100개씩</option>
                </select>
            </div>

            <div className="flex items-center justify-center gap-2 w-full lg:w-auto">
                <button
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.1] disabled:opacity-50"
                >
                    <ChevronLeft size={16} />
                </button>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100 px-3">
                    {currentPage} / {totalPages}
                </span>
                <button
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.1] disabled:opacity-50"
                >
                    <ChevronRight size={16} />
                </button>
            </div>
        </div>
    );
};

export default React.memo(InventoryPagination);
