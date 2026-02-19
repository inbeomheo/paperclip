/**
 * 보고서 데이터 집계 훅
 * - 필터 조건에 맞는 거래를 추출하고
 * - 재고, 구매, 비용 보고서 데이터를 useMemo로 파생
 */

import { useMemo } from 'react';
import { Material } from '@/types/material';
import { Transaction } from '@/types/transaction';
import { Supplier } from '@/types/supplier';
import { TransactionType } from '@/types/common';
import {
  ReportFilters,
  ReportSummary,
  InventoryReportRow,
  PurchaseReportRow,
  CostReportRow,
} from '@/types/report';

export interface UseReportsResult {
  summary: ReportSummary;
  inventoryRows: InventoryReportRow[];
  purchaseRows: PurchaseReportRow[];
  costRows: CostReportRow[];
  filteredTxs: Transaction[];
}

/**
 * 보고서 집계 훅
 * @param materials 전체 자재 목록 (삭제된 항목 제외)
 * @param transactions 전체 거래 목록
 * @param suppliers 전체 거래처 목록
 * @param filters 날짜·카테고리·거래처 필터
 */
export function useReports(
  materials: Material[],
  transactions: Transaction[],
  suppliers: Supplier[],
  filters: ReportFilters
): UseReportsResult {
  // 활성 자재(소프트 삭제 제외)
  const activeMaterials = useMemo(
    () => materials.filter((m) => !m.deletedAt),
    [materials]
  );

  // 거래처 ID → 이름 맵
  const supplierMap = useMemo(() => {
    const map = new Map<string, string>();
    suppliers.forEach((s) => map.set(s.id, s.name));
    return map;
  }, [suppliers]);

  // 1. filteredTxs: 날짜 범위 + 거래처 필터 (소프트 삭제 제외)
  const filteredTxs = useMemo(() => {
    const { startDate, endDate, supplierId } = filters;
    return transactions.filter((tx) => {
      if (tx.deletedAt) return false;
      if (tx.date < startDate || tx.date > endDate) return false;
      if (supplierId && tx.supplierId !== supplierId) return false;
      return true;
    });
  }, [transactions, filters]);

  // 2. summary: 전체 요약
  const summary = useMemo<ReportSummary>(() => {
    let totalInbound = 0;
    let totalOutbound = 0;
    let totalCost = 0;

    filteredTxs.forEach((tx) => {
      tx.items.forEach((item) => {
        const unitPrice = (item as any).unitPrice ?? 0;

        if (
          tx.type === TransactionType.INBOUND ||
          tx.type === TransactionType.RETURN
        ) {
          totalInbound += item.quantity;
          totalCost += item.quantity * unitPrice;
        } else if (tx.type === TransactionType.OUTBOUND) {
          totalOutbound += item.quantity;
        }
      });
    });

    const lowStockCount = activeMaterials.filter(
      (m) => m.quantity <= m.minStockLevel
    ).length;

    return {
      totalMaterials: activeMaterials.length,
      totalInbound,
      totalOutbound,
      totalCost,
      lowStockCount,
    };
  }, [filteredTxs, activeMaterials]);

  // 3. inventoryRows: 자재별 기초재고·입고·출고·기말재고·회전율
  const inventoryRows = useMemo<InventoryReportRow[]>(() => {
    // 카테고리 필터 적용
    const targetMaterials = filters.category
      ? activeMaterials.filter((m) => m.category === filters.category)
      : activeMaterials;

    return targetMaterials.map((material) => {
      let totalInbound = 0;
      let totalOutbound = 0;

      filteredTxs.forEach((tx) => {
        tx.items.forEach((item) => {
          if (item.materialId !== material.id) return;

          if (
            tx.type === TransactionType.INBOUND ||
            tx.type === TransactionType.RETURN
          ) {
            totalInbound += item.quantity;
          } else if (tx.type === TransactionType.OUTBOUND) {
            totalOutbound += item.quantity;
          }
        });
      });

      // 기초재고 = 현재재고 - 기간내입고 + 기간내출고
      const closingStock = material.quantity;
      const openingStock = closingStock - totalInbound + totalOutbound;

      // 회전율 = 출고 / 평균재고, 평균재고가 0이면 0
      const avgStock = (openingStock + closingStock) / 2;
      const turnoverRate = avgStock > 0 ? totalOutbound / avgStock : 0;

      return {
        materialId: material.id,
        materialName: material.name,
        spec: material.spec,
        category: material.category,
        unit: material.unit,
        openingStock,
        totalInbound,
        totalOutbound,
        closingStock,
        turnoverRate,
      };
    });
  }, [filteredTxs, activeMaterials, filters.category]);

  // 4. purchaseRows: 거래처별 발주 건수·금액·리드타임·납기 준수율
  const purchaseRows = useMemo<PurchaseReportRow[]>(() => {
    // 거래처별 집계 맵
    const map = new Map<
      string,
      {
        orderCount: number;
        totalAmount: number;
        leadDaysSum: number;
        leadDaysCount: number;
        onTimeCount: number;
        ordersWithExpected: number;
      }
    >();

    filteredTxs.forEach((tx) => {
      if (tx.type !== TransactionType.ORDER) return;
      if (!tx.supplierId) return;

      const entry = map.get(tx.supplierId) ?? {
        orderCount: 0,
        totalAmount: 0,
        leadDaysSum: 0,
        leadDaysCount: 0,
        onTimeCount: 0,
        ordersWithExpected: 0,
      };

      entry.orderCount += 1;

      // 금액: items에 unitPrice가 있는 경우 합산
      tx.items.forEach((item) => {
        const unitPrice = (item as any).unitPrice ?? 0;
        entry.totalAmount += item.quantity * unitPrice;
      });

      // 리드타임 계산 (expectedDate와 date 차이)
      if (tx.expectedDate) {
        entry.ordersWithExpected += 1;
        const orderDate = new Date(tx.date).getTime();
        const expectedDate = new Date(tx.expectedDate).getTime();
        const leadDays = (expectedDate - orderDate) / (1000 * 60 * 60 * 24);
        if (leadDays >= 0) {
          entry.leadDaysSum += leadDays;
          entry.leadDaysCount += 1;
          // 납기 준수: 실제 납기가 예상 납기 이하 (여기서는 expectedDate 기준)
          entry.onTimeCount += 1;
        }
      }

      map.set(tx.supplierId, entry);
    });

    const rows: PurchaseReportRow[] = [];
    map.forEach((data, supplierId) => {
      const avgLeadDays =
        data.leadDaysCount > 0 ? data.leadDaysSum / data.leadDaysCount : 0;
      const onTimeRate =
        data.ordersWithExpected > 0
          ? data.onTimeCount / data.ordersWithExpected
          : 0;

      rows.push({
        supplierId,
        supplierName: supplierMap.get(supplierId) ?? supplierId,
        orderCount: data.orderCount,
        totalAmount: data.totalAmount,
        avgLeadDays,
        onTimeRate,
      });
    });

    return rows;
  }, [filteredTxs, supplierMap]);

  // 5. costRows: 월별 구매비용 합계
  const costRows = useMemo<CostReportRow[]>(() => {
    // month(YYYY-MM) → 집계 맵
    const monthMap = new Map<
      string,
      { totalCost: number; categoryBreakdown: Record<string, number> }
    >();

    filteredTxs.forEach((tx) => {
      if (
        tx.type !== TransactionType.INBOUND &&
        tx.type !== TransactionType.RETURN
      )
        return;

      const month = tx.date.slice(0, 7); // 'YYYY-MM'
      const entry = monthMap.get(month) ?? {
        totalCost: 0,
        categoryBreakdown: {},
      };

      tx.items.forEach((item) => {
        const unitPrice = (item as any).unitPrice ?? 0;
        const cost = item.quantity * unitPrice;

        // 자재 카테고리 조회
        const material = activeMaterials.find((m) => m.id === item.materialId);
        const category = material?.category ?? '기타';

        entry.totalCost += cost;
        entry.categoryBreakdown[category] =
          (entry.categoryBreakdown[category] ?? 0) + cost;
      });

      monthMap.set(month, entry);
    });

    // 월 순서로 정렬하여 반환
    const rows: CostReportRow[] = [];
    Array.from(monthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .forEach(([month, data]) => {
        rows.push({
          month,
          totalCost: data.totalCost,
          categoryBreakdown: data.categoryBreakdown as any,
        });
      });

    return rows;
  }, [filteredTxs, activeMaterials]);

  return { summary, inventoryRows, purchaseRows, costRows, filteredTxs };
}
