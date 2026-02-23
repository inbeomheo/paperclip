# PipeMaster v2.5 업그레이드 구현 계획

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 보고서/분석 + 저재고 알림 + 감사 추적 + QR 스캔 + 사진 갤러리 + 엑셀 자동화를 추가하여 PipeMaster를 v2.5로 업그레이드

**Architecture:** 기존 데이터(materials/transactions/suppliers)에서 보고서 데이터를 파생(useMemo)하여 새 DB 테이블 없이 구현. 감사 로그만 별도 localStorage/Supabase 저장. PDF는 클라이언트 사이드 생성(pdf-lib). 바코드 스캔은 html5-qrcode.

**Tech Stack:** React 19, TypeScript, Vite 6, Recharts, TanStack Table, pdf-lib, ExcelJS, html5-qrcode

**설계 문서:** `docs/plans/2026-02-19-v25-upgrade-design.md`

**설계 변경 사항:** Material에 이미 `minStockLevel` 필드가 존재하므로 `safetyStock` 필드 추가 불필요. 기존 `minStockLevel`을 안전재고로 활용.

---

## Phase 1 (P1): 보고서 센터 + PDF + 저재고 알림

### Task 1: 보고서/감사 타입 정의

**Files:**
- Create: `src/types/report.ts`
- Create: `src/types/audit.ts`
- Modify: `src/types/index.ts`

**Step 1: `src/types/report.ts` 작성**

```typescript
import { MaterialCategory } from './common';

export interface ReportFilters {
  startDate: string;   // 'YYYY-MM-DD'
  endDate: string;
  category?: MaterialCategory;
  supplierId?: string;
}

export interface InventoryReportRow {
  materialId: string;
  materialName: string;
  spec: string;
  category: MaterialCategory;
  unit: string;
  openingStock: number;     // 기초재고
  totalInbound: number;     // 입고 합계
  totalOutbound: number;    // 출고 합계
  closingStock: number;     // 기말재고
  turnoverRate: number;     // 회전율 = 출고 / ((기초+기말)/2)
}

export interface PurchaseReportRow {
  supplierId: string;
  supplierName: string;
  orderCount: number;       // 발주 건수
  totalAmount: number;      // 총 금액
  avgLeadDays: number;      // 평균 리드타임
  onTimeRate: number;       // 납기 준수율 (%)
}

export interface CostReportRow {
  month: string;            // 'YYYY-MM'
  totalCost: number;        // 총 구매비용
  categoryBreakdown: Record<MaterialCategory, number>;
}

export interface ReportSummary {
  totalMaterials: number;
  totalInbound: number;
  totalOutbound: number;
  totalCost: number;
  lowStockCount: number;
}

export type ReportSubTab = 'inventory' | 'purchase' | 'cost';
```

**Step 2: `src/types/audit.ts` 작성**

```typescript
export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'RESTORE';
export type AuditEntityType = 'material' | 'transaction' | 'supplier';

export interface AuditChange {
  field: string;
  from: string;
  to: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string;
  entityName: string;
  changes: AuditChange[];
}
```

**Step 3: `src/types/index.ts`에 export 추가**

기존 export 목록 끝에 추가:

```typescript
export type { ReportFilters, InventoryReportRow, PurchaseReportRow, CostReportRow, ReportSummary, ReportSubTab } from './report';
export type { AuditAction, AuditEntityType, AuditChange, AuditEntry } from './audit';
```

**Step 4: 타입 체크**

Run: `npx tsc --noEmit`
Expected: 에러 없음

**Step 5: 커밋**

```bash
git add src/types/report.ts src/types/audit.ts src/types/index.ts
git commit -m "feat: 보고서 및 감사 로그 타입 정의"
```

---

### Task 2: useAlerts 훅 (저재고 알림)

**Files:**
- Create: `src/hooks/useAlerts.ts`
- Create: `src/__tests__/hooks/useAlerts.test.ts`

**Step 1: 테스트 작성**

```typescript
// src/__tests__/hooks/useAlerts.test.ts
import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useAlerts } from '@/hooks/useAlerts';
import { Material, MaterialCategory } from '@/types';

const makeMaterial = (overrides: Partial<Material> = {}): Material => ({
  id: '1',
  name: '테스트 자재',
  spec: '50A',
  category: MaterialCategory.PIPE,
  quantity: 10,
  unit: 'EA',
  minStockLevel: 5,
  maxStockLevel: 100,
  ...overrides,
});

describe('useAlerts', () => {
  it('재고가 minStockLevel 미만인 자재를 반환한다', () => {
    const materials = [
      makeMaterial({ id: '1', quantity: 3, minStockLevel: 5 }),  // 부족
      makeMaterial({ id: '2', quantity: 10, minStockLevel: 5 }), // 정상
      makeMaterial({ id: '3', quantity: 0, minStockLevel: 1 }),  // 부족
    ];
    const { result } = renderHook(() => useAlerts(materials));
    expect(result.current.lowStockMaterials).toHaveLength(2);
    expect(result.current.lowStockMaterials.map(m => m.id)).toEqual(['1', '3']);
  });

  it('minStockLevel이 0인 자재는 알림에서 제외한다', () => {
    const materials = [
      makeMaterial({ id: '1', quantity: 0, minStockLevel: 0 }),
    ];
    const { result } = renderHook(() => useAlerts(materials));
    expect(result.current.lowStockMaterials).toHaveLength(0);
  });

  it('softDelete된 자재는 제외한다', () => {
    const materials = [
      makeMaterial({ id: '1', quantity: 0, minStockLevel: 5, deletedAt: '2026-01-01' }),
    ];
    const { result } = renderHook(() => useAlerts(materials));
    expect(result.current.lowStockMaterials).toHaveLength(0);
  });

  it('lowStockCount를 올바르게 반환한다', () => {
    const materials = [
      makeMaterial({ id: '1', quantity: 2, minStockLevel: 5 }),
      makeMaterial({ id: '2', quantity: 1, minStockLevel: 3 }),
    ];
    const { result } = renderHook(() => useAlerts(materials));
    expect(result.current.lowStockCount).toBe(2);
  });
});
```

**Step 2: 테스트 실행 → 실패 확인**

Run: `npm test -- --run src/__tests__/hooks/useAlerts.test.ts`
Expected: FAIL (useAlerts 모듈 없음)

**Step 3: 훅 구현**

```typescript
// src/hooks/useAlerts.ts
import { useMemo } from 'react';
import { Material } from '../types';

export const useAlerts = (materials: Material[]) => {
  const lowStockMaterials = useMemo(() => {
    return materials.filter(
      m => !m.deletedAt && m.minStockLevel > 0 && m.quantity < m.minStockLevel
    );
  }, [materials]);

  return {
    lowStockMaterials,
    lowStockCount: lowStockMaterials.length,
  };
};
```

**Step 4: 테스트 실행 → 통과 확인**

Run: `npm test -- --run src/__tests__/hooks/useAlerts.test.ts`
Expected: PASS (4/4)

**Step 5: 커밋**

```bash
git add src/hooks/useAlerts.ts src/__tests__/hooks/useAlerts.test.ts
git commit -m "feat: 저재고 알림 훅 구현 및 테스트"
```

---

### Task 3: useReports 훅 (보고서 데이터 집계)

**Files:**
- Create: `src/hooks/useReports.ts`
- Create: `src/__tests__/hooks/useReports.test.ts`

**Step 1: 테스트 작성**

```typescript
// src/__tests__/hooks/useReports.test.ts
import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useReports } from '@/hooks/useReports';
import { Material, Transaction, Supplier, MaterialCategory, TransactionType } from '@/types';

const baseMaterial: Material = {
  id: 'm1', name: '배관 파이프', spec: '50A', category: MaterialCategory.PIPE,
  quantity: 100, unit: 'EA', minStockLevel: 10, maxStockLevel: 200,
};

const makeTransaction = (overrides: Partial<Transaction>): Transaction => ({
  id: 't1',
  type: TransactionType.INBOUND,
  items: [{ materialId: 'm1', materialName: '배관 파이프', quantity: 10, unit: 'EA' }],
  date: '2026-02-01T10:00:00Z',
  note: '',
  status: 'COMPLETED' as any,
  ...overrides,
} as Transaction);

const defaultFilters = { startDate: '2026-02-01', endDate: '2026-02-28' };

describe('useReports', () => {
  it('기간 내 입고/출고 합계를 계산한다', () => {
    const materials = [baseMaterial];
    const transactions = [
      makeTransaction({ id: 't1', type: TransactionType.INBOUND,
        items: [{ materialId: 'm1', materialName: '배관 파이프', quantity: 50, unit: 'EA' }],
        date: '2026-02-10T10:00:00Z' }),
      makeTransaction({ id: 't2', type: TransactionType.OUTBOUND,
        items: [{ materialId: 'm1', materialName: '배관 파이프', quantity: 20, unit: 'EA' }],
        date: '2026-02-15T10:00:00Z' }),
    ];

    const { result } = renderHook(() => useReports(materials, transactions, [], defaultFilters));
    expect(result.current.summary.totalInbound).toBe(50);
    expect(result.current.summary.totalOutbound).toBe(20);
  });

  it('기간 외 거래는 제외한다', () => {
    const materials = [baseMaterial];
    const transactions = [
      makeTransaction({ id: 't1', type: TransactionType.INBOUND,
        items: [{ materialId: 'm1', materialName: '배관 파이프', quantity: 50, unit: 'EA' }],
        date: '2026-01-15T10:00:00Z' }), // 기간 외
    ];

    const { result } = renderHook(() => useReports(materials, transactions, [], defaultFilters));
    expect(result.current.summary.totalInbound).toBe(0);
  });

  it('빈 데이터에서 에러 없이 동작한다', () => {
    const { result } = renderHook(() => useReports([], [], [], defaultFilters));
    expect(result.current.summary.totalMaterials).toBe(0);
    expect(result.current.inventoryRows).toEqual([]);
  });
});
```

**Step 2: 테스트 실행 → 실패 확인**

Run: `npm test -- --run src/__tests__/hooks/useReports.test.ts`
Expected: FAIL

**Step 3: 훅 구현**

```typescript
// src/hooks/useReports.ts
import { useMemo } from 'react';
import {
  Material, Transaction, Supplier, TransactionType,
  ReportFilters, InventoryReportRow, PurchaseReportRow, CostReportRow, ReportSummary,
} from '../types';

const isInRange = (dateStr: string, start: string, end: string): boolean => {
  const d = dateStr.slice(0, 10);
  return d >= start && d <= end;
};

export const useReports = (
  materials: Material[],
  transactions: Transaction[],
  suppliers: Supplier[],
  filters: ReportFilters,
) => {
  const filteredTxs = useMemo(() => {
    return transactions.filter(tx => {
      if (!isInRange(tx.date, filters.startDate, filters.endDate)) return false;
      if (filters.supplierId && tx.supplierId !== filters.supplierId) return false;
      return true;
    });
  }, [transactions, filters]);

  const summary: ReportSummary = useMemo(() => {
    const activeMaterials = materials.filter(m => !m.deletedAt);
    let totalInbound = 0;
    let totalOutbound = 0;
    let totalCost = 0;

    for (const tx of filteredTxs) {
      const qtySum = tx.items.reduce((s, item) => s + item.quantity, 0);
      if (tx.type === TransactionType.INBOUND || tx.type === TransactionType.RETURN) {
        totalInbound += qtySum;
      } else if (tx.type === TransactionType.OUTBOUND) {
        totalOutbound += qtySum;
      }
      // unitPrice가 있는 경우 비용 계산
      for (const item of tx.items) {
        if ((item as any).unitPrice) {
          totalCost += (item as any).unitPrice * item.quantity;
        }
      }
    }

    return {
      totalMaterials: activeMaterials.length,
      totalInbound,
      totalOutbound,
      totalCost,
      lowStockCount: activeMaterials.filter(m => m.minStockLevel > 0 && m.quantity < m.minStockLevel).length,
    };
  }, [materials, filteredTxs]);

  const inventoryRows: InventoryReportRow[] = useMemo(() => {
    const activeMaterials = materials.filter(m => !m.deletedAt);
    if (filters.category) {
      return computeInventoryRows(
        activeMaterials.filter(m => m.category === filters.category),
        filteredTxs
      );
    }
    return computeInventoryRows(activeMaterials, filteredTxs);
  }, [materials, filteredTxs, filters.category]);

  const purchaseRows: PurchaseReportRow[] = useMemo(() => {
    return computePurchaseRows(filteredTxs, suppliers);
  }, [filteredTxs, suppliers]);

  const costRows: CostReportRow[] = useMemo(() => {
    return computeCostRows(filteredTxs);
  }, [filteredTxs]);

  return { summary, inventoryRows, purchaseRows, costRows, filteredTxs };
};

function computeInventoryRows(materials: Material[], txs: Transaction[]): InventoryReportRow[] {
  // 자재별 입출고 집계 맵
  const inboundMap = new Map<string, number>();
  const outboundMap = new Map<string, number>();

  for (const tx of txs) {
    for (const item of tx.items) {
      if (tx.type === TransactionType.INBOUND || tx.type === TransactionType.RETURN) {
        inboundMap.set(item.materialId, (inboundMap.get(item.materialId) ?? 0) + item.quantity);
      } else if (tx.type === TransactionType.OUTBOUND) {
        outboundMap.set(item.materialId, (outboundMap.get(item.materialId) ?? 0) + item.quantity);
      }
    }
  }

  return materials.map(m => {
    const totalInbound = inboundMap.get(m.id) ?? 0;
    const totalOutbound = outboundMap.get(m.id) ?? 0;
    // 기초재고 = 현재재고 - 입고 + 출고 (역산)
    const openingStock = m.quantity - totalInbound + totalOutbound;
    const closingStock = m.quantity;
    const avgStock = (openingStock + closingStock) / 2;
    const turnoverRate = avgStock > 0 ? totalOutbound / avgStock : 0;

    return {
      materialId: m.id,
      materialName: m.name,
      spec: m.spec,
      category: m.category,
      unit: m.unit,
      openingStock,
      totalInbound,
      totalOutbound,
      closingStock,
      turnoverRate: Math.round(turnoverRate * 100) / 100,
    };
  });
}

function computePurchaseRows(txs: Transaction[], suppliers: Supplier[]): PurchaseReportRow[] {
  const supplierMap = new Map<string, { count: number; amount: number; leadDays: number[]; onTime: number; total: number }>();

  const orderTxs = txs.filter(tx => tx.type === TransactionType.ORDER);
  for (const tx of orderTxs) {
    const sid = tx.supplierId ?? 'unknown';
    const entry = supplierMap.get(sid) ?? { count: 0, amount: 0, leadDays: [], onTime: 0, total: 0 };
    entry.count++;
    entry.total++;
    for (const item of tx.items) {
      if ((item as any).unitPrice) {
        entry.amount += (item as any).unitPrice * item.quantity;
      }
    }
    supplierMap.set(sid, entry);
  }

  const supplierNameMap = new Map(suppliers.map(s => [s.id, s.name]));

  return Array.from(supplierMap.entries()).map(([sid, data]) => ({
    supplierId: sid,
    supplierName: supplierNameMap.get(sid) ?? '미등록 거래처',
    orderCount: data.count,
    totalAmount: data.amount,
    avgLeadDays: data.leadDays.length > 0
      ? Math.round(data.leadDays.reduce((a, b) => a + b, 0) / data.leadDays.length)
      : 0,
    onTimeRate: data.total > 0 ? Math.round((data.onTime / data.total) * 100) : 0,
  }));
}

function computeCostRows(txs: Transaction[]): CostReportRow[] {
  const monthMap = new Map<string, { total: number; categories: Record<string, number> }>();

  const costTxs = txs.filter(tx =>
    tx.type === TransactionType.ORDER || tx.type === TransactionType.INBOUND
  );

  for (const tx of costTxs) {
    const month = tx.date.slice(0, 7);
    const entry = monthMap.get(month) ?? { total: 0, categories: {} };
    for (const item of tx.items) {
      const cost = ((item as any).unitPrice ?? 0) * item.quantity;
      entry.total += cost;
      // 카테고리는 materialName 기반으로 추후 매핑 가능
    }
    monthMap.set(month, entry);
  }

  return Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({
      month,
      totalCost: data.total,
      categoryBreakdown: data.categories as any,
    }));
}
```

**Step 4: 테스트 실행 → 통과 확인**

Run: `npm test -- --run src/__tests__/hooks/useReports.test.ts`
Expected: PASS (3/3)

**Step 5: 커밋**

```bash
git add src/hooks/useReports.ts src/__tests__/hooks/useReports.test.ts
git commit -m "feat: 보고서 데이터 집계 훅 구현 및 테스트"
```

---

### Task 4: ReportFilters 컴포넌트

**Files:**
- Create: `src/components/reports/ReportFilters.tsx`

**Step 1: 컴포넌트 작성**

```typescript
// src/components/reports/ReportFilters.tsx
import React from 'react';
import { BTN } from '../../utils';
import { MaterialCategory, ReportFilters as ReportFiltersType, Supplier } from '../../types';

interface Props {
  filters: ReportFiltersType;
  suppliers: Supplier[];
  onFiltersChange: (filters: ReportFiltersType) => void;
  onExportPDF: () => void;
  onExportExcel: () => void;
}

const ReportFiltersBar: React.FC<Props> = ({ filters, suppliers, onFiltersChange, onExportPDF, onExportExcel }) => {
  return (
    <div className="flex flex-wrap items-center gap-3 p-4 bg-white/60 dark:bg-dark-surface/60 backdrop-blur-lg rounded-2xl">
      <div className="flex items-center gap-2">
        <label className="text-xs font-medium text-slate-500 dark:text-slate-400">기간</label>
        <input
          type="date"
          value={filters.startDate}
          onChange={e => onFiltersChange({ ...filters, startDate: e.target.value })}
          className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-dark-elevated"
        />
        <span className="text-slate-400">~</span>
        <input
          type="date"
          value={filters.endDate}
          onChange={e => onFiltersChange({ ...filters, endDate: e.target.value })}
          className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-dark-elevated"
        />
      </div>

      <select
        value={filters.category ?? ''}
        onChange={e => onFiltersChange({ ...filters, category: e.target.value as MaterialCategory || undefined })}
        className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-dark-elevated"
      >
        <option value="">전체 카테고리</option>
        {Object.entries(MaterialCategory).map(([key, val]) => (
          <option key={key} value={val}>{val}</option>
        ))}
      </select>

      <select
        value={filters.supplierId ?? ''}
        onChange={e => onFiltersChange({ ...filters, supplierId: e.target.value || undefined })}
        className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-dark-elevated"
      >
        <option value="">전체 거래처</option>
        {suppliers.map(s => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>

      <div className="ml-auto flex gap-2">
        <button onClick={onExportPDF} className={`${BTN.secondary} ${BTN.sm}`}>
          PDF 내보내기
        </button>
        <button onClick={onExportExcel} className={`${BTN.secondary} ${BTN.sm}`}>
          Excel 내보내기
        </button>
      </div>
    </div>
  );
};

export default ReportFiltersBar;
```

**Step 2: 타입 체크**

Run: `npx tsc --noEmit`
Expected: 에러 없음

**Step 3: 커밋**

```bash
git add src/components/reports/ReportFilters.tsx
git commit -m "feat: 보고서 필터 바 컴포넌트"
```

---

### Task 5: InventoryReport 서브탭

**Files:**
- Create: `src/components/reports/InventoryReport.tsx`

**Step 1: 컴포넌트 작성**

재고 현황 보고서 — 요약 카드 + 재고 추이 Area 차트 + 자재별 상세 테이블.
Recharts `AreaChart`와 `BarChart` 활용. 디자인 토큰 `CARD` 사용.

```typescript
// src/components/reports/InventoryReport.tsx
import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { CARD } from '../../utils';
import { InventoryReportRow, ReportSummary } from '../../types';

interface Props {
  summary: ReportSummary;
  rows: InventoryReportRow[];
}

const InventoryReport: React.FC<Props> = ({ summary, rows }) => {
  // 상위 10개 자재 (출고량 기준)
  const top10 = [...rows].sort((a, b) => b.totalOutbound - a.totalOutbound).slice(0, 10);

  return (
    <div className="space-y-6">
      {/* 요약 카드 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <SummaryCard label="총 자재" value={summary.totalMaterials} unit="종" />
        <SummaryCard label="총 입고" value={summary.totalInbound} unit="건" />
        <SummaryCard label="총 출고" value={summary.totalOutbound} unit="건" />
        <SummaryCard label="저재고 경고" value={summary.lowStockCount} unit="종" variant="danger" />
      </div>

      {/* 출고 상위 10 자재 차트 */}
      {top10.length > 0 && (
        <div className={CARD.base + ' p-6'}>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">출고 상위 10 자재</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={top10}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="materialName" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="totalOutbound" fill="#6366f1" name="출고" radius={[4, 4, 0, 0]} />
              <Bar dataKey="totalInbound" fill="#22c55e" name="입고" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* 상세 테이블 */}
      <div className={CARD.base + ' overflow-x-auto'}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-white/10">
              <th className="text-left p-3 font-medium text-slate-500">자재명</th>
              <th className="text-left p-3 font-medium text-slate-500">규격</th>
              <th className="text-right p-3 font-medium text-slate-500">기초재고</th>
              <th className="text-right p-3 font-medium text-slate-500">입고</th>
              <th className="text-right p-3 font-medium text-slate-500">출고</th>
              <th className="text-right p-3 font-medium text-slate-500">기말재고</th>
              <th className="text-right p-3 font-medium text-slate-500">회전율</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={7} className="text-center p-8 text-slate-400">데이터 없음</td></tr>
            ) : (
              rows.map(row => (
                <tr key={row.materialId} className="border-b border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5">
                  <td className="p-3">{row.materialName}</td>
                  <td className="p-3 text-slate-500">{row.spec}</td>
                  <td className="p-3 text-right">{row.openingStock}</td>
                  <td className="p-3 text-right text-green-600">+{row.totalInbound}</td>
                  <td className="p-3 text-right text-red-500">-{row.totalOutbound}</td>
                  <td className="p-3 text-right font-semibold">{row.closingStock}</td>
                  <td className="p-3 text-right">{row.turnoverRate}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const SummaryCard: React.FC<{ label: string; value: number; unit: string; variant?: 'danger' }> = ({ label, value, unit, variant }) => (
  <div className={`${CARD.base} p-4 text-center`}>
    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{label}</p>
    <p className={`text-2xl font-bold ${variant === 'danger' && value > 0 ? 'text-red-500' : 'text-slate-800 dark:text-white'}`}>
      {value.toLocaleString()}
    </p>
    <p className="text-xs text-slate-400">{unit}</p>
  </div>
);

export default InventoryReport;
```

**Step 2: 타입 체크**

Run: `npx tsc --noEmit`
Expected: 에러 없음

**Step 3: 커밋**

```bash
git add src/components/reports/InventoryReport.tsx
git commit -m "feat: 월별 재고 보고서 컴포넌트"
```

---

### Task 6: PurchaseReport + CostReport 서브탭

**Files:**
- Create: `src/components/reports/PurchaseReport.tsx`
- Create: `src/components/reports/CostReport.tsx`

**Step 1: PurchaseReport 작성**

발주/구매 분석 — 거래처별 발주 건수, 금액, 리드타임 테이블 + 파이 차트.

```typescript
// src/components/reports/PurchaseReport.tsx
import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { CARD } from '../../utils';
import { PurchaseReportRow } from '../../types';

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#14b8a6'];

interface Props {
  rows: PurchaseReportRow[];
}

const PurchaseReport: React.FC<Props> = ({ rows }) => {
  const sortedByAmount = [...rows].sort((a, b) => b.totalAmount - a.totalAmount);

  return (
    <div className="space-y-6">
      {/* 거래처별 발주금액 차트 */}
      {rows.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className={CARD.base + ' p-6'}>
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">거래처별 발주 금액</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={sortedByAmount} dataKey="totalAmount" nameKey="supplierName" cx="50%" cy="50%" outerRadius={90} label>
                  {sortedByAmount.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => v.toLocaleString() + '원'} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className={CARD.base + ' p-6'}>
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">거래처별 발주 건수</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={sortedByAmount}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="supplierName" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="orderCount" fill="#6366f1" name="발주 건수" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 상세 테이블 */}
      <div className={CARD.base + ' overflow-x-auto'}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-white/10">
              <th className="text-left p-3 font-medium text-slate-500">거래처</th>
              <th className="text-right p-3 font-medium text-slate-500">발주 건수</th>
              <th className="text-right p-3 font-medium text-slate-500">총 금액</th>
              <th className="text-right p-3 font-medium text-slate-500">평균 리드타임</th>
              <th className="text-right p-3 font-medium text-slate-500">납기 준수율</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={5} className="text-center p-8 text-slate-400">데이터 없음</td></tr>
            ) : (
              sortedByAmount.map(row => (
                <tr key={row.supplierId} className="border-b border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5">
                  <td className="p-3">{row.supplierName}</td>
                  <td className="p-3 text-right">{row.orderCount}건</td>
                  <td className="p-3 text-right font-semibold">{row.totalAmount.toLocaleString()}원</td>
                  <td className="p-3 text-right">{row.avgLeadDays}일</td>
                  <td className="p-3 text-right">{row.onTimeRate}%</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PurchaseReport;
```

**Step 2: CostReport 작성**

비용 추이 — 월별 구매비용 추이 Area 차트 + 테이블.

```typescript
// src/components/reports/CostReport.tsx
import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { CARD } from '../../utils';
import { CostReportRow } from '../../types';

interface Props {
  rows: CostReportRow[];
  totalCost: number;
}

const CostReport: React.FC<Props> = ({ rows, totalCost }) => {
  return (
    <div className="space-y-6">
      {/* 총 비용 요약 */}
      <div className={CARD.base + ' p-6 text-center'}>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">기간 내 총 구매비용</p>
        <p className="text-3xl font-bold text-slate-800 dark:text-white">{totalCost.toLocaleString()}원</p>
      </div>

      {/* 월별 비용 추이 차트 */}
      {rows.length > 0 && (
        <div className={CARD.base + ' p-6'}>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">월별 구매비용 추이</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={rows}>
              <defs>
                <linearGradient id="costGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => (v / 10000).toFixed(0) + '만'} />
              <Tooltip formatter={(v: number) => v.toLocaleString() + '원'} />
              <Area type="monotone" dataKey="totalCost" stroke="#6366f1" fill="url(#costGradient)" name="구매비용" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* 월별 테이블 */}
      <div className={CARD.base + ' overflow-x-auto'}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-white/10">
              <th className="text-left p-3 font-medium text-slate-500">월</th>
              <th className="text-right p-3 font-medium text-slate-500">구매비용</th>
              <th className="text-right p-3 font-medium text-slate-500">전월 대비</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={3} className="text-center p-8 text-slate-400">데이터 없음</td></tr>
            ) : (
              rows.map((row, i) => {
                const prev = i > 0 ? rows[i - 1].totalCost : 0;
                const diff = prev > 0 ? ((row.totalCost - prev) / prev * 100) : 0;
                return (
                  <tr key={row.month} className="border-b border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5">
                    <td className="p-3">{row.month}</td>
                    <td className="p-3 text-right font-semibold">{row.totalCost.toLocaleString()}원</td>
                    <td className={`p-3 text-right ${diff > 0 ? 'text-red-500' : diff < 0 ? 'text-green-600' : 'text-slate-400'}`}>
                      {i === 0 ? '-' : `${diff > 0 ? '+' : ''}${diff.toFixed(1)}%`}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CostReport;
```

**Step 3: 타입 체크**

Run: `npx tsc --noEmit`
Expected: 에러 없음

**Step 4: 커밋**

```bash
git add src/components/reports/PurchaseReport.tsx src/components/reports/CostReport.tsx
git commit -m "feat: 발주 분석 및 비용 추이 보고서 컴포넌트"
```

---

### Task 7: ReportCenter 메인 컴포넌트 + App.tsx 통합

**Files:**
- Create: `src/components/reports/ReportCenter.tsx`
- Create: `src/components/reports/index.ts`
- Modify: `src/App.tsx` (3곳: 타입유니온, tabMap, 렌더링 블록)
- Modify: `src/components/AppLayout.tsx` (사이드바 nav 항목 추가)

**Step 1: ReportCenter 작성**

```typescript
// src/components/reports/ReportCenter.tsx
import React, { useState, useMemo } from 'react';
import { CARD, BTN } from '../../utils';
import { useReports } from '../../hooks/useReports';
import { useAlerts } from '../../hooks/useAlerts';
import { Material, Transaction, Supplier, ReportFilters, ReportSubTab } from '../../types';
import ReportFiltersBar from './ReportFilters';
import InventoryReport from './InventoryReport';
import PurchaseReport from './PurchaseReport';
import CostReport from './CostReport';

interface Props {
  materials: Material[];
  transactions: Transaction[];
  suppliers: Supplier[];
}

const SUB_TABS: { key: ReportSubTab; label: string }[] = [
  { key: 'inventory', label: '재고 현황' },
  { key: 'purchase', label: '발주 분석' },
  { key: 'cost', label: '비용 추이' },
];

const ReportCenter: React.FC<Props> = ({ materials, transactions, suppliers }) => {
  const [subTab, setSubTab] = useState<ReportSubTab>('inventory');

  // 기본 필터: 이번 달
  const now = new Date();
  const firstDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const lastDayStr = `${lastDay.getFullYear()}-${String(lastDay.getMonth() + 1).padStart(2, '0')}-${String(lastDay.getDate()).padStart(2, '0')}`;

  const [filters, setFilters] = useState<ReportFilters>({
    startDate: firstDay,
    endDate: lastDayStr,
  });

  const { summary, inventoryRows, purchaseRows, costRows } = useReports(
    materials, transactions, suppliers, filters
  );

  const handleExportPDF = async () => {
    // Task 8에서 구현
    const { showToast } = await import('../../utils/toast');
    showToast('PDF 내보내기 준비 중...', 'info');
  };

  const handleExportExcel = async () => {
    // Task 11(P3)에서 구현
    const { showToast } = await import('../../utils/toast');
    showToast('Excel 내보내기 준비 중...', 'info');
  };

  return (
    <div className="space-y-6">
      {/* 필터 바 */}
      <ReportFiltersBar
        filters={filters}
        suppliers={suppliers}
        onFiltersChange={setFilters}
        onExportPDF={handleExportPDF}
        onExportExcel={handleExportExcel}
      />

      {/* 서브 탭 */}
      <div className="flex gap-1 p-1 bg-slate-100 dark:bg-white/5 rounded-xl w-fit">
        {SUB_TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setSubTab(tab.key)}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
              subTab === tab.key
                ? 'bg-white dark:bg-dark-elevated shadow-sm text-slate-800 dark:text-white'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 서브탭 콘텐츠 */}
      {subTab === 'inventory' && <InventoryReport summary={summary} rows={inventoryRows} />}
      {subTab === 'purchase' && <PurchaseReport rows={purchaseRows} />}
      {subTab === 'cost' && <CostReport rows={costRows} totalCost={summary.totalCost} />}
    </div>
  );
};

export default ReportCenter;
```

**Step 2: index.ts barrel 파일**

```typescript
// src/components/reports/index.ts
export { default as ReportCenter } from './ReportCenter';
```

**Step 3: App.tsx 수정 — 3곳**

1. `activeTab` 타입 유니온에 `'reports'` 추가
2. `tabMap`에 `'0': 'reports'` 추가
3. 렌더링 블록에 ReportCenter 추가

**Step 4: AppLayout.tsx — 사이드바 nav에 "보고서" 항목 추가**

기존 사이드바 nav 항목 패턴을 따라 `BarChart3` (lucide-react) 아이콘과 함께 추가.

**Step 5: 빌드 확인**

Run: `npm run build`
Expected: 빌드 성공

**Step 6: 커밋**

```bash
git add src/components/reports/ src/App.tsx src/components/AppLayout.tsx
git commit -m "feat: 보고서 센터 탭 통합 (재고/발주/비용 3개 서브탭)"
```

---

### Task 8: PDF 보고서 서비스

**Files:**
- Create: `src/services/reportService.ts`

**Step 1: PDF 생성 서비스 작성**

```typescript
// src/services/reportService.ts
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { InventoryReportRow, PurchaseReportRow, ReportSummary } from '../types';

interface PdfReportOptions {
  title: string;
  period: string;
  summary: ReportSummary;
  inventoryRows?: InventoryReportRow[];
  purchaseRows?: PurchaseReportRow[];
}

export const generateReportPDF = async (options: PdfReportOptions): Promise<Uint8Array> => {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);

  // 표지 페이지
  const coverPage = doc.addPage([595, 842]); // A4
  coverPage.drawText(options.title, {
    x: 50, y: 700, size: 28, font: boldFont, color: rgb(0.1, 0.1, 0.1),
  });
  coverPage.drawText(options.period, {
    x: 50, y: 660, size: 14, font, color: rgb(0.4, 0.4, 0.4),
  });
  coverPage.drawText(`Generated: ${new Date().toLocaleDateString('ko-KR')}`, {
    x: 50, y: 630, size: 10, font, color: rgb(0.6, 0.6, 0.6),
  });

  // 요약 페이지
  const summaryPage = doc.addPage([595, 842]);
  let y = 780;
  summaryPage.drawText('Summary', { x: 50, y, size: 20, font: boldFont });
  y -= 40;

  const summaryItems = [
    ['Total Materials', String(options.summary.totalMaterials)],
    ['Total Inbound', String(options.summary.totalInbound)],
    ['Total Outbound', String(options.summary.totalOutbound)],
    ['Total Cost', options.summary.totalCost.toLocaleString() + ' KRW'],
    ['Low Stock Alerts', String(options.summary.lowStockCount)],
  ];

  for (const [label, value] of summaryItems) {
    summaryPage.drawText(label, { x: 50, y, size: 11, font, color: rgb(0.4, 0.4, 0.4) });
    summaryPage.drawText(value, { x: 250, y, size: 11, font: boldFont });
    y -= 25;
  }

  // 재고 상세 테이블 (있는 경우)
  if (options.inventoryRows && options.inventoryRows.length > 0) {
    let page = doc.addPage([595, 842]);
    y = 780;
    page.drawText('Inventory Detail', { x: 50, y, size: 16, font: boldFont });
    y -= 30;

    // 헤더
    const headers = ['Name', 'Spec', 'Opening', 'In', 'Out', 'Closing'];
    const xPositions = [50, 180, 280, 340, 400, 460];
    headers.forEach((h, i) => {
      page.drawText(h, { x: xPositions[i], y, size: 9, font: boldFont, color: rgb(0.4, 0.4, 0.4) });
    });
    y -= 20;

    for (const row of options.inventoryRows) {
      if (y < 50) {
        page = doc.addPage([595, 842]);
        y = 780;
      }
      const values = [row.materialName, row.spec, String(row.openingStock), String(row.totalInbound), String(row.totalOutbound), String(row.closingStock)];
      values.forEach((v, i) => {
        page.drawText(v.slice(0, 20), { x: xPositions[i], y, size: 9, font });
      });
      y -= 18;
    }
  }

  return doc.save();
};

export const downloadPDF = (pdfBytes: Uint8Array, filename: string) => {
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};
```

**Step 2: ReportCenter의 handleExportPDF 연결**

ReportCenter.tsx의 `handleExportPDF`를 실제 `generateReportPDF` + `downloadPDF` 호출로 교체.

**Step 3: 타입 체크 + 빌드**

Run: `npx tsc --noEmit && npm run build`
Expected: 에러 없음

**Step 4: 커밋**

```bash
git add src/services/reportService.ts src/components/reports/ReportCenter.tsx
git commit -m "feat: PDF 보고서 생성 서비스 구현"
```

---

### Task 9: LowStockAlert 대시보드 카드

**Files:**
- Create: `src/components/alerts/LowStockAlert.tsx`
- Modify: `src/components/Dashboard.tsx` (저재고 경고 카드 추가)

**Step 1: LowStockAlert 컴포넌트 작성**

```typescript
// src/components/alerts/LowStockAlert.tsx
import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { CARD } from '../../utils';
import { Material } from '../../types';

interface Props {
  materials: Material[];
  onNavigate: (tab: 'inventory') => void;
}

const LowStockAlert: React.FC<Props> = ({ materials, onNavigate }) => {
  if (materials.length === 0) return null;

  return (
    <div className={`${CARD.base} p-4 border-l-4 border-red-500`}>
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle className="w-5 h-5 text-red-500" />
        <h3 className="text-sm font-semibold text-red-600 dark:text-red-400">
          저재고 경고 ({materials.length}건)
        </h3>
      </div>
      <div className="space-y-2">
        {materials.slice(0, 5).map(m => (
          <div key={m.id} className="flex justify-between items-center text-sm">
            <span className="text-slate-700 dark:text-slate-200">{m.name} ({m.spec})</span>
            <span className="text-red-500 font-medium">
              {m.quantity} / {m.minStockLevel} {m.unit}
            </span>
          </div>
        ))}
        {materials.length > 5 && (
          <button
            onClick={() => onNavigate('inventory')}
            className="text-xs text-brand-500 hover:underline"
          >
            +{materials.length - 5}건 더 보기
          </button>
        )}
      </div>
    </div>
  );
};

export default LowStockAlert;
```

**Step 2: Dashboard.tsx에 LowStockAlert 추가**

Dashboard의 기존 카드 그리드 상단에 `useAlerts(materials).lowStockMaterials`를 전달하여 LowStockAlert 렌더링.

**Step 3: 빌드 확인**

Run: `npm run build`
Expected: 빌드 성공

**Step 4: 커밋**

```bash
git add src/components/alerts/LowStockAlert.tsx src/components/Dashboard.tsx
git commit -m "feat: 대시보드에 저재고 경고 카드 추가"
```

---

## Phase 2 (P2): 대시보드 강화 + 감사 추적 + QR 스캔

### Task 10: 대시보드 분석 차트 강화

**Files:**
- Modify: `src/components/Dashboard.tsx`

**Step 1: ABC 분석 + 재고 회전율 차트 추가**

Dashboard의 기존 `allStats` useMemo를 확장하여:
- **ABC 분석**: 출고 금액 기준 A(상위20%)/B(중간30%)/C(하위50%) 분류
- **재고 회전율 Top 5**: 출고량/평균재고 상위 자재
- **거래처별 발주 통계**: Pie 차트

기존 대시보드 하단에 새 섹션으로 추가. Recharts 활용.

**Step 2: 빌드 확인**

Run: `npm run build`
Expected: 빌드 성공

**Step 3: 커밋**

```bash
git add src/components/Dashboard.tsx
git commit -m "feat: 대시보드에 ABC 분석, 회전율, 거래처 통계 추가"
```

---

### Task 11: useAuditLog 훅 (감사 추적)

**Files:**
- Create: `src/hooks/useAuditLog.ts`
- Create: `src/__tests__/hooks/useAuditLog.test.ts`

**Step 1: 테스트 작성**

```typescript
// src/__tests__/hooks/useAuditLog.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAuditLog } from '@/hooks/useAuditLog';

describe('useAuditLog', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('로그를 추가하고 조회할 수 있다', () => {
    const { result } = renderHook(() => useAuditLog());

    act(() => {
      result.current.addLog({
        action: 'CREATE',
        entityType: 'material',
        entityId: 'm1',
        entityName: '테스트 자재',
        changes: [],
      });
    });

    expect(result.current.logs).toHaveLength(1);
    expect(result.current.logs[0].entityName).toBe('테스트 자재');
  });

  it('6개월 이전 로그를 자동 정리한다', () => {
    const { result } = renderHook(() => useAuditLog());

    // 오래된 로그 직접 삽입
    const oldDate = new Date();
    oldDate.setMonth(oldDate.getMonth() - 7);
    const oldLog = {
      id: 'old',
      timestamp: oldDate.toISOString(),
      action: 'CREATE' as const,
      entityType: 'material' as const,
      entityId: 'x',
      entityName: 'old',
      changes: [],
    };
    localStorage.setItem('audit_log', JSON.stringify([oldLog]));

    // 새 로그 추가 시 정리 트리거
    act(() => {
      result.current.addLog({
        action: 'CREATE',
        entityType: 'material',
        entityId: 'm2',
        entityName: '새 자재',
        changes: [],
      });
    });

    // 오래된 로그 제거, 새 로그만 남음
    expect(result.current.logs.every(l => l.entityName !== 'old')).toBe(true);
  });
});
```

**Step 2: 테스트 실행 → 실패 확인**

Run: `npm test -- --run src/__tests__/hooks/useAuditLog.test.ts`
Expected: FAIL

**Step 3: 훅 구현**

```typescript
// src/hooks/useAuditLog.ts
import { useState, useCallback, useEffect } from 'react';
import { AuditEntry, AuditAction, AuditEntityType, AuditChange } from '../types';

const STORAGE_KEY = 'audit_log';
const MAX_AGE_MONTHS = 6;

interface AddLogParams {
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string;
  entityName: string;
  changes: AuditChange[];
}

export const useAuditLog = () => {
  const [logs, setLogs] = useState<AuditEntry[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const cleanup = useCallback((entries: AuditEntry[]): AuditEntry[] => {
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - MAX_AGE_MONTHS);
    return entries.filter(e => new Date(e.timestamp) > cutoff);
  }, []);

  const addLog = useCallback((params: AddLogParams) => {
    setLogs(prev => {
      const entry: AuditEntry = {
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        ...params,
      };
      const cleaned = cleanup([entry, ...prev]);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
      return cleaned;
    });
  }, [cleanup]);

  const clearLogs = useCallback(() => {
    setLogs([]);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return { logs, addLog, clearLogs };
};
```

**Step 4: 테스트 실행 → 통과 확인**

Run: `npm test -- --run src/__tests__/hooks/useAuditLog.test.ts`
Expected: PASS (2/2)

**Step 5: 커밋**

```bash
git add src/hooks/useAuditLog.ts src/__tests__/hooks/useAuditLog.test.ts
git commit -m "feat: 감사 추적 훅 구현 및 테스트"
```

---

### Task 12: AuditLog UI 컴포넌트

**Files:**
- Create: `src/components/audit/AuditLog.tsx`

**Step 1: 감사 로그 뷰어 작성**

최근 변경 이력을 시간순으로 보여주는 카드. Dashboard 하단 또는 별도 모달에 배치.
액션 유형별 색상 배지, 엔티티 유형 필터, 변경 내용 펼치기/접기.

**Step 2: Dashboard 또는 보고서 센터에 통합**

**Step 3: 커밋**

```bash
git add src/components/audit/AuditLog.tsx
git commit -m "feat: 감사 추적 UI 컴포넌트"
```

---

### Task 13: useInventoryData에 감사 로깅 래퍼 추가

**Files:**
- Modify: `src/hooks/useInventoryData.ts`

**Step 1: CRUD 함수에 auditLog.addLog 호출 추가**

`addMaterial`, `updateMaterial`, `deleteMaterial`, `addTransaction`, `updateTransaction`, `deleteTransaction` 등의 함수에 감사 로그 기록을 추가. useAuditLog 훅을 useInventoryData 내부에서 호출.

변경 전후 값 비교를 위해 `updateMaterial` 시 `changes` 배열 생성.

**Step 2: 기존 테스트가 깨지지 않는지 확인**

Run: `npm test -- --run`
Expected: 모든 기존 테스트 PASS

**Step 3: 커밋**

```bash
git add src/hooks/useInventoryData.ts
git commit -m "feat: CRUD 작업에 감사 로그 자동 기록"
```

---

### Task 14: html5-qrcode 설치 + QuickScanTransaction

**Files:**
- Create: `src/components/scanner/QuickScanTransaction.tsx`
- Modify: `package.json` (html5-qrcode 추가)

**Step 1: 패키지 설치**

Run: `npm install html5-qrcode`

**Step 2: QR 스캔 → 입출고 컴포넌트 작성**

```typescript
// src/components/scanner/QuickScanTransaction.tsx
// 1. html5-qrcode로 카메라 스캔
// 2. QR 코드에서 materialId 추출
// 3. materials 배열에서 매칭
// 4. 입고/출고 선택 UI
// 5. 수량 입력
// 6. addTransaction 호출
// 7. 카메라 접근 거부 시 수동 입력 폴백 (materialId 텍스트 입력)
```

**Step 3: 모바일 MobileScan.tsx 교체 또는 통합**

기존 `MobileScan.tsx`의 간단한 스캔 기능을 QuickScanTransaction으로 교체.
데스크톱에서도 접근 가능하도록 보고서 탭 또는 커맨드 팔레트에서 호출 가능.

**Step 4: vite.config.ts manualChunks에 html5-qrcode 추가**

```typescript
'vendor-qrcode': ['html5-qrcode'],
```

**Step 5: 빌드 확인**

Run: `npm run build`
Expected: 빌드 성공

**Step 6: 커밋**

```bash
git add src/components/scanner/ package.json package-lock.json vite.config.ts
git commit -m "feat: QR 스캔 기반 빠른 입출고 기능"
```

---

## Phase 3 (P3): 사진 갤러리 + 엑셀 자동화

### Task 15: MaterialGallery 사진 갤러리

**Files:**
- Create: `src/components/gallery/MaterialGallery.tsx`
- Modify: `src/components/MaterialDetailPanel.tsx` (갤러리 섹션 추가)

**Step 1: 갤러리 컴포넌트 작성**

자재별 다중 사진 관리:
- Firebase Storage 활용 (기존 `uploadImage` 함수 재사용)
- 사진 추가/삭제/순서 변경
- 라이트박스 미리보기
- Material 타입에 `imageUrls?: string[]` 필드 추가 (optional, 하위호환)

**Step 2: MaterialDetailPanel에 갤러리 섹션 추가**

Split View의 우측 상세 패널에 사진 갤러리 표시.

**Step 3: 커밋**

```bash
git add src/components/gallery/ src/components/MaterialDetailPanel.tsx src/types/material.ts
git commit -m "feat: 자재 사진 갤러리 기능"
```

---

### Task 16: 엑셀 보고서 자동화

**Files:**
- Create: `src/services/excelReportService.ts`
- Modify: `src/components/reports/ReportCenter.tsx` (Excel 내보내기 연결)

**Step 1: 엑셀 보고서 서비스 작성**

```typescript
// src/services/excelReportService.ts
// ExcelJS (동적 import) 활용
// 시트 3개: 재고 현황, 발주 분석, 비용 추이
// 헤더 스타일링, 열 너비 자동조정, 합계 행
// 기존 ExportModal의 ExcelJS 패턴 그대로 따름
```

**Step 2: ReportCenter의 handleExportExcel 연결**

**Step 3: 빌드 확인**

Run: `npm run build`
Expected: 빌드 성공

**Step 4: 커밋**

```bash
git add src/services/excelReportService.ts src/components/reports/ReportCenter.tsx
git commit -m "feat: 엑셀 보고서 자동 생성 서비스"
```

---

### Task 17: E2E 테스트 + 최종 검증

**Files:**
- Create: `tests/reports.spec.ts`

**Step 1: Playwright E2E 테스트 작성**

```typescript
// tests/reports.spec.ts
import { test, expect } from '@playwright/test';

test.describe('보고서 센터', () => {
  test('보고서 탭으로 이동할 수 있다', async ({ page }) => {
    await page.goto('http://localhost:3000');
    // 사이드바에서 보고서 클릭
    await page.click('text=보고서');
    await expect(page.locator('text=재고 현황')).toBeVisible();
    await expect(page.locator('text=발주 분석')).toBeVisible();
    await expect(page.locator('text=비용 추이')).toBeVisible();
  });

  test('서브탭 전환이 동작한다', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.click('text=보고서');
    await page.click('text=발주 분석');
    await expect(page.locator('text=거래처')).toBeVisible();
  });

  test('필터 변경이 동작한다', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.click('text=보고서');
    // 날짜 필터 변경
    const dateInputs = page.locator('input[type="date"]');
    await expect(dateInputs).toHaveCount(2);
  });
});
```

**Step 2: 전체 테스트 실행**

Run: `npm test -- --run && npm run build`
Expected: 모든 단위 테스트 PASS + 빌드 성공

**Step 3: E2E 테스트 실행**

Run: `npx playwright test tests/reports.spec.ts`
Expected: PASS

**Step 4: 최종 커밋**

```bash
git add tests/reports.spec.ts
git commit -m "test: 보고서 센터 E2E 테스트 추가"
```

---

### Task 18: changelog + 버전 업데이트

**Files:**
- Modify: `src/data/changelog.ts` (v2.5.0 엔트리 추가)
- Modify: `package.json` (version: "2.5.0")

**Step 1: changelog 추가**

v2.5.0 변경 사항:
- 보고서 센터 (재고/발주/비용)
- PDF 보고서 내보내기
- 저재고 알림 시스템
- 분석 대시보드 강화 (ABC, 회전율)
- 감사 추적 (Audit Trail)
- QR 스캔 빠른 입출고
- 자재 사진 갤러리
- 엑셀 보고서 자동화

**Step 2: 커밋**

```bash
git add src/data/changelog.ts package.json
git commit -m "feat: v2.5.0 릴리즈 - 보고서/분석 + 실용 기능 업그레이드"
```
