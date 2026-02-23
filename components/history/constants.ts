/**
 * TransactionHistory 테이블 컬럼 설정
 *
 * 컬럼 추가/수정/삭제 시 이 파일만 수정하면 됩니다.
 * 테이블 공통 스타일은 utils/designTokens.ts의 TABLE 토큰 사용.
 */

export type HistoryColumnId = 'checkbox' | 'date' | 'type' | 'items' | 'detail' | 'actions';

export interface HistoryColumnConfig {
    id: HistoryColumnId;
    label: string;
    /** Tailwind 너비 클래스 */
    width: string;
    /** 텍스트 정렬 */
    align?: 'left' | 'right' | 'center';
}

export const HISTORY_COLUMNS: HistoryColumnConfig[] = [
    { id: 'checkbox', label: '선택', width: 'w-12', align: 'center' },
    { id: 'date', label: '날짜', width: 'w-40' },
    { id: 'type', label: '구분', width: 'w-32' },
    { id: 'items', label: '품목 내역', width: 'w-auto' },
    { id: 'detail', label: '상세 정보', width: 'w-48' },
    { id: 'actions', label: '관리', width: 'w-28', align: 'center' },
];
