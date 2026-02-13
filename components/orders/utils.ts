/**
 * OrderManagement 유틸리티 함수
 */

import React from 'react';
import { AlertCircle } from 'lucide-react';
import { Transaction, TransactionType, Material, Supplier } from '../../types';
import { OrderStats, PieDataItem } from './types';
import { getSevenDaysAgo, getDaysDiff } from '../../utils';

// 공통 헬퍼에서 재export
export { naturalSort, getMaterialName, getMaterialSpec, getSupplierName } from '../../utils';

/**
 * File to Base64 conversion
 */
export const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

/**
 * Calculate order statistics - 공통 dateHelpers 사용
 */
export const calculateOrderStats = (transactions: Transaction[]): OrderStats => {
    const orders = transactions.filter(t => t.type === TransactionType.ORDER);
    const total = orders.length;
    const completed = orders.filter(t => t.status === 'COMPLETED').length;
    const pending = orders.filter(t => t.status === 'PENDING' || !t.status).length;
    const partial = orders.filter(t => t.status === 'PARTIAL').length;
    const cancelled = orders.filter(t => t.status === 'CANCELLED').length;

    // dateHelpers 사용
    const sevenDaysAgo = getSevenDaysAgo();
    const delayed = orders.filter(t =>
        (t.status === 'PENDING' || t.status === 'PARTIAL' || !t.status) &&
        new Date(t.date) < sevenDaysAgo
    ).length;

    const active = pending + partial;
    const validTotal = total - cancelled;
    const completionRate = validTotal > 0 ? Math.round((completed / validTotal) * 100) : 0;

    const pieData: PieDataItem[] = [
        { name: '완료', value: completed, color: '#10b981' },
        { name: '진행 중', value: active, color: '#3b82f6' },
        { name: '취소', value: cancelled, color: '#cbd5e1' }
    ].filter(d => d.value > 0);

    return { total, completed, pending, partial, cancelled, active, delayed, completionRate, pieData };
};

// getMaterialName, getMaterialSpec, getSupplierName은 ../../utils에서 재export됨

/**
 * Get day difference badge element - 공통 dateHelpers 사용
 */
export const getDayDiffBadge = (dateStr: string): React.ReactNode => {
    const days = getDaysDiff(dateStr);

    if (days === 0) {
        return React.createElement('span', {
            className: "text-[10px] bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded font-bold border border-blue-100 dark:border-blue-800 whitespace-nowrap"
        }, 'Today');
    }
    if (days > 7) {
        return React.createElement('span', {
            className: "text-[10px] bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-1.5 py-0.5 rounded font-bold border border-red-100 dark:border-red-800 flex items-center gap-0.5 whitespace-nowrap"
        }, [
            React.createElement(AlertCircle, { key: 'icon', size: 10 }),
            ` D+${days}`
        ]);
    }
    return React.createElement('span', {
        className: "text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-1.5 py-0.5 rounded font-bold border border-slate-200 dark:border-slate-600 whitespace-nowrap"
    }, `D+${days}`);
};

/**
 * Get status badge class
 */
export const getStatusBadgeClass = (status?: string): string => {
    switch (status) {
        case 'COMPLETED':
            return 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800';
        case 'PARTIAL':
            return 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-800';
        case 'CANCELLED':
            return 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-slate-600';
        case 'PENDING':
        default:
            return 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800';
    }
};

/**
 * Get status text
 */
export const getStatusText = (status?: string): string => {
    switch (status) {
        case 'COMPLETED':
            return '완료됨';
        case 'PARTIAL':
            return '입고 진행';
        case 'CANCELLED':
            return '취소됨';
        case 'PENDING':
        default:
            return '입고 대기';
    }
};

/**
 * Get status color class for border
 */
export const getStatusColorClass = (status?: string): string => {
    switch (status) {
        case 'COMPLETED':
            return 'border-emerald-400 dark:border-emerald-500';
        case 'PARTIAL':
            return 'border-orange-400 dark:border-orange-500';
        case 'CANCELLED':
            return 'border-slate-300 dark:border-slate-600';
        case 'PENDING':
        default:
            return 'border-blue-400 dark:border-blue-500';
    }
};
