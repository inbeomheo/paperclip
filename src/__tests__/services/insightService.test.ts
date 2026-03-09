import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { generateInsights, type Insight } from '@/services/insightService';
import { Material, Transaction, Supplier, TransactionType } from '@/types';

// =====================================
// 테스트 헬퍼
// =====================================

const NOW = new Date('2026-03-10T12:00:00Z');

function createMaterial(overrides: Partial<Material> = {}): Material {
  return {
    id: 'mat-1',
    name: '테스트 파이프',
    spec: '50A',
    category: '파이프' as Material['category'],
    quantity: 100,
    unit: '개',
    minStockLevel: 0,
    maxStockLevel: 500,
    ...overrides,
  };
}

function createTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'tx-1',
    date: '2026-03-09',
    type: TransactionType.OUTBOUND,
    items: [{ materialId: 'mat-1', quantity: 10 }],
    ...overrides,
  };
}

function daysAgoStr(days: number): string {
  const d = new Date(NOW);
  d.setDate(d.getDate() - days);
  return d.toISOString().split('T')[0];
}

const emptySuppliers: Supplier[] = [];

// =====================================
// 테스트 시작
// =====================================

describe('insightService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // ----- 빈 데이터 -----
  describe('빈 데이터 처리', () => {
    it('자재와 거래가 없으면 빈 배열을 반환해야 함', () => {
      const insights = generateInsights([], [], []);
      expect(insights).toEqual([]);
    });

    it('자재만 있고 거래가 없으면 SlowMover만 감지해야 함', () => {
      const materials = [createMaterial({ quantity: 50 })];
      const insights = generateInsights(materials, [], emptySuppliers);
      // 거래 없으므로: 재고 소진 예측 X, 이상 패턴 X
      // minStockLevel=0이므로: 발주 추천 X
      // 재고 있는데 출고 없으므로: SlowMover O
      expect(insights).toHaveLength(1);
      expect(insights[0].type).toBe('info');
      expect(insights[0].title).toContain('장기 미사용');
    });

    it('재고가 0인 자재만 있으면 인사이트가 없어야 함', () => {
      const materials = [createMaterial({ quantity: 0 })];
      const insights = generateInsights(materials, [], emptySuppliers);
      // SlowMover는 quantity > 0 조건이므로 해당 없음
      expect(insights).toEqual([]);
    });
  });

  // ----- 재고 소진 예측 (warning) -----
  describe('재고 소진 예측 (warning)', () => {
    it('7일 이내 소진 예상 시 warning 인사이트를 생성해야 함', () => {
      const materials = [createMaterial({ id: 'mat-1', name: '파이프A', quantity: 10 })];
      // 최근 7일간 매일 2개씩 출고 = 14개/7일 = 일평균 2개
      // 재고 10 / 일평균 2 = 5일 후 소진
      const transactions = [
        createTransaction({ id: 'tx-1', date: daysAgoStr(1), items: [{ materialId: 'mat-1', quantity: 4 }] }),
        createTransaction({ id: 'tx-2', date: daysAgoStr(3), items: [{ materialId: 'mat-1', quantity: 4 }] }),
        createTransaction({ id: 'tx-3', date: daysAgoStr(5), items: [{ materialId: 'mat-1', quantity: 6 }] }),
      ];
      // 총 출고: 14개/7일 → 일평균 2개 → 10/2 = 5일

      const insights = generateInsights(materials, transactions, emptySuppliers);
      const warning = insights.find(i => i.type === 'warning');

      expect(warning).toBeDefined();
      expect(warning!.title).toContain('재고 소진 임박');
      expect(warning!.description).toContain('파이프A');
      expect(warning!.description).toContain('5일');
      expect(warning!.action?.tab).toBe('inventory');
    });

    it('3일 이내 소진 예상 시 severity가 critical이어야 함', () => {
      const materials = [createMaterial({ id: 'mat-1', name: '긴급자재', quantity: 5 })];
      // 7일간 21개 출고 → 일평균 3개 → 5/3 = 1일
      const transactions = [
        createTransaction({ id: 'tx-1', date: daysAgoStr(1), items: [{ materialId: 'mat-1', quantity: 7 }] }),
        createTransaction({ id: 'tx-2', date: daysAgoStr(3), items: [{ materialId: 'mat-1', quantity: 7 }] }),
        createTransaction({ id: 'tx-3', date: daysAgoStr(5), items: [{ materialId: 'mat-1', quantity: 7 }] }),
      ];

      const insights = generateInsights(materials, transactions, emptySuppliers);
      const warning = insights.find(i => i.type === 'warning');

      expect(warning).toBeDefined();
      expect(warning!.severity).toBe('critical');
    });

    it('4~7일 소진 예상 시 severity가 warning이어야 함', () => {
      const materials = [createMaterial({ id: 'mat-1', name: '보통자재', quantity: 10 })];
      // 7일간 14개 출고 → 일평균 2 → 10/2 = 5일
      const transactions = [
        createTransaction({ id: 'tx-1', date: daysAgoStr(2), items: [{ materialId: 'mat-1', quantity: 7 }] }),
        createTransaction({ id: 'tx-2', date: daysAgoStr(5), items: [{ materialId: 'mat-1', quantity: 7 }] }),
      ];

      const insights = generateInsights(materials, transactions, emptySuppliers);
      const warning = insights.find(i => i.type === 'warning');

      expect(warning).toBeDefined();
      expect(warning!.severity).toBe('warning');
    });

    it('소진까지 7일 초과 시 warning이 없어야 함', () => {
      const materials = [createMaterial({ id: 'mat-1', quantity: 100 })];
      // 7일간 7개 출고 → 일평균 1 → 100/1 = 100일
      const transactions = [
        createTransaction({ id: 'tx-1', date: daysAgoStr(3), items: [{ materialId: 'mat-1', quantity: 7 }] }),
      ];

      const insights = generateInsights(materials, transactions, emptySuppliers);
      const warning = insights.find(i => i.type === 'warning');
      expect(warning).toBeUndefined();
    });

    it('출고가 없는 자재는 소진 예측에서 제외해야 함', () => {
      const materials = [createMaterial({ id: 'mat-1', quantity: 5 })];
      const transactions: Transaction[] = [];

      const insights = generateInsights(materials, transactions, emptySuppliers);
      const warning = insights.find(i => i.type === 'warning');
      expect(warning).toBeUndefined();
    });

    it('여러 품목 소진 임박 시 상위 3개만 description에 포함해야 함', () => {
      const materials = [
        createMaterial({ id: 'mat-1', name: '자재A', quantity: 3 }),
        createMaterial({ id: 'mat-2', name: '자재B', quantity: 5 }),
        createMaterial({ id: 'mat-3', name: '자재C', quantity: 7 }),
        createMaterial({ id: 'mat-4', name: '자재D', quantity: 9 }),
      ];
      // 모든 자재에 대해 일평균 2개 출고 → 각각 1일, 2일, 3일, 4일 후 소진
      const transactions = materials.map((m, i) =>
        createTransaction({
          id: `tx-${i}`,
          date: daysAgoStr(1),
          items: [{ materialId: m.id, quantity: 14 }],
        }),
      );

      const insights = generateInsights(materials, transactions, emptySuppliers);
      const warning = insights.find(i => i.type === 'warning');

      expect(warning).toBeDefined();
      expect(warning!.title).toContain('4개 품목');
      // 상위 3개: 자재A(1일), 자재B(2일), 자재C(3일) — 자재D는 description에 미포함
      expect(warning!.description).toContain('자재A');
      expect(warning!.description).toContain('자재B');
      expect(warning!.description).toContain('자재C');
      expect(warning!.description).not.toContain('자재D');
    });
  });

  // ----- 발주 추천 (recommendation) -----
  describe('발주 추천 (recommendation)', () => {
    it('minStockLevel 미달 품목이 있으면 recommendation을 생성해야 함', () => {
      const materials = [
        createMaterial({ id: 'mat-1', name: '부족자재', quantity: 3, minStockLevel: 10 }),
      ];

      const insights = generateInsights(materials, [], emptySuppliers);
      const rec = insights.find(i => i.type === 'recommendation');

      expect(rec).toBeDefined();
      expect(rec!.title).toContain('1개 품목 발주 추천');
      expect(rec!.description).toContain('부족자재');
      expect(rec!.action?.tab).toBe('orders');
    });

    it('minStockLevel이 0이면 발주 추천에서 제외해야 함', () => {
      const materials = [
        createMaterial({ quantity: 0, minStockLevel: 0 }),
      ];

      const insights = generateInsights(materials, [], emptySuppliers);
      const rec = insights.find(i => i.type === 'recommendation');
      expect(rec).toBeUndefined();
    });

    it('quantity가 minStockLevel 이상이면 발주 추천이 없어야 함', () => {
      const materials = [
        createMaterial({ quantity: 20, minStockLevel: 10 }),
      ];

      const insights = generateInsights(materials, [], emptySuppliers);
      const rec = insights.find(i => i.type === 'recommendation');
      expect(rec).toBeUndefined();
    });

    it('5개 이상 미달 시 severity가 critical이어야 함', () => {
      const materials = Array.from({ length: 6 }, (_, i) =>
        createMaterial({ id: `mat-${i}`, name: `자재${i}`, quantity: 1, minStockLevel: 10 }),
      );

      const insights = generateInsights(materials, [], emptySuppliers);
      const rec = insights.find(i => i.type === 'recommendation');

      expect(rec).toBeDefined();
      expect(rec!.severity).toBe('critical');
    });

    it('4개 이하 미달 시 severity가 warning이어야 함', () => {
      const materials = Array.from({ length: 3 }, (_, i) =>
        createMaterial({ id: `mat-${i}`, name: `자재${i}`, quantity: 1, minStockLevel: 10 }),
      );

      const insights = generateInsights(materials, [], emptySuppliers);
      const rec = insights.find(i => i.type === 'recommendation');

      expect(rec).toBeDefined();
      expect(rec!.severity).toBe('warning');
    });

    it('4개 이상 미달 시 "외 N개" 표시를 포함해야 함', () => {
      const materials = Array.from({ length: 5 }, (_, i) =>
        createMaterial({ id: `mat-${i}`, name: `자재${i}`, quantity: 1, minStockLevel: 10 }),
      );

      const insights = generateInsights(materials, [], emptySuppliers);
      const rec = insights.find(i => i.type === 'recommendation');

      expect(rec).toBeDefined();
      expect(rec!.description).toContain('외 2개');
    });

    it('3개 이하 미달 시 "외 N개" 표시가 없어야 함', () => {
      const materials = Array.from({ length: 3 }, (_, i) =>
        createMaterial({ id: `mat-${i}`, name: `자재${i}`, quantity: 1, minStockLevel: 10 }),
      );

      const insights = generateInsights(materials, [], emptySuppliers);
      const rec = insights.find(i => i.type === 'recommendation');

      expect(rec).toBeDefined();
      expect(rec!.description).not.toContain('외');
    });
  });

  // ----- 이상 패턴 감지 (anomaly) -----
  describe('이상 패턴 감지 (anomaly)', () => {
    it('이번 주 출고량이 지난 주 대비 50% 초과 증가하면 anomaly를 생성해야 함', () => {
      const transactions = [
        // 지난 주 (8~14일 전): 총 10개
        createTransaction({ id: 'tx-1', date: daysAgoStr(10), items: [{ materialId: 'mat-1', quantity: 10 }] }),
        // 이번 주 (0~7일 전): 총 20개 (200%, 50% 초과)
        createTransaction({ id: 'tx-2', date: daysAgoStr(2), items: [{ materialId: 'mat-1', quantity: 20 }] }),
      ];

      const insights = generateInsights([], transactions, emptySuppliers);
      const anomaly = insights.find(i => i.type === 'anomaly');

      expect(anomaly).toBeDefined();
      expect(anomaly!.title).toBe('출고량 급증 감지');
      expect(anomaly!.description).toContain('200%');
      expect(anomaly!.description).toContain('10');
      expect(anomaly!.description).toContain('20');
      expect(anomaly!.action?.tab).toBe('history');
    });

    it('2배 초과 증가 시 severity가 critical이어야 함', () => {
      const transactions = [
        createTransaction({ id: 'tx-1', date: daysAgoStr(10), items: [{ materialId: 'mat-1', quantity: 10 }] }),
        // 이번 주 25개 = 250% (2배 초과)
        createTransaction({ id: 'tx-2', date: daysAgoStr(2), items: [{ materialId: 'mat-1', quantity: 25 }] }),
      ];

      const insights = generateInsights([], transactions, emptySuppliers);
      const anomaly = insights.find(i => i.type === 'anomaly');

      expect(anomaly).toBeDefined();
      expect(anomaly!.severity).toBe('critical');
    });

    it('1.5~2배 증가 시 severity가 warning이어야 함', () => {
      const transactions = [
        createTransaction({ id: 'tx-1', date: daysAgoStr(10), items: [{ materialId: 'mat-1', quantity: 10 }] }),
        // 이번 주 16개 = 160% (1.5배 초과, 2배 이하)
        createTransaction({ id: 'tx-2', date: daysAgoStr(2), items: [{ materialId: 'mat-1', quantity: 16 }] }),
      ];

      const insights = generateInsights([], transactions, emptySuppliers);
      const anomaly = insights.find(i => i.type === 'anomaly');

      expect(anomaly).toBeDefined();
      expect(anomaly!.severity).toBe('warning');
    });

    it('증가율 50% 이하이면 anomaly가 없어야 함', () => {
      const transactions = [
        createTransaction({ id: 'tx-1', date: daysAgoStr(10), items: [{ materialId: 'mat-1', quantity: 10 }] }),
        // 이번 주 14개 = 140% (50% 미만 증가)
        createTransaction({ id: 'tx-2', date: daysAgoStr(2), items: [{ materialId: 'mat-1', quantity: 14 }] }),
      ];

      const insights = generateInsights([], transactions, emptySuppliers);
      const anomaly = insights.find(i => i.type === 'anomaly');
      expect(anomaly).toBeUndefined();
    });

    it('지난 주 출고가 0이면 anomaly가 없어야 함 (0으로 나누기 방지)', () => {
      const transactions = [
        // 지난 주 출고 없음, 이번 주만 있음
        createTransaction({ id: 'tx-1', date: daysAgoStr(2), items: [{ materialId: 'mat-1', quantity: 100 }] }),
      ];

      const insights = generateInsights([], transactions, emptySuppliers);
      const anomaly = insights.find(i => i.type === 'anomaly');
      expect(anomaly).toBeUndefined();
    });

    it('출고 이외 거래 타입은 이상 패턴 감지에서 제외해야 함', () => {
      const transactions = [
        // 지난 주: 출고 10개
        createTransaction({ id: 'tx-1', date: daysAgoStr(10), type: TransactionType.OUTBOUND, items: [{ materialId: 'mat-1', quantity: 10 }] }),
        // 이번 주: 입고 100개 (출고 아님)
        createTransaction({ id: 'tx-2', date: daysAgoStr(2), type: TransactionType.INBOUND, items: [{ materialId: 'mat-1', quantity: 100 }] }),
        // 이번 주: 출고 12개 (120%, 50% 미만 증가)
        createTransaction({ id: 'tx-3', date: daysAgoStr(2), type: TransactionType.OUTBOUND, items: [{ materialId: 'mat-1', quantity: 12 }] }),
      ];

      const insights = generateInsights([], transactions, emptySuppliers);
      const anomaly = insights.find(i => i.type === 'anomaly');
      expect(anomaly).toBeUndefined();
    });
  });

  // ----- SlowMover 감지 (info) -----
  describe('SlowMover 감지 (info)', () => {
    it('30일 이상 출고 없는 재고 보유 품목을 감지해야 함', () => {
      const materials = [
        createMaterial({ id: 'mat-1', name: '안쓰는자재', quantity: 50 }),
      ];
      // 출고 없음 → SlowMover
      const insights = generateInsights(materials, [], emptySuppliers);
      const info = insights.find(i => i.type === 'info');

      expect(info).toBeDefined();
      expect(info!.title).toContain('1개 품목 장기 미사용');
      expect(info!.description).toContain('30일');
      expect(info!.severity).toBe('info');
      expect(info!.action?.tab).toBe('inventory');
    });

    it('최근 30일 내 출고된 품목은 SlowMover에서 제외해야 함', () => {
      const materials = [
        createMaterial({ id: 'mat-1', quantity: 50 }),
      ];
      const transactions = [
        createTransaction({
          id: 'tx-1',
          date: daysAgoStr(15), // 15일 전 출고 → 30일 내
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 5 }],
        }),
      ];

      const insights = generateInsights(materials, transactions, emptySuppliers);
      const info = insights.find(i => i.type === 'info');
      expect(info).toBeUndefined();
    });

    it('재고가 0인 품목은 SlowMover에서 제외해야 함', () => {
      const materials = [
        createMaterial({ id: 'mat-1', quantity: 0 }),
      ];

      const insights = generateInsights(materials, [], emptySuppliers);
      const info = insights.find(i => i.type === 'info');
      expect(info).toBeUndefined();
    });

    it('총 수량을 description에 포함해야 함', () => {
      const materials = [
        createMaterial({ id: 'mat-1', quantity: 100 }),
        createMaterial({ id: 'mat-2', quantity: 200 }),
      ];

      const insights = generateInsights(materials, [], emptySuppliers);
      const info = insights.find(i => i.type === 'info');

      expect(info).toBeDefined();
      expect(info!.title).toContain('2개 품목');
      expect(info!.description).toContain('300');
    });

    it('30일 초과 전 출고만 있는 경우 SlowMover로 감지해야 함', () => {
      const materials = [
        createMaterial({ id: 'mat-1', quantity: 30 }),
      ];
      const transactions = [
        createTransaction({
          id: 'tx-1',
          date: daysAgoStr(35), // 35일 전 → 30일 범위 밖
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 5 }],
        }),
      ];

      const insights = generateInsights(materials, transactions, emptySuppliers);
      const info = insights.find(i => i.type === 'info');
      expect(info).toBeDefined();
      expect(info!.title).toContain('장기 미사용');
    });
  });

  // ----- 삭제된 거래 제외 -----
  describe('삭제된 거래 제외', () => {
    it('deletedAt이 설정된 거래는 재고 소진 예측에서 제외해야 함', () => {
      const materials = [createMaterial({ id: 'mat-1', quantity: 5 })];
      const transactions = [
        createTransaction({
          id: 'tx-1',
          date: daysAgoStr(2),
          items: [{ materialId: 'mat-1', quantity: 100 }],
          deletedAt: '2026-03-09T00:00:00Z', // 삭제됨
        }),
      ];

      const insights = generateInsights(materials, transactions, emptySuppliers);
      const warning = insights.find(i => i.type === 'warning');
      // 삭제된 거래이므로 출고 집계에 포함되지 않아야 함
      expect(warning).toBeUndefined();
    });

    it('deletedAt이 설정된 거래는 이상 패턴 감지에서 제외해야 함', () => {
      const transactions = [
        // 지난 주 출고 10개
        createTransaction({ id: 'tx-1', date: daysAgoStr(10), items: [{ materialId: 'mat-1', quantity: 10 }] }),
        // 이번 주 대량 출고 (삭제됨) → 집계 제외
        createTransaction({
          id: 'tx-2',
          date: daysAgoStr(2),
          items: [{ materialId: 'mat-1', quantity: 100 }],
          deletedAt: '2026-03-09T00:00:00Z',
        }),
      ];

      const insights = generateInsights([], transactions, emptySuppliers);
      const anomaly = insights.find(i => i.type === 'anomaly');
      expect(anomaly).toBeUndefined();
    });

    it('deletedAt이 설정된 거래는 SlowMover 판단에서 제외해야 함', () => {
      const materials = [createMaterial({ id: 'mat-1', quantity: 50 })];
      const transactions = [
        createTransaction({
          id: 'tx-1',
          date: daysAgoStr(5), // 최근 출고지만 삭제됨
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 10 }],
          deletedAt: '2026-03-09T00:00:00Z',
        }),
      ];

      const insights = generateInsights(materials, transactions, emptySuppliers);
      const info = insights.find(i => i.type === 'info');
      // 삭제된 출고이므로 recentlyUsed에 포함되지 않아 SlowMover로 감지
      expect(info).toBeDefined();
      expect(info!.title).toContain('장기 미사용');
    });
  });

  // ----- 취소된(CANCELLED) 거래는 별도 필터 없음 확인 -----
  describe('거래 타입 필터링', () => {
    it('입고(INBOUND) 거래는 출고 기반 분석에 영향을 주지 않아야 함', () => {
      const materials = [createMaterial({ id: 'mat-1', quantity: 100 })];
      const transactions = [
        // 입고만 대량 발생 → 출고 기반 소진 예측에 영향 X
        createTransaction({
          id: 'tx-1',
          date: daysAgoStr(2),
          type: TransactionType.INBOUND,
          items: [{ materialId: 'mat-1', quantity: 500 }],
        }),
      ];

      const insights = generateInsights(materials, transactions, emptySuppliers);
      const warning = insights.find(i => i.type === 'warning');
      expect(warning).toBeUndefined();
    });

    it('발주(ORDER) 거래는 출고 기반 분석에 포함되지 않아야 함', () => {
      const transactions = [
        createTransaction({
          id: 'tx-1',
          date: daysAgoStr(10),
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 10 }],
        }),
        // 이번 주 발주 대량 → 출고 아님
        createTransaction({
          id: 'tx-2',
          date: daysAgoStr(2),
          type: TransactionType.ORDER,
          status: 'PENDING',
          items: [{ materialId: 'mat-1', quantity: 100 }],
        }),
        // 이번 주 출고 소량
        createTransaction({
          id: 'tx-3',
          date: daysAgoStr(2),
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 12 }],
        }),
      ];

      const insights = generateInsights([], transactions, emptySuppliers);
      const anomaly = insights.find(i => i.type === 'anomaly');
      // 10 → 12 (120%), 50% 미만 증가이므로 anomaly 없음
      expect(anomaly).toBeUndefined();
    });
  });

  // ----- 복합 시나리오 -----
  describe('복합 시나리오', () => {
    it('여러 인사이트 타입이 동시에 생성될 수 있어야 함', () => {
      const materials = [
        // 소진 임박 + 발주 추천 + SlowMover 대상
        createMaterial({ id: 'mat-1', name: '소진임박', quantity: 3, minStockLevel: 10 }),
        createMaterial({ id: 'mat-2', name: '미사용재고', quantity: 200, minStockLevel: 0 }),
      ];

      const transactions = [
        // mat-1: 7일간 7개 출고 → 일평균 1 → 3일 후 소진
        createTransaction({
          id: 'tx-1',
          date: daysAgoStr(2),
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 7 }],
        }),
        // 지난 주 출고 5개
        createTransaction({
          id: 'tx-old',
          date: daysAgoStr(10),
          type: TransactionType.OUTBOUND,
          items: [{ materialId: 'mat-1', quantity: 5 }],
        }),
      ];

      const insights = generateInsights(materials, transactions, emptySuppliers);

      const types = insights.map(i => i.type);
      expect(types).toContain('warning');       // 재고 소진 임박
      expect(types).toContain('recommendation'); // 발주 추천
      expect(types).toContain('info');           // SlowMover (mat-2)
    });

    it('generateInsights의 반환값은 Insight[] 타입이어야 함', () => {
      const insights = generateInsights([], [], []);
      expect(Array.isArray(insights)).toBe(true);
    });

    it('모든 인사이트에 createdAt이 현재 시각이어야 함', () => {
      const materials = [
        createMaterial({ id: 'mat-1', quantity: 1, minStockLevel: 10 }),
      ];

      const insights = generateInsights(materials, [], emptySuppliers);

      insights.forEach(insight => {
        expect(insight.createdAt).toBeInstanceOf(Date);
        expect(insight.createdAt.getTime()).toBe(NOW.getTime());
      });
    });

    it('모든 인사이트에 basis 필드가 존재해야 함', () => {
      const materials = [
        createMaterial({ id: 'mat-1', name: '자재A', quantity: 3, minStockLevel: 10 }),
        createMaterial({ id: 'mat-2', name: '미사용', quantity: 50 }),
      ];
      const transactions = [
        createTransaction({ id: 'tx-1', date: daysAgoStr(2), items: [{ materialId: 'mat-1', quantity: 14 }] }),
        createTransaction({ id: 'tx-2', date: daysAgoStr(10), items: [{ materialId: 'mat-1', quantity: 5 }] }),
      ];

      const insights = generateInsights(materials, transactions, emptySuppliers);
      expect(insights.length).toBeGreaterThan(0);

      insights.forEach(insight => {
        expect(insight.basis).toBeDefined();
        expect(typeof insight.basis).toBe('string');
        expect(insight.basis!.length).toBeGreaterThan(0);
      });
    });
  });
});
