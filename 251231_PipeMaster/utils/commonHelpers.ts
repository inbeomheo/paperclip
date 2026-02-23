/**
 * commonHelpers.ts - 공통 유틸리티 함수
 * 여러 컴포넌트에서 재사용되는 헬퍼 함수들
 */

import { Material, Supplier } from '../types';

// =====================================
// 정렬 유틸리티
// =====================================

/**
 * 한국어 및 숫자를 자연스럽게 정렬하는 비교 함수
 * 예: "A1", "A2", "A10" → 올바른 순서로 정렬
 */
export const naturalSort = new Intl.Collator('ko', {
    numeric: true,
    sensitivity: 'base'
}).compare;


// =====================================
// 조회 헬퍼
// =====================================

/**
 * 자재 ID로 자재명 조회
 */
export const getMaterialName = (id: string, materials: Material[]): string => {
    return materials.find(m => m.id === id)?.name || 'Unknown';
};

/**
 * 자재 ID로 규격 조회
 */
export const getMaterialSpec = (id: string, materials: Material[]): string => {
    return materials.find(m => m.id === id)?.spec || '';
};

/**
 * 자재 ID로 자재명과 규격을 함께 조회
 */
export const getMaterialInfo = (id: string, materials: Material[]): { name: string; spec: string; unit: string } => {
    const material = materials.find(m => m.id === id);
    return {
        name: material?.name || 'Unknown',
        spec: material?.spec || '',
        unit: material?.unit || '',
    };
};

/**
 * 거래처 ID로 거래처명 조회
 */
export const getSupplierName = (id: string | undefined, suppliers: Supplier[]): string | null => {
    if (!id) return null;
    return suppliers.find(s => s.id === id)?.name || null;
};


// =====================================
// 재고 상태 계산
// =====================================

export interface StockStatusResult {
    label: string;
    color: string;
    bg: string;
    priority: number; // 정렬용: 낮을수록 위험
}

/**
 * 자재의 재고 상태 계산
 * @param material 자재 정보
 * @param pendingQty 대기 중인 발주 수량
 */
export const getStockStatus = (material: Material, pendingQty: number = 0): StockStatusResult => {
    const { quantity, minStockLevel, maxStockLevel } = material;

    // 품절: 재고가 0 이하
    if (quantity <= 0) {
        return {
            label: '품절',
            color: 'text-red-600',
            bg: 'bg-red-600',
            priority: 0
        };
    }

    // 부족 상태: 현재 재고가 최소 재고 이하
    if (minStockLevel > 0 && quantity <= minStockLevel) {
        return {
            label: '부족',
            color: 'text-red-500',
            bg: 'bg-red-500',
            priority: 1
        };
    }

    // 발주 대기: 대기 중인 발주가 있음
    if (pendingQty > 0) {
        return {
            label: '입고대기',
            color: 'text-blue-500',
            bg: 'bg-blue-500',
            priority: 2
        };
    }

    // 충분: 최대 재고에 도달
    if (maxStockLevel > 0 && quantity >= maxStockLevel) {
        return {
            label: '충분',
            color: 'text-emerald-500',
            bg: 'bg-emerald-500',
            priority: 4
        };
    }

    // 정상
    return {
        label: '정상',
        color: 'text-slate-400',
        bg: 'bg-slate-400',
        priority: 3
    };
};


// =====================================
// 포맷팅 유틸리티
// =====================================

/**
 * 숫자를 천 단위 구분자와 함께 포맷
 */
export const formatNumber = (num: number): string => {
    return new Intl.NumberFormat('ko-KR').format(num);
};

/**
 * 퍼센트 계산 및 포맷
 */
export const formatPercent = (value: number, total: number, decimals: number = 1): string => {
    if (total === 0) return '0%';
    return `${((value / total) * 100).toFixed(decimals)}%`;
};


// =====================================
// 검색 유틸리티
// =====================================

/**
 * 검색어 하이라이트를 위한 텍스트 분할
 * @param text 원본 텍스트
 * @param term 검색어
 * @returns 분할된 텍스트 배열 (하이라이트할 부분은 match 속성이 true)
 */
export const splitBySearchTerm = (text: string, term: string): { text: string; match: boolean }[] => {
    if (!term.trim()) {
        return [{ text, match: false }];
    }

    const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escapedTerm})`, 'gi');
    const parts = text.split(regex);

    return parts.map(part => ({
        text: part,
        match: part.toLowerCase() === term.toLowerCase()
    }));
};
