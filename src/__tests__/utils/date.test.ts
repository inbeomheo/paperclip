import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { toLocalDateKey, getTodayLocalDateKey } from '@/utils/date';

describe('date', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 2025-06-15 14:30:00으로 날짜 고정
    vi.setSystemTime(new Date(2025, 5, 15, 14, 30, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // ===============================
  // toLocalDateKey
  // ===============================

  describe('toLocalDateKey', () => {
    describe('문자열 입력', () => {
      it('YYYY-MM-DD 형식 문자열은 그대로 반환해야 함', () => {
        expect(toLocalDateKey('2025-06-15')).toBe('2025-06-15');
      });

      it('YYYY-MM-DD 형식의 연초 날짜를 그대로 반환해야 함', () => {
        expect(toLocalDateKey('2025-01-01')).toBe('2025-01-01');
      });

      it('YYYY-MM-DD 형식의 연말 날짜를 그대로 반환해야 함', () => {
        expect(toLocalDateKey('2025-12-31')).toBe('2025-12-31');
      });

      it('ISO 날짜 문자열(타임존 포함)은 로컬 날짜로 변환해야 함', () => {
        // ISO 문자열은 Date 파싱 후 로컬 기준으로 변환됨
        const result = toLocalDateKey('2025-06-15T14:30:00');
        expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      });

      it('유효하지 않은 문자열은 빈 문자열을 반환해야 함', () => {
        expect(toLocalDateKey('invalid-date')).toBe('');
        expect(toLocalDateKey('abc')).toBe('');
        expect(toLocalDateKey('not-a-date')).toBe('');
      });
    });

    describe('Date 객체 입력', () => {
      it('Date 객체를 YYYY-MM-DD로 변환해야 함', () => {
        const date = new Date(2025, 5, 15);
        expect(toLocalDateKey(date)).toBe('2025-06-15');
      });

      it('1월 1일을 올바르게 변환해야 함 (zero-padding)', () => {
        const date = new Date(2025, 0, 1);
        expect(toLocalDateKey(date)).toBe('2025-01-01');
      });

      it('12월 31일을 올바르게 변환해야 함', () => {
        const date = new Date(2025, 11, 31);
        expect(toLocalDateKey(date)).toBe('2025-12-31');
      });

      it('한 자리 월/일에 zero-padding을 적용해야 함', () => {
        const date = new Date(2025, 2, 5); // 3월 5일
        expect(toLocalDateKey(date)).toBe('2025-03-05');
      });

      it('자정 시각도 올바르게 변환해야 함', () => {
        const date = new Date(2025, 5, 15, 0, 0, 0);
        expect(toLocalDateKey(date)).toBe('2025-06-15');
      });
    });

    describe('숫자(timestamp) 입력', () => {
      it('timestamp를 YYYY-MM-DD로 변환해야 함', () => {
        const timestamp = new Date(2025, 5, 15).getTime();
        expect(toLocalDateKey(timestamp)).toBe('2025-06-15');
      });

      it('유효하지 않은 숫자는 빈 문자열을 반환해야 함', () => {
        expect(toLocalDateKey(NaN)).toBe('');
      });
    });
  });

  // ===============================
  // getTodayLocalDateKey
  // ===============================

  describe('getTodayLocalDateKey', () => {
    it('오늘 날짜를 YYYY-MM-DD 형식으로 반환해야 함', () => {
      expect(getTodayLocalDateKey()).toBe('2025-06-15');
    });

    it('다른 날짜로 고정하면 해당 날짜를 반환해야 함', () => {
      vi.setSystemTime(new Date(2024, 11, 31, 23, 59, 59)); // 2024-12-31 23:59:59
      expect(getTodayLocalDateKey()).toBe('2024-12-31');
    });

    it('연초 자정에도 올바르게 반환해야 함', () => {
      vi.setSystemTime(new Date(2025, 0, 1, 0, 0, 0)); // 2025-01-01 00:00:00
      expect(getTodayLocalDateKey()).toBe('2025-01-01');
    });

    it('윤년 2월 29일도 올바르게 반환해야 함', () => {
      vi.setSystemTime(new Date(2024, 1, 29, 12, 0, 0)); // 2024-02-29
      expect(getTodayLocalDateKey()).toBe('2024-02-29');
    });
  });
});
