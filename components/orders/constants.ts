/**
 * OrderManagement 테이블 컬럼 설정
 *
 * 컬럼 추가/수정/삭제 시 이 파일만 수정하면 됩니다.
 * 테이블 공통 스타일은 utils/designTokens.ts의 TABLE 토큰 사용.
 */

export type OrderColumnId = 'date' | 'supplier' | 'items' | 'memo' | 'actions';

export interface OrderColumnConfig {
    id: OrderColumnId;
    label: string;
    /** Tailwind 너비 클래스 (예: 'w-32', 'w-40', 'min-w-[200px]') */
    width: string;
    /** 텍스트 정렬 */
    align?: 'left' | 'right' | 'center';
    /** 모바일에서 숨김 여부 */
    hideOnMobile?: boolean;
}

export const ORDER_COLUMNS: OrderColumnConfig[] = [
    { id: 'date', label: '날짜 / 상태', width: 'w-32' },
    { id: 'supplier', label: '거래처', width: 'w-40' },
    { id: 'items', label: '발주 내역', width: 'min-w-[200px]' },
    { id: 'memo', label: '메모', width: '', hideOnMobile: true },
    { id: 'actions', label: '관리', width: 'w-40', align: 'right' },
];
