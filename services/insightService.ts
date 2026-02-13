/**
 * AI 인사이트 서비스 - 로컬 데이터 분석 기반
 * Gemini API 없이 순수 클라이언트 사이드 분석
 */

import { Material, Transaction, TransactionType, Supplier } from '../types';
import { getDaysAgo } from '../utils';

export type InsightType = 'warning' | 'recommendation' | 'anomaly' | 'info';

export interface Insight {
  type: InsightType;
  title: string;
  description: string;
  action?: { label: string; tab: 'inventory' | 'orders' | 'history' | 'suppliers' };
}

/**
 * 재고 부족 예측: 최근 7일 출고 속도 기반 재고 소진 예상일 계산
 */
function predictStockDepletion(materials: Material[], transactions: Transaction[]): Insight[] {
  const insights: Insight[] = [];
  const sevenDaysAgo = getDaysAgo(7);

  // 최근 7일 출고 수량 집계
  const recentOutbound = new Map<string, number>();
  transactions.forEach(tx => {
    if (tx.deletedAt || tx.type !== TransactionType.OUTBOUND) return;
    if (new Date(tx.date) < sevenDaysAgo) return;
    tx.items.forEach(item => {
      recentOutbound.set(item.materialId, (recentOutbound.get(item.materialId) || 0) + item.quantity);
    });
  });

  // 소진 예측
  const atRisk: { name: string; daysLeft: number }[] = [];
  materials.forEach(m => {
    const weeklyUsage = recentOutbound.get(m.id) || 0;
    if (weeklyUsage <= 0 || m.quantity <= 0) return;

    const dailyRate = weeklyUsage / 7;
    const daysLeft = Math.floor(m.quantity / dailyRate);

    if (daysLeft <= 7) {
      atRisk.push({ name: m.name, daysLeft });
    }
  });

  if (atRisk.length > 0) {
    atRisk.sort((a, b) => a.daysLeft - b.daysLeft);
    const top = atRisk.slice(0, 3);
    const desc = top.map(r => `${r.name}: 약 ${r.daysLeft}일`).join(', ');
    insights.push({
      type: 'warning',
      title: `${atRisk.length}개 품목 재고 소진 임박`,
      description: `현재 출고 속도 기준 ${desc} 후 소진 예상`,
      action: { label: '재고 확인', tab: 'inventory' },
    });
  }

  return insights;
}

/**
 * 발주 추천: minStockLevel 대비 부족한 품목
 */
function recommendOrders(materials: Material[]): Insight[] {
  const insights: Insight[] = [];

  const belowMin = materials.filter(m => m.minStockLevel > 0 && m.quantity < m.minStockLevel);

  if (belowMin.length > 0) {
    const names = belowMin.slice(0, 3).map(m => m.name).join(', ');
    const suffix = belowMin.length > 3 ? ` 외 ${belowMin.length - 3}개` : '';
    insights.push({
      type: 'recommendation',
      title: `${belowMin.length}개 품목 발주 추천`,
      description: `안전재고 미달: ${names}${suffix}`,
      action: { label: '발주 관리', tab: 'orders' },
    });
  }

  return insights;
}

/**
 * 이상 패턴 감지: 급격한 출고 증가
 */
function detectAnomalies(transactions: Transaction[]): Insight[] {
  const insights: Insight[] = [];
  const now = new Date();
  const thisWeekStart = getDaysAgo(7);
  const lastWeekStart = getDaysAgo(14);

  let thisWeekOut = 0;
  let lastWeekOut = 0;

  transactions.forEach(tx => {
    if (tx.deletedAt || tx.type !== TransactionType.OUTBOUND) return;
    const txDate = new Date(tx.date);
    const qty = tx.items.reduce((sum, i) => sum + i.quantity, 0);

    if (txDate >= thisWeekStart) {
      thisWeekOut += qty;
    } else if (txDate >= lastWeekStart && txDate < thisWeekStart) {
      lastWeekOut += qty;
    }
  });

  if (lastWeekOut > 0 && thisWeekOut > lastWeekOut * 1.5) {
    const increaseRate = Math.round((thisWeekOut / lastWeekOut) * 100);
    insights.push({
      type: 'anomaly',
      title: '출고량 급증 감지',
      description: `이번 주 출고량이 지난 주 대비 ${increaseRate}% (${lastWeekOut} → ${thisWeekOut})`,
      action: { label: '이력 확인', tab: 'history' },
    });
  }

  return insights;
}

/**
 * SlowMover 감지: 30일+ 출고 없는 재고 보유 품목
 */
function detectSlowMovers(materials: Material[], transactions: Transaction[]): Insight[] {
  const insights: Insight[] = [];
  const thirtyDaysAgo = getDaysAgo(30);

  // 최근 30일 출고된 자재 ID
  const recentlyUsed = new Set<string>();
  transactions.forEach(tx => {
    if (tx.deletedAt || tx.type !== TransactionType.OUTBOUND) return;
    if (new Date(tx.date) < thirtyDaysAgo) return;
    tx.items.forEach(item => recentlyUsed.add(item.materialId));
  });

  const slowMovers = materials.filter(m => m.quantity > 0 && !recentlyUsed.has(m.id));
  const totalQty = slowMovers.reduce((sum, m) => sum + m.quantity, 0);

  if (slowMovers.length > 0) {
    insights.push({
      type: 'info',
      title: `${slowMovers.length}개 품목 장기 미사용`,
      description: `30일 이상 출고 없는 재고 보유 품목 (총 ${totalQty.toLocaleString()}개)`,
      action: { label: '품목 확인', tab: 'inventory' },
    });
  }

  return insights;
}

/**
 * 모든 인사이트 생성
 */
export function generateInsights(
  materials: Material[],
  transactions: Transaction[],
  suppliers: Supplier[]
): Insight[] {
  return [
    ...predictStockDepletion(materials, transactions),
    ...recommendOrders(materials),
    ...detectAnomalies(transactions),
    ...detectSlowMovers(materials, transactions),
  ];
}
