import React from 'react';
import { TransactionType } from '../../types';
import { ArrowDownLeft, ArrowUpRight, ShoppingCart, History, ArrowRightLeft, RotateCcw } from 'lucide-react';

export const formatDate = (dateStr: string): string => {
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

export const formatTime = (dateStr: string): string => {
    return new Date(dateStr).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
};

// 영문 enum 키("ORDER","INBOUND"...)를 enum 값("발주","입고"...)으로 정규화
const enumKeyMap: Record<string, TransactionType> = {
    INBOUND: TransactionType.INBOUND,
    OUTBOUND: TransactionType.OUTBOUND,
    ORDER: TransactionType.ORDER,
    TRANSFER: TransactionType.TRANSFER,
    RETURN: TransactionType.RETURN,
};

export const normalizeType = (type: string): TransactionType => {
    if (Object.values(TransactionType).includes(type as TransactionType)) return type as TransactionType;
    return enumKeyMap[type] ?? (type as TransactionType);
};

export const getTypeColor = (type: TransactionType | string): string => {
    const t = normalizeType(type as string);
    switch (t) {
        case TransactionType.INBOUND: return 'text-green-600 bg-green-50 border-green-200 dark:text-green-400 dark:bg-green-900/20 dark:border-green-700';
        case TransactionType.OUTBOUND: return 'text-orange-600 bg-orange-50 border-orange-200 dark:text-orange-400 dark:bg-orange-900/20 dark:border-orange-700';
        case TransactionType.ORDER: return 'text-blue-600 bg-blue-50 border-blue-200 dark:text-blue-400 dark:bg-blue-900/20 dark:border-blue-700';
        case TransactionType.TRANSFER: return 'text-purple-600 bg-purple-50 border-purple-200 dark:text-purple-400 dark:bg-purple-900/20 dark:border-purple-700';
        case TransactionType.RETURN: return 'text-cyan-600 bg-cyan-50 border-cyan-200 dark:text-cyan-400 dark:bg-cyan-900/20 dark:border-cyan-700';
        default: return 'text-slate-600 bg-slate-50 border-slate-200 dark:text-slate-300 dark:bg-slate-700/50 dark:border-slate-600';
    }
};

export const getTypeLabel = (type: TransactionType | string): string => {
    const t = normalizeType(type as string);
    switch (t) {
        case TransactionType.INBOUND: return '입고';
        case TransactionType.OUTBOUND: return '출고';
        case TransactionType.ORDER: return '발주';
        case TransactionType.TRANSFER: return '이동';
        case TransactionType.RETURN: return '반납';
        default: return String(type);
    }
};

export const getTypeIcon = (type: TransactionType | string): React.ReactElement => {
    const t = normalizeType(type as string);
    switch (t) {
        case TransactionType.INBOUND: return React.createElement(ArrowUpRight, { size: 14 });
        case TransactionType.OUTBOUND: return React.createElement(ArrowDownLeft, { size: 14 });
        case TransactionType.ORDER: return React.createElement(ShoppingCart, { size: 14 });
        case TransactionType.TRANSFER: return React.createElement(ArrowRightLeft, { size: 14 });
        case TransactionType.RETURN: return React.createElement(RotateCcw, { size: 14 });
        default: return React.createElement(History, { size: 14 });
    }
};
