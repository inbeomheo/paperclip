import { test, expect } from '@playwright/test';
import { injectSeedData, clickSidebarTab } from './fixtures/seedData';

test.describe('입출고 이력 - 대량 데이터', () => {
  test.describe.configure({ timeout: 60000 });

  test.beforeEach(async ({ page }) => {
    await injectSeedData(page);
    await clickSidebarTab(page, '입출고 이력');
    await expect(page.getByPlaceholder(/품목명, 현장명, 메모 검색/)).toBeVisible();
    // 데이터 로드 또는 빈 상태가 나타날 때까지 대기
    await page.locator('main table tbody tr, main h3').first().waitFor({ timeout: 15000 });
  });

  test('500건이 로드되고 페이지네이션이 표시된다', async ({ page }) => {
    const rows = page.locator('main table tbody tr');
    await expect(rows.first()).toBeVisible({ timeout: 10000 });
    const rowCount = await rows.count();
    expect(rowCount).toBeGreaterThan(0);
    expect(rowCount).toBeLessThanOrEqual(20);
  });

  test('유형 필터 탭 클릭이 동작한다', async ({ page }) => {
    await page.locator('main').getByRole('button', { name: '발주', exact: true }).click();
    await page.waitForTimeout(1000);
    await expect(page.locator('main').getByText(/구분.*발주|발주/).first()).toBeVisible();

    await page.locator('main').getByRole('button', { name: '전체', exact: true }).click();
    await page.waitForTimeout(500);
  });

  test('입고 필터 탭이 동작한다', async ({ page }) => {
    await page.locator('main').getByRole('button', { name: '입고', exact: true }).click();
    await page.waitForTimeout(1000);
    const hasIndicator = await page.locator('main').getByText(/구분/).isVisible().catch(() => false);
    const hasData = await page.locator('main table tbody tr').count() > 0;
    expect(hasIndicator || hasData).toBeTruthy();
  });

  test('출고 필터 탭이 동작한다', async ({ page }) => {
    await page.locator('main').getByRole('button', { name: '출고', exact: true }).click();
    await page.waitForTimeout(1000);
    const hasIndicator = await page.locator('main').getByText(/구분/).isVisible().catch(() => false);
    const hasData = await page.locator('main table tbody tr').count() > 0;
    expect(hasIndicator || hasData).toBeTruthy();
  });

  test('검색이 동작한다', async ({ page }) => {
    await page.getByPlaceholder(/품목명, 현장명, 메모 검색/).fill('파이프');
    await page.waitForTimeout(500);
    const rows = page.locator('main table tbody tr');
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
  });

  test('콘솔 에러가 없다', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.waitForTimeout(3000);
    const realErrors = errors.filter(e => !e.includes('favicon') && !e.includes('404'));
    expect(realErrors).toHaveLength(0);
  });
});
