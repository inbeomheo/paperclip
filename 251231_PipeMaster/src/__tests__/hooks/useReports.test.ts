/**
 * useReports 훅 단위 테스트
 */

import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useReports } from '@/hooks/useReports';
import { Material } from '@/types/material';
import { Transaction } from '@/types/transaction';
import { Supplier } from '@/types/supplier';
import { MaterialCategory, TransactionType } from '@/types/common';
import { ReportFilters } from '@/types/report';

// ───── 테스트용 픽스처 ─────

const makeMaterial = (overrides: Partial<Material> = {}): Material => ({
  id: 'm1',
  name: '파이프 A',
  spec: 'DN50',
  category: MaterialCategory.PIPE,
  quantity: 100,
  unit: '개',
  minStockLevel: 10,
  maxStockLevel: 200,
  ...overrides,
});

const makeTransaction = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: 'tx1',
  type: TransactionType.INBOUND,
  items: [{ materialId: 'm1', quantity: 30 }],
  date: '2024-03-15',
  note: '',
  status: 'COMPLETED' as any,
  ...overrides,
});

const makeSupplier = (overrides: Partial<Supplier> = {}): Supplier => ({
  id: 's1',
  name: '테스트 거래처',
  contactPerson: '홍길동',
  phone: '010-1234-5678',
  email: 'test@test.com',
  address: '서울시',
  registrationNumber: '123-45-67890',
  ...overrides,
});

const defaultFilters: ReportFilters = {
  startDate: '2024-01-01',
  endDate: '2024-12-31',
};

// ───── 테스트 ─────

describe('useReports', () => {
  it('기간 내 입고/출고 합계를 정확히 계산한다', () => {
    const materials: Material[] = [makeMaterial()];
    const transactions: Transaction[] = [
      makeTransaction({
        id: 'tx-in1',
        type: TransactionType.INBOUND,
        items: [{ materialId: 'm1', quantity: 40 }],
        date: '2024-03-10',
      }),
      makeTransaction({
        id: 'tx-in2',
        type: TransactionType.INBOUND,
        items: [{ materialId: 'm1', quantity: 20 }],
        date: '2024-06-01',
      }),
      makeTransaction({
        id: 'tx-out1',
        type: TransactionType.OUTBOUND,
        items: [{ materialId: 'm1', quantity: 15 }],
        date: '2024-07-20',
      }),
    ];
    const suppliers: Supplier[] = [];

    const { result } = renderHook(() =>
      useReports(materials, transactions, suppliers, defaultFilters)
    );

    const { summary, inventoryRows } = result.current;

    // summary 합계
    expect(summary.totalInbound).toBe(60);   // 40 + 20
    expect(summary.totalOutbound).toBe(15);

    // inventoryRows 검증
    expect(inventoryRows).toHaveLength(1);
    const row = inventoryRows[0];
    expect(row.materialId).toBe('m1');
    expect(row.totalInbound).toBe(60);
    expect(row.totalOutbound).toBe(15);
    // 기말재고 = 현재재고(quantity) = 100
    expect(row.closingStock).toBe(100);
    // 기초재고 = 100 - 60 + 15 = 55
    expect(row.openingStock).toBe(55);
  });

  it('기간 외 거래는 집계에서 제외된다', () => {
    const materials: Material[] = [makeMaterial()];
    const transactions: Transaction[] = [
      // 기간 내 거래
      makeTransaction({
        id: 'tx-in',
        type: TransactionType.INBOUND,
        items: [{ materialId: 'm1', quantity: 50 }],
        date: '2024-05-01',
      }),
      // 기간 밖 거래 (startDate 이전)
      makeTransaction({
        id: 'tx-old',
        type: TransactionType.INBOUND,
        items: [{ materialId: 'm1', quantity: 999 }],
        date: '2023-12-31',
      }),
      // 기간 밖 거래 (endDate 이후)
      makeTransaction({
        id: 'tx-future',
        type: TransactionType.OUTBOUND,
        items: [{ materialId: 'm1', quantity: 999 }],
        date: '2025-01-01',
      }),
    ];
    const suppliers: Supplier[] = [];

    const { result } = renderHook(() =>
      useReports(materials, transactions, suppliers, defaultFilters)
    );

    const { summary, filteredTxs } = result.current;

    // filteredTxs에는 기간 내 거래만 포함
    expect(filteredTxs).toHaveLength(1);
    expect(filteredTxs[0].id).toBe('tx-in');

    // 합계도 기간 내 거래만 반영
    expect(summary.totalInbound).toBe(50);
    expect(summary.totalOutbound).toBe(0);
  });

  it('빈 데이터에서 에러 없이 기본값을 반환한다', () => {
    const { result } = renderHook(() =>
      useReports([], [], [], defaultFilters)
    );

    const { summary, inventoryRows, purchaseRows, costRows, filteredTxs } =
      result.current;

    expect(summary.totalMaterials).toBe(0);
    expect(summary.totalInbound).toBe(0);
    expect(summary.totalOutbound).toBe(0);
    expect(summary.totalCost).toBe(0);
    expect(summary.lowStockCount).toBe(0);
    expect(inventoryRows).toHaveLength(0);
    expect(purchaseRows).toHaveLength(0);
    expect(costRows).toHaveLength(0);
    expect(filteredTxs).toHaveLength(0);
  });
});
