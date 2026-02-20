import { Page } from '@playwright/test';

// ── Categories & Constants ──
const CATEGORIES = [
  '파이프', '이음관 (피팅)', '밸브', '플랜지', '가스켓',
  '형강류', '힐티', '볼트', '이중화자재', '지급자재', '기타',
];

const UNITS = ['EA', 'M', 'SET', 'BOX', 'KG', 'ROLL'];
const SPECS = [
  '50A', '65A', '80A', '100A', '125A', '150A', '200A', '250A', '300A',
  'SCH40', 'SCH80', 'SCH160', 'STD', 'XS', 'XXS',
  'RF 150#', 'RF 300#', 'SW 3000#', 'BW SCH40', 'THD',
];
const LOCATIONS = ['현장 A동', '현장 B동', '자재 창고', '임시 적치장', '본사 창고', '외부 협력사'];

const SUPPLIER_NAMES = [
  '한국배관', '대성파이프', '삼진밸브', '동양플랜지', '서울피팅',
  '부산자재', '인천스틸', '대전금속', '광주산업', '울산배관',
  '수원자재', '성남피팅', '고양밸브', '용인스틸', '창원배관',
  '포항금속', '구미산업', '김해자재', '양산피팅', '경주밸브',
  '제주배관', '춘천금속', '원주산업', '강릉자재', '속초피팅',
  '천안밸브', '아산배관', '세종금속', '청주산업', '충주자재',
];

// ── Deterministic helpers (seeded for consistency) ──
let _seed = 42;
function seededRandom() {
  _seed = (_seed * 16807 + 0) % 2147483647;
  return (_seed - 1) / 2147483646;
}
function resetSeed() { _seed = 42; }
function pad(n: number, len: number) { return String(n).padStart(len, '0'); }
function pick<T>(arr: T[]): T { return arr[Math.floor(seededRandom() * arr.length)]; }
function randInt(min: number, max: number) { return Math.floor(seededRandom() * (max - min + 1)) + min; }
function randDate(start: string, end: string) {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  return new Date(s + seededRandom() * (e - s)).toISOString().slice(0, 10);
}

// ── Generators ──
export function generateSuppliers(count = 30) {
  return Array.from({ length: count }, (_, i) => ({
    id: `sup-${pad(i + 1, 3)}`,
    name: SUPPLIER_NAMES[i] || `거래처${i + 1}`,
    contactPerson: `담당자${i + 1}`,
    phone: `010-${pad(randInt(1000, 9999), 4)}-${pad(randInt(1000, 9999), 4)}`,
    email: `contact${i + 1}@supplier.co.kr`,
    address: `서울시 강남구 테스트로 ${i + 1}`,
    registrationNumber: `${pad(randInt(100, 999), 3)}-${pad(randInt(10, 99), 2)}-${pad(randInt(10000, 99999), 5)}`,
    createdAt: randDate('2025-01-01', '2025-06-01'),
  }));
}

export function generateMaterials(count = 200) {
  return Array.from({ length: count }, (_, i) => {
    const catIndex = i % CATEGORIES.length;
    return {
      id: `mat-${pad(i + 1, 3)}`,
      name: `${CATEGORIES[catIndex]} ${SPECS[i % SPECS.length]}-${pad(i + 1, 3)}`,
      spec: SPECS[i % SPECS.length],
      category: CATEGORIES[catIndex],
      quantity: i < 5 ? 0 : randInt(10, 500),
      unit: UNITS[i % UNITS.length],
      minStockLevel: randInt(5, 20),
      maxStockLevel: randInt(200, 1000),
      location: pick(LOCATIONS),
      note: i % 10 === 0 ? `테스트 비고 ${i + 1}` : '',
      defaultSupplierId: `sup-${pad((i % 30) + 1, 3)}`,
      createdAt: randDate('2025-01-01', '2025-06-01'),
    };
  });
}

export function generateTransactions(
  materials: ReturnType<typeof generateMaterials>,
  suppliers: ReturnType<typeof generateSuppliers>,
) {
  const txs: Record<string, unknown>[] = [];
  let idx = 0;

  // ── 발주 150건 ──
  const orderStatuses = [
    ...Array(40).fill('PENDING'),
    ...Array(30).fill('PARTIAL'),
    ...Array(60).fill('COMPLETED'),
    ...Array(20).fill('CANCELLED'),
  ];
  for (let i = 0; i < 150; i++) {
    const mat = materials[i % materials.length];
    const sup = suppliers[i % suppliers.length];
    txs.push({
      id: `tx-${pad(++idx, 4)}`,
      type: '발주',
      date: randDate('2025-06-01', '2026-02-10'),
      status: orderStatuses[i],
      supplierId: sup.id,
      expectedDate: randDate('2026-01-01', '2026-03-30'),
      items: [{ materialId: mat.id, quantity: randInt(10, 100) }],
      note: i % 5 === 0 ? `발주 메모 ${i + 1}` : '',
      createdAt: randDate('2025-06-01', '2026-02-10'),
    });
  }

  // ── 입고 170건 ──
  for (let i = 0; i < 170; i++) {
    const mat = materials[i % materials.length];
    const sup = suppliers[i % suppliers.length];
    const relatedOrder = i < 90 ? txs[i] : undefined;
    txs.push({
      id: `tx-${pad(++idx, 4)}`,
      type: '입고',
      date: randDate('2025-07-01', '2026-02-20'),
      supplierId: sup.id,
      relatedTransactionId: relatedOrder?.id,
      items: [{ materialId: mat.id, quantity: randInt(5, 80) }],
      note: i % 7 === 0 ? `입고 메모 ${i + 1}` : '',
      createdAt: randDate('2025-07-01', '2026-02-20'),
    });
  }

  // ── 출고 120건 ──
  for (let i = 0; i < 120; i++) {
    const mat = materials[i % materials.length];
    txs.push({
      id: `tx-${pad(++idx, 4)}`,
      type: '출고',
      date: randDate('2025-08-01', '2026-02-20'),
      projectName: `프로젝트 ${String.fromCharCode(65 + (i % 10))}`,
      items: [{ materialId: mat.id, quantity: randInt(1, 30) }],
      note: i % 8 === 0 ? `출고 메모 ${i + 1}` : '',
      createdAt: randDate('2025-08-01', '2026-02-20'),
    });
  }

  // ── 이동 30건 ──
  for (let i = 0; i < 30; i++) {
    const mat = materials[(i + 50) % materials.length];
    txs.push({
      id: `tx-${pad(++idx, 4)}`,
      type: '이동',
      date: randDate('2025-09-01', '2026-02-15'),
      targetLocation: pick(LOCATIONS),
      items: [{ materialId: mat.id, quantity: randInt(1, 20) }],
      note: '',
      createdAt: randDate('2025-09-01', '2026-02-15'),
    });
  }

  // ── 반납 30건 ──
  for (let i = 0; i < 30; i++) {
    const mat = materials[(i + 100) % materials.length];
    txs.push({
      id: `tx-${pad(++idx, 4)}`,
      type: '반납',
      date: randDate('2025-10-01', '2026-02-20'),
      items: [{ materialId: mat.id, quantity: randInt(1, 15) }],
      note: i % 5 === 0 ? `반납 메모 ${i + 1}` : '',
      createdAt: randDate('2025-10-01', '2026-02-20'),
    });
  }

  return txs;
}

// ── Public API ──
export function generateAllData() {
  resetSeed();
  const suppliers = generateSuppliers(30);
  const materials = generateMaterials(200);
  const transactions = generateTransactions(materials, suppliers);
  return { materials, suppliers, transactions };
}

export async function injectSeedData(page: Page) {
  const data = generateAllData();
  const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.evaluate(({ m, t, s }) => {
    localStorage.setItem('pipeMaster_materials', JSON.stringify(m));
    localStorage.setItem('pipeMaster_transactions', JSON.stringify(t));
    localStorage.setItem('pipeMaster_suppliers', JSON.stringify(s));
  }, { m: data.materials, t: data.transactions, s: data.suppliers });
  await page.reload({ waitUntil: 'networkidle', timeout: 30000 });
  return data;
}

/** 사이드바 탭 클릭 헬퍼 (aside > nav 스코핑으로 대시보드 카드와 구분) */
export async function clickSidebarTab(page: Page, tabName: string) {
  await page.locator('aside nav').getByRole('button', { name: tabName }).click();
}

// ── Stats (for assertions) ──
export const EXPECTED = {
  materialCount: 200,
  supplierCount: 30,
  transactionCount: 500,
  orderCount: 150,
  inboundCount: 170,
  outboundCount: 120,
  transferCount: 30,
  returnCount: 30,
  orderPending: 40,
  orderPartial: 30,
  orderCompleted: 60,
  orderCancelled: 20,
  categories: CATEGORIES,
  supplierNames: SUPPLIER_NAMES,
} as const;
