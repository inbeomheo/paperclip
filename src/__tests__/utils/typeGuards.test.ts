import { describe, it, expect } from 'vitest';
import { TransactionType } from '@/types';
import type { Transaction } from '@/types';
import {
  isOrderTransaction,
  isInboundTransaction,
  isOutboundTransaction,
  isTransferTransaction,
  isReturnTransaction,
  isStockIncreaseTransaction,
  isStockDecreaseTransaction,
  isNonStockTransaction,
  isActiveTransaction,
  isPendingTransaction,
  isCompletedTransaction,
  isPartialTransaction,
  isNotNull,
  isStringArray,
  isValidDateString,
  isPositiveNumber,
  isNonNegativeNumber,
} from '@/utils/typeGuards';

// 헬퍼: 특정 타입의 기본 Transaction 생성
const makeTx = (overrides: Partial<Transaction> & { type: TransactionType }): Transaction => ({
  id: 'tx-1',
  date: '2025-01-15',
  items: [{ materialId: 'mat-1', quantity: 10 }],
  ...overrides,
});

describe('typeGuards', () => {
  // ===============================
  // 거래 타입 가드 (5개)
  // ===============================

  describe('isOrderTransaction', () => {
    it('ORDER 타입이면 true를 반환해야 함', () => {
      const tx = makeTx({ type: TransactionType.ORDER, status: 'PENDING' });
      expect(isOrderTransaction(tx)).toBe(true);
    });

    it.each([
      TransactionType.INBOUND,
      TransactionType.OUTBOUND,
      TransactionType.TRANSFER,
      TransactionType.RETURN,
    ])('%s 타입이면 false를 반환해야 함', (type) => {
      const tx = makeTx({ type });
      expect(isOrderTransaction(tx)).toBe(false);
    });
  });

  describe('isInboundTransaction', () => {
    it('INBOUND 타입이면 true를 반환해야 함', () => {
      const tx = makeTx({ type: TransactionType.INBOUND });
      expect(isInboundTransaction(tx)).toBe(true);
    });

    it.each([
      TransactionType.ORDER,
      TransactionType.OUTBOUND,
      TransactionType.TRANSFER,
      TransactionType.RETURN,
    ])('%s 타입이면 false를 반환해야 함', (type) => {
      const tx = makeTx({ type });
      expect(isInboundTransaction(tx)).toBe(false);
    });
  });

  describe('isOutboundTransaction', () => {
    it('OUTBOUND 타입이면 true를 반환해야 함', () => {
      const tx = makeTx({ type: TransactionType.OUTBOUND });
      expect(isOutboundTransaction(tx)).toBe(true);
    });

    it.each([
      TransactionType.ORDER,
      TransactionType.INBOUND,
      TransactionType.TRANSFER,
      TransactionType.RETURN,
    ])('%s 타입이면 false를 반환해야 함', (type) => {
      const tx = makeTx({ type });
      expect(isOutboundTransaction(tx)).toBe(false);
    });
  });

  describe('isTransferTransaction', () => {
    it('TRANSFER 타입이면 true를 반환해야 함', () => {
      const tx = makeTx({ type: TransactionType.TRANSFER });
      expect(isTransferTransaction(tx)).toBe(true);
    });

    it.each([
      TransactionType.ORDER,
      TransactionType.INBOUND,
      TransactionType.OUTBOUND,
      TransactionType.RETURN,
    ])('%s 타입이면 false를 반환해야 함', (type) => {
      const tx = makeTx({ type });
      expect(isTransferTransaction(tx)).toBe(false);
    });
  });

  describe('isReturnTransaction', () => {
    it('RETURN 타입이면 true를 반환해야 함', () => {
      const tx = makeTx({ type: TransactionType.RETURN });
      expect(isReturnTransaction(tx)).toBe(true);
    });

    it.each([
      TransactionType.ORDER,
      TransactionType.INBOUND,
      TransactionType.OUTBOUND,
      TransactionType.TRANSFER,
    ])('%s 타입이면 false를 반환해야 함', (type) => {
      const tx = makeTx({ type });
      expect(isReturnTransaction(tx)).toBe(false);
    });
  });

  // ===============================
  // 재고 영향 가드 (3개)
  // ===============================

  describe('isStockIncreaseTransaction', () => {
    it('INBOUND는 재고 증가 거래여야 함', () => {
      expect(isStockIncreaseTransaction(makeTx({ type: TransactionType.INBOUND }))).toBe(true);
    });

    it('RETURN은 재고 증가 거래여야 함', () => {
      expect(isStockIncreaseTransaction(makeTx({ type: TransactionType.RETURN }))).toBe(true);
    });

    it.each([
      TransactionType.ORDER,
      TransactionType.OUTBOUND,
      TransactionType.TRANSFER,
    ])('%s는 재고 증가 거래가 아니어야 함', (type) => {
      expect(isStockIncreaseTransaction(makeTx({ type }))).toBe(false);
    });
  });

  describe('isStockDecreaseTransaction', () => {
    it('OUTBOUND는 재고 감소 거래여야 함', () => {
      expect(isStockDecreaseTransaction(makeTx({ type: TransactionType.OUTBOUND }))).toBe(true);
    });

    it.each([
      TransactionType.ORDER,
      TransactionType.INBOUND,
      TransactionType.TRANSFER,
      TransactionType.RETURN,
    ])('%s는 재고 감소 거래가 아니어야 함', (type) => {
      expect(isStockDecreaseTransaction(makeTx({ type }))).toBe(false);
    });
  });

  describe('isNonStockTransaction', () => {
    it('ORDER는 재고 비영향 거래여야 함', () => {
      expect(isNonStockTransaction(makeTx({ type: TransactionType.ORDER }))).toBe(true);
    });

    it('TRANSFER는 재고 비영향 거래여야 함', () => {
      expect(isNonStockTransaction(makeTx({ type: TransactionType.TRANSFER }))).toBe(true);
    });

    it.each([
      TransactionType.INBOUND,
      TransactionType.OUTBOUND,
      TransactionType.RETURN,
    ])('%s는 재고 비영향 거래가 아니어야 함', (type) => {
      expect(isNonStockTransaction(makeTx({ type }))).toBe(false);
    });
  });

  // ===============================
  // 상태 가드 (4개)
  // ===============================

  describe('isActiveTransaction', () => {
    it('삭제되지 않고 취소되지 않은 거래는 활성 상태여야 함', () => {
      const tx = makeTx({ type: TransactionType.INBOUND, status: 'COMPLETED' });
      expect(isActiveTransaction(tx)).toBe(true);
    });

    it('deletedAt이 없고 status도 없으면 활성 상태여야 함', () => {
      const tx = makeTx({ type: TransactionType.INBOUND });
      expect(isActiveTransaction(tx)).toBe(true);
    });

    it('deletedAt이 있으면 활성 상태가 아니어야 함', () => {
      const tx = makeTx({ type: TransactionType.INBOUND, deletedAt: '2025-01-20' });
      expect(isActiveTransaction(tx)).toBe(false);
    });

    it('status가 CANCELLED이면 활성 상태가 아니어야 함', () => {
      const tx = makeTx({ type: TransactionType.ORDER, status: 'CANCELLED' });
      expect(isActiveTransaction(tx)).toBe(false);
    });

    it('deletedAt과 CANCELLED 모두 있으면 활성 상태가 아니어야 함', () => {
      const tx = makeTx({
        type: TransactionType.ORDER,
        deletedAt: '2025-01-20',
        status: 'CANCELLED',
      });
      expect(isActiveTransaction(tx)).toBe(false);
    });
  });

  describe('isPendingTransaction', () => {
    it('PENDING 상태이면 true를 반환해야 함', () => {
      const tx = makeTx({ type: TransactionType.ORDER, status: 'PENDING' });
      expect(isPendingTransaction(tx)).toBe(true);
    });

    it.each(['COMPLETED', 'CANCELLED', 'PARTIAL'] as const)(
      '%s 상태이면 false를 반환해야 함',
      (status) => {
        const tx = makeTx({ type: TransactionType.ORDER, status });
        expect(isPendingTransaction(tx)).toBe(false);
      }
    );

    it('status가 undefined이면 false를 반환해야 함', () => {
      const tx = makeTx({ type: TransactionType.INBOUND });
      expect(isPendingTransaction(tx)).toBe(false);
    });
  });

  describe('isCompletedTransaction', () => {
    it('COMPLETED 상태이면 true를 반환해야 함', () => {
      const tx = makeTx({ type: TransactionType.ORDER, status: 'COMPLETED' });
      expect(isCompletedTransaction(tx)).toBe(true);
    });

    it.each(['PENDING', 'CANCELLED', 'PARTIAL'] as const)(
      '%s 상태이면 false를 반환해야 함',
      (status) => {
        const tx = makeTx({ type: TransactionType.ORDER, status });
        expect(isCompletedTransaction(tx)).toBe(false);
      }
    );

    it('status가 undefined이면 false를 반환해야 함', () => {
      const tx = makeTx({ type: TransactionType.INBOUND });
      expect(isCompletedTransaction(tx)).toBe(false);
    });
  });

  describe('isPartialTransaction', () => {
    it('PARTIAL 상태이면 true를 반환해야 함', () => {
      const tx = makeTx({ type: TransactionType.ORDER, status: 'PARTIAL' });
      expect(isPartialTransaction(tx)).toBe(true);
    });

    it.each(['PENDING', 'COMPLETED', 'CANCELLED'] as const)(
      '%s 상태이면 false를 반환해야 함',
      (status) => {
        const tx = makeTx({ type: TransactionType.ORDER, status });
        expect(isPartialTransaction(tx)).toBe(false);
      }
    );

    it('status가 undefined이면 false를 반환해야 함', () => {
      const tx = makeTx({ type: TransactionType.INBOUND });
      expect(isPartialTransaction(tx)).toBe(false);
    });
  });

  // ===============================
  // 범용 타입 가드 (5개)
  // ===============================

  describe('isNotNull', () => {
    it('값이 있으면 true를 반환해야 함', () => {
      expect(isNotNull('hello')).toBe(true);
      expect(isNotNull(0)).toBe(true);
      expect(isNotNull(false)).toBe(true);
      expect(isNotNull('')).toBe(true);
      expect(isNotNull([])).toBe(true);
    });

    it('null이면 false를 반환해야 함', () => {
      expect(isNotNull(null)).toBe(false);
    });

    it('undefined이면 false를 반환해야 함', () => {
      expect(isNotNull(undefined)).toBe(false);
    });
  });

  describe('isStringArray', () => {
    it('문자열 배열이면 true를 반환해야 함', () => {
      expect(isStringArray(['a', 'b', 'c'])).toBe(true);
    });

    it('빈 배열이면 true를 반환해야 함', () => {
      expect(isStringArray([])).toBe(true);
    });

    it('숫자 배열이면 false를 반환해야 함', () => {
      expect(isStringArray([1, 2, 3])).toBe(false);
    });

    it('혼합 배열이면 false를 반환해야 함', () => {
      expect(isStringArray(['a', 1, 'b'])).toBe(false);
    });

    it('배열이 아니면 false를 반환해야 함', () => {
      expect(isStringArray('not an array')).toBe(false);
      expect(isStringArray(123)).toBe(false);
      expect(isStringArray(null)).toBe(false);
      expect(isStringArray(undefined)).toBe(false);
      expect(isStringArray({})).toBe(false);
    });
  });

  describe('isValidDateString', () => {
    it('유효한 ISO 날짜 문자열이면 true를 반환해야 함', () => {
      expect(isValidDateString('2025-01-15')).toBe(true);
      expect(isValidDateString('2025-01-15T10:30:00Z')).toBe(true);
      expect(isValidDateString('2025-12-31')).toBe(true);
    });

    it('유효한 일반 날짜 문자열이면 true를 반환해야 함', () => {
      expect(isValidDateString('January 1, 2025')).toBe(true);
    });

    it('유효하지 않은 날짜 문자열이면 false를 반환해야 함', () => {
      expect(isValidDateString('not-a-date')).toBe(false);
      expect(isValidDateString('abc')).toBe(false);
    });

    it('문자열이 아니면 false를 반환해야 함', () => {
      expect(isValidDateString(123)).toBe(false);
      expect(isValidDateString(null)).toBe(false);
      expect(isValidDateString(undefined)).toBe(false);
      expect(isValidDateString(new Date())).toBe(false);
    });
  });

  describe('isPositiveNumber', () => {
    it('양수이면 true를 반환해야 함', () => {
      expect(isPositiveNumber(1)).toBe(true);
      expect(isPositiveNumber(0.5)).toBe(true);
      expect(isPositiveNumber(100)).toBe(true);
    });

    it('0이면 false를 반환해야 함', () => {
      expect(isPositiveNumber(0)).toBe(false);
    });

    it('음수이면 false를 반환해야 함', () => {
      expect(isPositiveNumber(-1)).toBe(false);
      expect(isPositiveNumber(-0.5)).toBe(false);
    });

    it('NaN이면 false를 반환해야 함', () => {
      expect(isPositiveNumber(NaN)).toBe(false);
    });

    it('숫자가 아니면 false를 반환해야 함', () => {
      expect(isPositiveNumber('1')).toBe(false);
      expect(isPositiveNumber(null)).toBe(false);
      expect(isPositiveNumber(undefined)).toBe(false);
      expect(isPositiveNumber(true)).toBe(false);
    });
  });

  describe('isNonNegativeNumber', () => {
    it('양수이면 true를 반환해야 함', () => {
      expect(isNonNegativeNumber(1)).toBe(true);
      expect(isNonNegativeNumber(100)).toBe(true);
    });

    it('0이면 true를 반환해야 함', () => {
      expect(isNonNegativeNumber(0)).toBe(true);
    });

    it('음수이면 false를 반환해야 함', () => {
      expect(isNonNegativeNumber(-1)).toBe(false);
      expect(isNonNegativeNumber(-0.001)).toBe(false);
    });

    it('NaN이면 false를 반환해야 함', () => {
      expect(isNonNegativeNumber(NaN)).toBe(false);
    });

    it('숫자가 아니면 false를 반환해야 함', () => {
      expect(isNonNegativeNumber('0')).toBe(false);
      expect(isNonNegativeNumber(null)).toBe(false);
      expect(isNonNegativeNumber(undefined)).toBe(false);
      expect(isNonNegativeNumber(false)).toBe(false);
    });
  });
});
