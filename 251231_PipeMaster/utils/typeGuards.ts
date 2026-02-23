/**
 * 타입 가드 유틸리티 함수들
 * 런타임에서 타입을 안전하게 좁히기 위한 함수
 */

import {
  TransactionType,
  Transaction,
  TypedTransaction,
  OrderTransaction,
  InboundTransaction,
  OutboundTransaction,
  TransferTransaction,
  ReturnTransaction,
} from '../types';

/**
 * 발주 거래인지 확인
 */
export function isOrderTransaction(tx: Transaction): tx is OrderTransaction {
  return tx.type === TransactionType.ORDER;
}

/**
 * 입고 거래인지 확인
 */
export function isInboundTransaction(tx: Transaction): tx is InboundTransaction {
  return tx.type === TransactionType.INBOUND;
}

/**
 * 출고 거래인지 확인
 */
export function isOutboundTransaction(tx: Transaction): tx is OutboundTransaction {
  return tx.type === TransactionType.OUTBOUND;
}

/**
 * 이동 거래인지 확인
 */
export function isTransferTransaction(tx: Transaction): tx is TransferTransaction {
  return tx.type === TransactionType.TRANSFER;
}

/**
 * 반납 거래인지 확인
 */
export function isReturnTransaction(tx: Transaction): tx is ReturnTransaction {
  return tx.type === TransactionType.RETURN;
}

/**
 * 재고 증가 거래인지 확인 (입고, 반납)
 */
export function isStockIncreaseTransaction(tx: Transaction): boolean {
  return tx.type === TransactionType.INBOUND || tx.type === TransactionType.RETURN;
}

/**
 * 재고 감소 거래인지 확인 (출고)
 */
export function isStockDecreaseTransaction(tx: Transaction): boolean {
  return tx.type === TransactionType.OUTBOUND;
}

/**
 * 재고에 영향을 주지 않는 거래인지 확인 (발주, 이동)
 */
export function isNonStockTransaction(tx: Transaction): boolean {
  return tx.type === TransactionType.ORDER || tx.type === TransactionType.TRANSFER;
}

/**
 * 거래가 활성 상태인지 확인 (삭제되지 않고, 취소되지 않음)
 */
export function isActiveTransaction(tx: Transaction): boolean {
  return !tx.deletedAt && tx.status !== 'CANCELLED';
}

/**
 * 거래가 대기 중인지 확인
 */
export function isPendingTransaction(tx: Transaction): boolean {
  return tx.status === 'PENDING';
}

/**
 * 거래가 완료되었는지 확인
 */
export function isCompletedTransaction(tx: Transaction): boolean {
  return tx.status === 'COMPLETED';
}

/**
 * 부분 완료 거래인지 확인
 */
export function isPartialTransaction(tx: Transaction): boolean {
  return tx.status === 'PARTIAL';
}

/**
 * null이 아닌지 확인하는 타입 가드
 */
export function isNotNull<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

/**
 * 문자열 배열인지 확인
 */
export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}

/**
 * 유효한 날짜 문자열인지 확인
 */
export function isValidDateString(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const date = new Date(value);
  if (isNaN(date.getTime())) return false;
  // 날짜 형식 역검증 (2024-02-31 같은 비정상 날짜 방지)
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
  }
  return true;
}

/**
 * 양수인지 확인
 */
export function isPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && value > 0 && Number.isFinite(value);
}

/**
 * 음이 아닌 수인지 확인
 */
export function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && value >= 0 && Number.isFinite(value);
}
