/**
 * dateHelpers.ts - 날짜 관련 유틸리티 함수
 * 여러 컴포넌트에서 반복되는 날짜 계산 로직 통합
 */

// =====================================
// 기준 날짜 계산
// =====================================

/**
 * 7일 전 날짜 반환
 */
export const getSevenDaysAgo = (): Date => {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return date;
};

/**
 * N일 전 날짜 반환
 */
export const getDaysAgo = (days: number): Date => {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date;
};

/**
 * 이번 달 시작일 반환
 */
export const getMonthStart = (): Date => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
};

/**
 * 이번 달 마지막일 반환
 */
export const getMonthEnd = (): Date => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + 1, 0);
};

/**
 * 이번 주 시작일 (월요일) 반환
 */
export const getWeekStart = (): Date => {
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1); // 일요일이면 지난주 월요일
    return new Date(now.setDate(diff));
};

/**
 * 오늘 시작 시각 (00:00:00)
 */
export const getTodayStart = (): Date => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
};

/**
 * 오늘 종료 시각 (23:59:59)
 */
export const getTodayEnd = (): Date => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
};


// =====================================
// 날짜 비교 및 차이 계산
// =====================================

/**
 * 두 날짜 사이의 일수 차이 계산
 * @param dateStr ISO 날짜 문자열 또는 Date 객체
 * @param referenceDate 기준 날짜 (기본: 현재)
 * @returns 일수 차이 (양수: 과거, 음수: 미래)
 */
export const getDaysDiff = (dateStr: string | Date, referenceDate: Date = new Date()): number => {
    const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
    const diffTime = referenceDate.getTime() - date.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
};

/**
 * 날짜가 특정 일수보다 오래되었는지 확인
 * @param dateStr ISO 날짜 문자열
 * @param days 기준 일수 (기본: 7)
 */
export const isDateDelayed = (dateStr: string, days: number = 7): boolean => {
    return getDaysDiff(dateStr) > days;
};

/**
 * 오늘 날짜인지 확인
 */
export const isToday = (dateStr: string | Date): boolean => {
    const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
    const today = new Date();
    return (
        date.getFullYear() === today.getFullYear() &&
        date.getMonth() === today.getMonth() &&
        date.getDate() === today.getDate()
    );
};

/**
 * 같은 날짜인지 비교
 */
export const isSameDay = (date1: string | Date, date2: string | Date): boolean => {
    const d1 = typeof date1 === 'string' ? new Date(date1) : date1;
    const d2 = typeof date2 === 'string' ? new Date(date2) : date2;
    return (
        d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getDate() === d2.getDate()
    );
};


// =====================================
// 포맷팅
// =====================================

/**
 * 날짜를 한국어 형식으로 포맷 (YYYY년 MM월 DD일)
 */
export const formatDateKorean = (dateStr: string | Date): string => {
    const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
    return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
};

/**
 * 날짜를 간략한 형식으로 포맷 (MM/DD)
 */
export const formatDateShort = (dateStr: string | Date): string => {
    const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
    return `${date.getMonth() + 1}/${date.getDate()}`;
};

/**
 * 날짜를 ISO 형식 (YYYY-MM-DD)으로 포맷
 */
export const formatDateISO = (date: Date): string => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

/**
 * 상대적 시간 표시 (n분 전, n시간 전, n일 전)
 */
export const formatRelativeTime = (dateStr: string | Date): string => {
    const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMinutes < 1) return '방금 전';
    if (diffMinutes < 60) return `${diffMinutes}분 전`;
    if (diffHours < 24) return `${diffHours}시간 전`;
    if (diffDays < 7) return `${diffDays}일 전`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}주 전`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)}개월 전`;
    return `${Math.floor(diffDays / 365)}년 전`;
};


// =====================================
// 지연 상태 배지
// =====================================

export interface DayDiffBadge {
    text: string;
    className: string;
    isDelayed: boolean;
}

/**
 * 일수 차이에 따른 배지 스타일 반환
 * @param dateStr 기준 날짜
 * @param warningDays 경고 표시 기준 일수 (기본: 3)
 * @param dangerDays 위험 표시 기준 일수 (기본: 7)
 */
export const getDayDiffBadge = (
    dateStr: string,
    warningDays: number = 3,
    dangerDays: number = 7
): DayDiffBadge => {
    const days = getDaysDiff(dateStr);

    if (days > dangerDays) {
        return {
            text: `+${days}일`,
            className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
            isDelayed: true
        };
    }

    if (days > warningDays) {
        return {
            text: `+${days}일`,
            className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
            isDelayed: true
        };
    }

    if (days === 0) {
        return {
            text: '오늘',
            className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
            isDelayed: false
        };
    }

    if (days < 0) {
        return {
            text: `${Math.abs(days)}일 후`,
            className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
            isDelayed: false
        };
    }

    return {
        text: `${days}일 전`,
        className: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
        isDelayed: false
    };
};
