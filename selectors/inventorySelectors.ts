/**
 * inventorySelectors - 공유 셀렉터 (파생 데이터 계산)
 * 여러 컴포넌트에서 중복 사용되는 파생 데이터 로직을 통합
 */

import { Transaction, TransactionType } from '../types';

// ============================================================
// Order Selectors
// ============================================================

/** 모든 발주 거래만 필터링 */
export const getOrders = (transactions: Transaction[]) =>
  transactions.filter(tx => tx.type === TransactionType.ORDER);

/** 활성 발주 (PENDING + PARTIAL - 취소/완료 제외) */
export const getActiveOrders = (transactions: Transaction[]) =>
  getOrders(transactions).filter(
    tx => tx.status !== 'CANCELLED' && tx.status !== 'COMPLETED'
  );

/** 활성 발주 건수 */
export const getActiveOrderCount = (transactions: Transaction[]) =>
  getActiveOrders(transactions).length;

/** 완료된 발주 건수 */
export const getCompletedOrderCount = (transactions: Transaction[]) =>
  getOrders(transactions).filter(tx => tx.status === 'COMPLETED').length;

/** 취소된 발주 건수 */
export const getCancelledOrderCount = (transactions: Transaction[]) =>
  getOrders(transactions).filter(tx => tx.status === 'CANCELLED').length;

/** 지연된 발주 (7일 이상 경과한 활성 발주) */
export const getDelayedOrders = (transactions: Transaction[]) => {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  return getActiveOrders(transactions).filter(
    tx => new Date(tx.date) < sevenDaysAgo
  );
};

/** 지연된 발주 건수 */
export const getDelayedOrderCount = (transactions: Transaction[]) =>
  getDelayedOrders(transactions).length;

// ============================================================
// Transaction Aggregation Selectors
// ============================================================

export interface MaterialTransactionSums {
  ordered: number;
  received: number;
  used: number;
}

/** 품목별 거래 합산 (발주/입고/출고) - deletedAt 제외 */
export const getTransactionSumsByMaterial = (
  transactions: Transaction[]
): Record<string, MaterialTransactionSums> => {
  const sums: Record<string, MaterialTransactionSums> = {};

  transactions.forEach(tx => {
    if (tx.deletedAt) return;

    tx.items.forEach(item => {
      if (!sums[item.materialId]) {
        sums[item.materialId] = { ordered: 0, received: 0, used: 0 };
      }

      if (tx.type === TransactionType.ORDER && tx.status !== 'CANCELLED') {
        sums[item.materialId].ordered += item.quantity;
      } else if (tx.type === TransactionType.INBOUND) {
        sums[item.materialId].received += item.quantity;
      } else if (tx.type === TransactionType.RETURN) {
        sums[item.materialId].received += item.quantity;
      } else if (tx.type === TransactionType.OUTBOUND) {
        sums[item.materialId].used += item.quantity;
      }
    });
  });

  return sums;
};
