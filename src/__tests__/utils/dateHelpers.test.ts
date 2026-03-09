import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  getSevenDaysAgo,
  getDaysAgo,
  getMonthStart,
  getMonthEnd,
  getWeekStart,
  getTodayStart,
  getTodayEnd,
  getDaysDiff,
  isDateDelayed,
  isToday,
  isSameDay,
  formatDateKorean,
  formatDateShort,
  formatDateISO,
  formatRelativeTime,
  getDayDiffBadge,
} from '@/utils/dateHelpers';

describe('dateHelpers', () => {
  beforeEach(() => {
    // 2025-06-15 12:30:45 (일요일)로 날짜 고정
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2025, 5, 15, 12, 30, 45));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // ===============================
  // 기준 날짜 계산 (7개)
  // ===============================

  describe('getSevenDaysAgo', () => {
    it('7일 전 날짜를 반환해야 함', () => {
      const result = getSevenDaysAgo();
      expect(result.getDate()).toBe(8);
      expect(result.getMonth()).toBe(5); // 6월
      expect(result.getFullYear()).toBe(2025);
    });
  });

  describe('getDaysAgo', () => {
    it('N일 전 날짜를 반환해야 함', () => {
      const result = getDaysAgo(3);
      expect(result.getDate()).toBe(12);
      expect(result.getMonth()).toBe(5);
    });

    it('0일 전이면 오늘을 반환해야 함', () => {
      const result = getDaysAgo(0);
      expect(result.getDate()).toBe(15);
    });

    it('월을 넘어가는 경우 올바르게 계산해야 함', () => {
      const result = getDaysAgo(20); // 6월 15일 - 20일 = 5월 26일
      expect(result.getMonth()).toBe(4); // 5월
      expect(result.getDate()).toBe(26);
    });

    it('연말/연초를 넘어가는 경우 올바르게 계산해야 함', () => {
      // 2025-01-05 00:00:00로 재설정
      vi.setSystemTime(new Date(2025, 0, 5, 0, 0, 0));
      const result = getDaysAgo(10); // 1월 5일 - 10일 = 12월 26일
      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(11); // 12월
      expect(result.getDate()).toBe(26);
    });
  });

  describe('getMonthStart', () => {
    it('이번 달 1일을 반환해야 함', () => {
      const result = getMonthStart();
      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(5);
      expect(result.getDate()).toBe(1);
    });

    it('1월일 때도 올바르게 반환해야 함', () => {
      vi.setSystemTime(new Date(2025, 0, 15));
      const result = getMonthStart();
      expect(result.getMonth()).toBe(0);
      expect(result.getDate()).toBe(1);
    });
  });

  describe('getMonthEnd', () => {
    it('이번 달 마지막일을 반환해야 함', () => {
      const result = getMonthEnd();
      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(5);
      expect(result.getDate()).toBe(30); // 6월은 30일까지
    });

    it('2월 (윤년 아닌 해)의 마지막일을 반환해야 함', () => {
      vi.setSystemTime(new Date(2025, 1, 10)); // 2025년 2월
      const result = getMonthEnd();
      expect(result.getDate()).toBe(28);
    });

    it('2월 (윤년)의 마지막일을 반환해야 함', () => {
      vi.setSystemTime(new Date(2024, 1, 10)); // 2024년 2월 (윤년)
      const result = getMonthEnd();
      expect(result.getDate()).toBe(29);
    });

    it('12월의 마지막일을 반환해야 함', () => {
      vi.setSystemTime(new Date(2025, 11, 10)); // 12월
      const result = getMonthEnd();
      expect(result.getDate()).toBe(31);
    });
  });

  describe('getWeekStart', () => {
    it('일요일일 때 지난주 월요일을 반환해야 함', () => {
      // 2025-06-15은 일요일
      const result = getWeekStart();
      expect(result.getDate()).toBe(9); // 지난주 월요일 = 6월 9일
    });

    it('월요일일 때 오늘을 반환해야 함', () => {
      vi.setSystemTime(new Date(2025, 5, 16, 12, 0, 0)); // 월요일
      const result = getWeekStart();
      expect(result.getDate()).toBe(16);
    });

    it('수요일일 때 이번 주 월요일을 반환해야 함', () => {
      vi.setSystemTime(new Date(2025, 5, 18, 12, 0, 0)); // 수요일
      const result = getWeekStart();
      expect(result.getDate()).toBe(16);
    });

    it('토요일일 때 이번 주 월요일을 반환해야 함', () => {
      vi.setSystemTime(new Date(2025, 5, 21, 12, 0, 0)); // 토요일
      const result = getWeekStart();
      expect(result.getDate()).toBe(16);
    });
  });

  describe('getTodayStart', () => {
    it('오늘 00:00:00을 반환해야 함', () => {
      const result = getTodayStart();
      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(5);
      expect(result.getDate()).toBe(15);
      expect(result.getHours()).toBe(0);
      expect(result.getMinutes()).toBe(0);
      expect(result.getSeconds()).toBe(0);
    });
  });

  describe('getTodayEnd', () => {
    it('오늘 23:59:59를 반환해야 함', () => {
      const result = getTodayEnd();
      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(5);
      expect(result.getDate()).toBe(15);
      expect(result.getHours()).toBe(23);
      expect(result.getMinutes()).toBe(59);
      expect(result.getSeconds()).toBe(59);
    });
  });

  // ===============================
  // 날짜 비교 및 차이 계산 (4개)
  // ===============================

  describe('getDaysDiff', () => {
    it('과거 날짜는 양수를 반환해야 함', () => {
      const result = getDaysDiff('2025-06-10');
      expect(result).toBe(5);
    });

    it('미래 날짜는 음수를 반환해야 함', () => {
      const result = getDaysDiff('2025-06-20');
      expect(result).toBe(-5);
    });

    it('오늘이면 0을 반환해야 함', () => {
      const result = getDaysDiff('2025-06-15');
      expect(result).toBe(0);
    });

    it('Date 객체도 받을 수 있어야 함', () => {
      const pastDate = new Date(2025, 5, 10);
      const result = getDaysDiff(pastDate);
      expect(result).toBe(5);
    });

    it('referenceDate를 지정할 수 있어야 함', () => {
      const ref = new Date(2025, 5, 20, 12, 0, 0);
      const target = new Date(2025, 5, 15, 12, 0, 0);
      const result = getDaysDiff(target, ref);
      expect(result).toBe(5);
    });
  });

  describe('isDateDelayed', () => {
    it('기본 7일 초과 시 true를 반환해야 함', () => {
      expect(isDateDelayed('2025-06-01')).toBe(true); // 14일 전
    });

    it('기본 7일 이하 시 false를 반환해야 함', () => {
      expect(isDateDelayed('2025-06-10')).toBe(false); // 5일 전
    });

    it('커스텀 기준 일수를 적용할 수 있어야 함', () => {
      expect(isDateDelayed('2025-06-12', 2)).toBe(true); // 3일 전, 기준 2일
      expect(isDateDelayed('2025-06-12', 5)).toBe(false); // 3일 전, 기준 5일
    });

    it('미래 날짜는 false를 반환해야 함', () => {
      expect(isDateDelayed('2025-06-20')).toBe(false);
    });
  });

  describe('isToday', () => {
    it('오늘 날짜 문자열이면 true를 반환해야 함', () => {
      expect(isToday('2025-06-15')).toBe(true);
    });

    it('오늘 Date 객체이면 true를 반환해야 함', () => {
      expect(isToday(new Date(2025, 5, 15, 23, 59, 59))).toBe(true);
    });

    it('자정 직전도 오늘이어야 함', () => {
      expect(isToday(new Date(2025, 5, 15, 0, 0, 0))).toBe(true);
    });

    it('어제는 false를 반환해야 함', () => {
      expect(isToday('2025-06-14')).toBe(false);
    });

    it('내일은 false를 반환해야 함', () => {
      expect(isToday('2025-06-16')).toBe(false);
    });
  });

  describe('isSameDay', () => {
    it('같은 날짜 문자열이면 true를 반환해야 함', () => {
      expect(isSameDay('2025-06-15', '2025-06-15')).toBe(true);
    });

    it('같은 날 다른 시간이면 true를 반환해야 함', () => {
      const d1 = new Date(2025, 5, 15, 8, 0, 0);
      const d2 = new Date(2025, 5, 15, 22, 30, 0);
      expect(isSameDay(d1, d2)).toBe(true);
    });

    it('다른 날짜이면 false를 반환해야 함', () => {
      expect(isSameDay('2025-06-15', '2025-06-16')).toBe(false);
    });

    it('문자열과 Date 객체를 혼합해서 비교할 수 있어야 함', () => {
      expect(isSameDay('2025-06-15', new Date(2025, 5, 15))).toBe(true);
    });

    it('다른 해의 같은 월/일이면 false를 반환해야 함', () => {
      expect(isSameDay('2025-06-15', '2024-06-15')).toBe(false);
    });
  });

  // ===============================
  // 포맷팅 (4개)
  // ===============================

  describe('formatDateKorean', () => {
    it('한국어 날짜 형식으로 포맷해야 함', () => {
      expect(formatDateKorean('2025-06-15')).toBe('2025년 6월 15일');
    });

    it('Date 객체도 받을 수 있어야 함', () => {
      expect(formatDateKorean(new Date(2025, 0, 1))).toBe('2025년 1월 1일');
    });

    it('12월 31일도 올바르게 포맷해야 함', () => {
      expect(formatDateKorean('2025-12-31')).toBe('2025년 12월 31일');
    });
  });

  describe('formatDateShort', () => {
    it('MM/DD 형식으로 포맷해야 함', () => {
      expect(formatDateShort('2025-06-15')).toBe('6/15');
    });

    it('Date 객체도 받을 수 있어야 함', () => {
      expect(formatDateShort(new Date(2025, 0, 5))).toBe('1/5');
    });

    it('12월 31일도 올바르게 포맷해야 함', () => {
      expect(formatDateShort('2025-12-31')).toBe('12/31');
    });
  });

  describe('formatDateISO', () => {
    it('YYYY-MM-DD 형식으로 포맷해야 함', () => {
      const date = new Date(2025, 5, 15); // 로컬 6월 15일
      const result = formatDateISO(date);
      // toISOString()은 UTC 기준이므로, 로컬 날짜와 다를 수 있음
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it('1월 1일을 올바르게 포맷해야 함 (zero-padding)', () => {
      const date = new Date(Date.UTC(2025, 0, 1));
      expect(formatDateISO(date)).toBe('2025-01-01');
    });
  });

  describe('formatRelativeTime', () => {
    it('방금 전을 반환해야 함 (1분 미만)', () => {
      const now = new Date(2025, 5, 15, 12, 30, 30);
      expect(formatRelativeTime(now)).toBe('방금 전');
    });

    it('분 단위를 반환해야 함', () => {
      const date = new Date(2025, 5, 15, 12, 0, 0); // 30분 전
      expect(formatRelativeTime(date)).toBe('30분 전');
    });

    it('시간 단위를 반환해야 함', () => {
      const date = new Date(2025, 5, 15, 9, 30, 45); // 3시간 전
      expect(formatRelativeTime(date)).toBe('3시간 전');
    });

    it('일 단위를 반환해야 함 (7일 미만)', () => {
      const date = new Date(2025, 5, 13, 12, 30, 45); // 2일 전
      expect(formatRelativeTime(date)).toBe('2일 전');
    });

    it('주 단위를 반환해야 함 (30일 미만)', () => {
      const date = new Date(2025, 4, 25, 12, 30, 45); // 약 21일 전 = 3주 전
      expect(formatRelativeTime(date)).toBe('3주 전');
    });

    it('개월 단위를 반환해야 함 (365일 미만)', () => {
      const date = new Date(2025, 2, 15, 12, 30, 45); // 약 92일 전 = 3개월 전
      expect(formatRelativeTime(date)).toBe('3개월 전');
    });

    it('년 단위를 반환해야 함 (365일 이상)', () => {
      const date = new Date(2023, 5, 15, 12, 30, 45); // 약 2년 전
      expect(formatRelativeTime(date)).toBe('2년 전');
    });

    it('문자열 날짜도 받을 수 있어야 함', () => {
      expect(formatRelativeTime('2025-06-13')).toMatch(/일 전$/);
    });
  });

  // ===============================
  // 지연 상태 배지 (1개)
  // ===============================

  describe('getDayDiffBadge', () => {
    it('위험 수준 (dangerDays 초과) 배지를 반환해야 함', () => {
      const result = getDayDiffBadge('2025-06-01'); // 14일 전 > 7일
      expect(result.text).toBe('+14일');
      expect(result.isDelayed).toBe(true);
      expect(result.className).toContain('red');
    });

    it('경고 수준 (warningDays 초과, dangerDays 이하) 배지를 반환해야 함', () => {
      const result = getDayDiffBadge('2025-06-10'); // 5일 전 > 3일, <= 7일
      expect(result.text).toBe('+5일');
      expect(result.isDelayed).toBe(true);
      expect(result.className).toContain('amber');
    });

    it('오늘 배지를 반환해야 함', () => {
      const result = getDayDiffBadge('2025-06-15');
      expect(result.text).toBe('오늘');
      expect(result.isDelayed).toBe(false);
      expect(result.className).toContain('blue');
    });

    it('미래 날짜 배지를 반환해야 함', () => {
      const result = getDayDiffBadge('2025-06-20');
      expect(result.text).toMatch(/일 후$/);
      expect(result.isDelayed).toBe(false);
      expect(result.className).toContain('emerald');
    });

    it('1~3일 전 일반 배지를 반환해야 함', () => {
      const result = getDayDiffBadge('2025-06-13'); // 2일 전
      expect(result.text).toBe('2일 전');
      expect(result.isDelayed).toBe(false);
      expect(result.className).toContain('slate');
    });

    it('커스텀 warningDays/dangerDays를 적용할 수 있어야 함', () => {
      // 2일 전, warningDays=1, dangerDays=5
      const result = getDayDiffBadge('2025-06-13', 1, 5);
      expect(result.text).toBe('+2일');
      expect(result.isDelayed).toBe(true);
      expect(result.className).toContain('amber'); // warning 수준
    });

    it('커스텀 dangerDays 초과 시 위험 배지를 반환해야 함', () => {
      const result = getDayDiffBadge('2025-06-10', 1, 3); // 5일 전, dangerDays=3
      expect(result.text).toBe('+5일');
      expect(result.isDelayed).toBe(true);
      expect(result.className).toContain('red');
    });
  });
});
