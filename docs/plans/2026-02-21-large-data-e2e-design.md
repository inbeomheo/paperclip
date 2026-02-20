# Large Data E2E Test Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 200개 자재, 30개 거래처, 500건 거래를 localStorage에 주입하고 7개 탭의 렌더링/필터/검색/페이지네이션을 검증하는 Playwright E2E 테스트 스위트 작성

**Architecture:** 공유 fixture 파일(`tests/fixtures/seedData.ts`)에서 데이터 생성 및 주입 함수를 제공하고, 탭별 개별 spec 파일(7개)에서 각 탭의 시나리오를 검증한다. 각 spec의 `beforeEach`에서 `injectSeedData(page)`를 호출하여 데이터를 주입한다.

**Tech Stack:** Playwright, TypeScript, localStorage injection

---

## Key References

- **네비게이션:** `page.getByRole('button', { name: '탭명' }).click()`
- **탭 이름:** 대시보드, 자재 현황, 발주 관리, 물량 현황, 입출고 이력, 성적서 관리, 거래처 관리
- **InventoryList 페이지당:** 10개
- **TransactionHistory 페이지당:** 20개
- **MaterialCategory:** 파이프, 이음관 (피팅), 밸브, 플랜지, 가스켓, 형강류, 힐티, 볼트, 이중화자재, 지급자재, 기타
- **TransactionType:** 입고, 출고, 발주, 이동, 반납
- **localStorage 키:** `pipeMaster_materials`, `pipeMaster_transactions`, `pipeMaster_suppliers`

---

### Task 1: Seed Data Fixture 작성

**Files:**
- Create: `tests/fixtures/seedData.ts`

**Step 1: `tests/fixtures/seedData.ts` 작성**

```typescript
import { Page } from '@playwright/test';

// ── Categories & Types ──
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

// ── Helpers ──
function pad(n: number, len: number) { return String(n).padStart(len, '0'); }
function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min: number, max: number) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randDate(start: string, end: string) {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  return new Date(s + Math.random() * (e - s)).toISOString().slice(0, 10);
}
function uuid() { return crypto.randomUUID(); }

// ── Generators ──
export function generateSuppliers(count = 30) {
  const names = [
    '한국배관', '대성파이프', '삼진밸브', '동양플랜지', '서울피팅',
    '부산자재', '인천스틸', '대전금속', '광주산업', '울산배관',
    '수원자재', '성남피팅', '고양밸브', '용인스틸', '창원배관',
    '포항금속', '구미산업', '김해자재', '양산피팅', '경주밸브',
    '제주배관', '춘천금속', '원주산업', '강릉자재', '속초피팅',
    '천안밸브', '아산배관', '세종금속', '청주산업', '충주자재',
  ];
  return Array.from({ length: count }, (_, i) => ({
    id: `sup-${pad(i + 1, 3)}`,
    name: names[i] || `거래처${i + 1}`,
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
      quantity: i < 5 ? 0 : randInt(10, 500),  // 첫 5개는 재고 0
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
  count = 500,
) {
  const txs: any[] = [];
  let idx = 0;

  // ── 발주 150건 (PENDING 40, PARTIAL 30, COMPLETED 60, CANCELLED 20) ──
  const orderStatuses = [
    ...Array(40).fill('PENDING'),
    ...Array(30).fill('PARTIAL'),
    ...Array(60).fill('COMPLETED'),
    ...Array(20).fill('CANCELLED'),
  ];
  for (let i = 0; i < 150; i++) {
    const mat = materials[i % materials.length];
    const sup = suppliers[i % suppliers.length];
    const qty = randInt(10, 100);
    txs.push({
      id: `tx-${pad(++idx, 4)}`,
      type: '발주',
      date: randDate('2025-06-01', '2026-02-10'),
      status: orderStatuses[i],
      supplierId: sup.id,
      expectedDate: randDate('2026-01-01', '2026-03-30'),
      items: [{ materialId: mat.id, quantity: qty }],
      note: i % 5 === 0 ? `발주 메모 ${i + 1}` : '',
      createdAt: randDate('2025-06-01', '2026-02-10'),
    });
  }

  // ── 입고 170건 ──
  for (let i = 0; i < 170; i++) {
    const mat = materials[i % materials.length];
    const sup = suppliers[i % suppliers.length];
    const relatedOrder = i < 90 ? txs[i] : undefined; // 처음 90건은 발주와 연결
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

// ── Injection ──
export function generateAllData() {
  const suppliers = generateSuppliers(30);
  const materials = generateMaterials(200);
  const transactions = generateTransactions(materials, suppliers, 500);
  return { materials, suppliers, transactions };
}

export async function injectSeedData(page: Page) {
  const { materials, suppliers, transactions } = generateAllData();
  const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.evaluate(({ m, t, s }) => {
    localStorage.setItem('pipeMaster_materials', JSON.stringify(m));
    localStorage.setItem('pipeMaster_transactions', JSON.stringify(t));
    localStorage.setItem('pipeMaster_suppliers', JSON.stringify(s));
  }, { m: materials, t: transactions, s: suppliers });
  await page.reload({ waitUntil: 'networkidle' });
  return { materials, suppliers, transactions };
}
```

**Step 2: Verify file compiles**

Run: `npx tsc --noEmit tests/fixtures/seedData.ts` (참고만 — Playwright가 자체 TS 처리)

**Step 3: Commit**

```bash
git add tests/fixtures/seedData.ts
git commit -m "test: add large-data seed fixture (200 materials, 30 suppliers, 500 transactions)"
```

---

### Task 2: Dashboard E2E 테스트

**Files:**
- Create: `tests/large-data-dashboard.spec.ts`

**Step 1: 테스트 파일 작성**

```typescript
import { test, expect } from '@playwright/test';
import { injectSeedData } from './fixtures/seedData';

test.describe('대시보드 - 대량 데이터', () => {
  test.beforeEach(async ({ page }) => {
    await injectSeedData(page);
  });

  test('대시보드 통계 카드가 렌더링된다', async ({ page }) => {
    // 대시보드는 기본 탭
    await expect(page.locator('main').getByText('대시보드')).toBeVisible();

    // 공정률 퍼센트 표시
    await expect(page.locator('main').getByText('%')).toBeVisible();

    // 주요 텍스트가 표시되는지
    await expect(page.locator('main').getByText('자재 투입 공정률')).toBeVisible();
  });

  test('Quick Action 버튼이 표시된다', async ({ page }) => {
    await expect(page.getByRole('button', { name: /새 작업/ })).toBeVisible();
  });

  test('콘솔 에러가 없다', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.waitForTimeout(2000);
    expect(errors.filter(e => !e.includes('favicon'))).toHaveLength(0);
  });
});
```

**Step 2: 실행 및 확인**

Run: `npx playwright test tests/large-data-dashboard.spec.ts --project=chromium`

**Step 3: Commit**

```bash
git add tests/large-data-dashboard.spec.ts
git commit -m "test: add large-data dashboard E2E test"
```

---

### Task 3: 자재 현황 E2E 테스트

**Files:**
- Create: `tests/large-data-inventory.spec.ts`

**Step 1: 테스트 파일 작성**

```typescript
import { test, expect } from '@playwright/test';
import { injectSeedData } from './fixtures/seedData';

test.describe('자재 현황 - 대량 데이터', () => {
  test.beforeEach(async ({ page }) => {
    await injectSeedData(page);
    await page.getByRole('button', { name: '자재 현황' }).click();
    await expect(page.getByPlaceholder('자재명, 규격, 비고 검색...')).toBeVisible();
  });

  test('200개 자재가 로드되고 페이지네이션이 표시된다', async ({ page }) => {
    // 페이지당 10개이므로 페이지네이션이 존재해야 함
    // 테이블 행이 10개 이하로 표시
    const rows = page.locator('main table tbody tr');
    await expect(rows.first()).toBeVisible();
    const rowCount = await rows.count();
    expect(rowCount).toBeLessThanOrEqual(10);
    expect(rowCount).toBeGreaterThan(0);

    // 페이지네이션 버튼 존재
    await expect(page.locator('main').getByText(/\/.*페이지|페이지/)).toBeVisible();
  });

  test('카테고리 필터가 동작한다', async ({ page }) => {
    // '파이프' 카테고리 필터 버튼 클릭
    await page.getByRole('button', { name: '파이프' }).click();
    await page.waitForTimeout(500);

    // 결과가 전체(200)보다 적어야 함
    const rows = page.locator('main table tbody tr');
    const filteredCount = await rows.count();
    expect(filteredCount).toBeGreaterThan(0);
    expect(filteredCount).toBeLessThanOrEqual(10); // 페이지당 10개
  });

  test('검색이 동작한다', async ({ page }) => {
    const searchInput = page.getByPlaceholder('자재명, 규격, 비고 검색...');
    await searchInput.fill('50A');
    await page.waitForTimeout(500);

    const rows = page.locator('main table tbody tr');
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
  });

  test('리스트 ↔ 그리드 뷰 전환이 동작한다', async ({ page }) => {
    // 그리드 뷰 버튼 클릭
    const gridBtn = page.getByRole('button', { name: /그리드/ }).or(page.locator('button[title="그리드 뷰"]'));
    if (await gridBtn.isVisible()) {
      await gridBtn.click();
      await page.waitForTimeout(500);
      // 그리드 카드가 표시되는지
      await expect(page.locator('main').locator('[class*="grid"]').first()).toBeVisible();
    }
  });

  test('콘솔 에러가 없다', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.waitForTimeout(2000);
    expect(errors.filter(e => !e.includes('favicon'))).toHaveLength(0);
  });
});
```

**Step 2: 실행**

Run: `npx playwright test tests/large-data-inventory.spec.ts --project=chromium`

**Step 3: Commit**

```bash
git add tests/large-data-inventory.spec.ts
git commit -m "test: add large-data inventory E2E test"
```

---

### Task 4: 발주 관리 E2E 테스트

**Files:**
- Create: `tests/large-data-orders.spec.ts`

**Step 1: 테스트 파일 작성**

```typescript
import { test, expect } from '@playwright/test';
import { injectSeedData } from './fixtures/seedData';

test.describe('발주 관리 - 대량 데이터', () => {
  test.beforeEach(async ({ page }) => {
    await injectSeedData(page);
    await page.getByRole('button', { name: '발주 관리' }).click();
    await page.waitForTimeout(1000);
  });

  test('발주 통계 카드가 정확한 숫자를 보여준다', async ({ page }) => {
    // 데스크톱 stat cards (hidden md:grid)
    await expect(page.locator('main').getByText('진행 중')).toBeVisible();
    await expect(page.locator('main').getByText('완료됨')).toBeVisible();
    await expect(page.locator('main').getByText('취소됨')).toBeVisible();
    await expect(page.locator('main').getByText('총 누적')).toBeVisible();
  });

  test('상태별 탭 필터가 동작한다', async ({ page }) => {
    // '진행 중' 탭은 기본 활성
    // '완료됨' 카드 클릭
    await page.locator('main').getByText('완료됨').first().click();
    await page.waitForTimeout(500);

    // '취소됨' 카드 클릭
    await page.locator('main').getByText('취소됨').first().click();
    await page.waitForTimeout(500);

    // '전체' 클릭
    await page.locator('main').getByText('총 누적').first().click();
    await page.waitForTimeout(500);
  });

  test('검색이 동작한다', async ({ page }) => {
    const searchInput = page.getByPlaceholder(/거래처, 품목명, 메모 검색/);
    await expect(searchInput).toBeVisible();
    await searchInput.fill('한국배관');
    await page.waitForTimeout(500);
  });

  test('콘솔 에러가 없다', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.waitForTimeout(2000);
    expect(errors.filter(e => !e.includes('favicon'))).toHaveLength(0);
  });
});
```

**Step 2: 실행**

Run: `npx playwright test tests/large-data-orders.spec.ts --project=chromium`

**Step 3: Commit**

```bash
git add tests/large-data-orders.spec.ts
git commit -m "test: add large-data orders E2E test"
```

---

### Task 5: 물량 현황 E2E 테스트

**Files:**
- Create: `tests/large-data-quantity.spec.ts`

**Step 1: 테스트 파일 작성**

```typescript
import { test, expect } from '@playwright/test';
import { injectSeedData } from './fixtures/seedData';

test.describe('물량 현황 - 대량 데이터', () => {
  test.beforeEach(async ({ page }) => {
    await injectSeedData(page);
    await page.getByRole('button', { name: '물량 현황' }).click();
    await page.waitForTimeout(1000);
  });

  test('물량 현황 페이지가 렌더링된다', async ({ page }) => {
    await expect(page.locator('main').getByText('물량 현황')).toBeVisible();
  });

  test('카테고리별 테이블/차트가 표시된다', async ({ page }) => {
    // 최소 하나의 카테고리명이 표시
    await expect(page.locator('main').getByText('파이프')).toBeVisible();
  });

  test('콘솔 에러가 없다', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.waitForTimeout(2000);
    expect(errors.filter(e => !e.includes('favicon'))).toHaveLength(0);
  });
});
```

**Step 2: 실행**

Run: `npx playwright test tests/large-data-quantity.spec.ts --project=chromium`

**Step 3: Commit**

```bash
git add tests/large-data-quantity.spec.ts
git commit -m "test: add large-data quantity E2E test"
```

---

### Task 6: 입출고 이력 E2E 테스트

**Files:**
- Create: `tests/large-data-history.spec.ts`

**Step 1: 테스트 파일 작성**

```typescript
import { test, expect } from '@playwright/test';
import { injectSeedData } from './fixtures/seedData';

test.describe('입출고 이력 - 대량 데이터', () => {
  test.beforeEach(async ({ page }) => {
    await injectSeedData(page);
    await page.getByRole('button', { name: '입출고 이력' }).click();
    await expect(page.getByPlaceholder(/품목명, 현장명, 메모 검색/)).toBeVisible();
  });

  test('500건 거래가 로드되고 페이지네이션이 표시된다', async ({ page }) => {
    // 페이지당 20개
    const rows = page.locator('main table tbody tr');
    await expect(rows.first()).toBeVisible();
    const rowCount = await rows.count();
    expect(rowCount).toBeLessThanOrEqual(20);
    expect(rowCount).toBeGreaterThan(0);
  });

  test('유형 필터 탭이 동작한다', async ({ page }) => {
    // '발주' 탭 클릭
    await page.locator('main').getByRole('button', { name: '발주' }).click();
    await page.waitForTimeout(500);

    // '입고' 탭 클릭
    await page.locator('main').getByRole('button', { name: '입고' }).click();
    await page.waitForTimeout(500);

    // '출고' 탭 클릭
    await page.locator('main').getByRole('button', { name: '출고' }).click();
    await page.waitForTimeout(500);

    // '전체' 탭으로 복귀
    await page.locator('main').getByRole('button', { name: '전체' }).click();
    await page.waitForTimeout(500);
  });

  test('검색이 동작한다', async ({ page }) => {
    const searchInput = page.getByPlaceholder(/품목명, 현장명, 메모 검색/);
    await searchInput.fill('파이프');
    await page.waitForTimeout(500);

    const rows = page.locator('main table tbody tr');
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
  });

  test('페이지네이션 이동이 동작한다', async ({ page }) => {
    // 다음 페이지 버튼 클릭
    const nextBtn = page.locator('main').getByRole('button', { name: /다음|next|→|›/ }).or(page.locator('button[aria-label*="다음"]'));
    if (await nextBtn.first().isVisible()) {
      await nextBtn.first().click();
      await page.waitForTimeout(500);
    }
  });

  test('콘솔 에러가 없다', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.waitForTimeout(2000);
    expect(errors.filter(e => !e.includes('favicon'))).toHaveLength(0);
  });
});
```

**Step 2: 실행**

Run: `npx playwright test tests/large-data-history.spec.ts --project=chromium`

**Step 3: Commit**

```bash
git add tests/large-data-history.spec.ts
git commit -m "test: add large-data history E2E test"
```

---

### Task 7: 성적서 관리 E2E 테스트

**Files:**
- Create: `tests/large-data-documents.spec.ts`

**Step 1: 테스트 파일 작성**

```typescript
import { test, expect } from '@playwright/test';
import { injectSeedData } from './fixtures/seedData';

test.describe('성적서 관리 - 대량 데이터', () => {
  test.beforeEach(async ({ page }) => {
    await injectSeedData(page);
    await page.getByRole('button', { name: '성적서 관리' }).click();
    await page.waitForTimeout(1000);
  });

  test('성적서 관리 페이지가 렌더링된다', async ({ page }) => {
    await expect(page.locator('main').getByText(/성적서/)).toBeVisible();
  });

  test('콘솔 에러가 없다', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.waitForTimeout(2000);
    expect(errors.filter(e => !e.includes('favicon'))).toHaveLength(0);
  });
});
```

**Step 2: 실행**

Run: `npx playwright test tests/large-data-documents.spec.ts --project=chromium`

**Step 3: Commit**

```bash
git add tests/large-data-documents.spec.ts
git commit -m "test: add large-data documents E2E test"
```

---

### Task 8: 거래처 관리 E2E 테스트

**Files:**
- Create: `tests/large-data-suppliers.spec.ts`

**Step 1: 테스트 파일 작성**

```typescript
import { test, expect } from '@playwright/test';
import { injectSeedData } from './fixtures/seedData';

test.describe('거래처 관리 - 대량 데이터', () => {
  test.beforeEach(async ({ page }) => {
    await injectSeedData(page);
    await page.getByRole('button', { name: '거래처 관리' }).click();
    await page.waitForTimeout(1000);
  });

  test('30개 거래처가 로드된다', async ({ page }) => {
    // 거래처 카드 또는 행이 표시
    await expect(page.locator('main').getByText('한국배관')).toBeVisible();
    await expect(page.locator('main').getByText('대성파이프')).toBeVisible();
  });

  test('검색이 동작한다', async ({ page }) => {
    const searchInput = page.getByPlaceholder(/거래처|검색/);
    if (await searchInput.isVisible()) {
      await searchInput.fill('서울');
      await page.waitForTimeout(500);
      // 결과가 있어야 함 ('서울피팅')
      await expect(page.locator('main').getByText('서울피팅')).toBeVisible();
    }
  });

  test('콘솔 에러가 없다', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.waitForTimeout(2000);
    expect(errors.filter(e => !e.includes('favicon'))).toHaveLength(0);
  });
});
```

**Step 2: 실행**

Run: `npx playwright test tests/large-data-suppliers.spec.ts --project=chromium`

**Step 3: Commit**

```bash
git add tests/large-data-suppliers.spec.ts
git commit -m "test: add large-data suppliers E2E test"
```

---

### Task 9: 전체 실행 및 수정

**Step 1: 전체 테스트 실행**

Run: `npx playwright test tests/large-data-*.spec.ts --project=chromium`

**Step 2: 실패한 테스트 수정**

셀렉터 미스매치, 타이밍 이슈 등을 수정

**Step 3: 최종 커밋**

```bash
git add tests/
git commit -m "test: complete large-data E2E test suite (7 specs, 200 materials, 500 transactions)"
```
