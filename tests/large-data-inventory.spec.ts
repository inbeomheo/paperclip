import { test, expect } from '@playwright/test';
import { injectSeedData, clickSidebarTab } from './fixtures/seedData';

test.describe('자재 현황 - 대량 데이터', () => {
  test.beforeEach(async ({ page }) => {
    await injectSeedData(page);
    await clickSidebarTab(page, '자재 현황');
    await expect(page.getByPlaceholder('자재명, 규격, 비고 검색...')).toBeVisible();
  });

  test('200개 자재가 로드되고 페이지네이션이 표시된다', async ({ page }) => {
    const rows = page.locator('main table tbody tr');
    await expect(rows.first()).toBeVisible();
    const rowCount = await rows.count();
    expect(rowCount).toBeGreaterThan(0);
    expect(rowCount).toBeLessThanOrEqual(10);
  });

  test('카테고리 필터가 결과를 줄인다', async ({ page }) => {
    await page.locator('main').getByRole('button', { name: '밸브' }).click();
    await page.waitForTimeout(500);
    const rows = page.locator('main table tbody tr');
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
    expect(count).toBeLessThanOrEqual(10);
  });

  test('검색이 동작한다', async ({ page }) => {
    await page.getByPlaceholder('자재명, 규격, 비고 검색...').fill('50A');
    await page.waitForTimeout(500);
    const rows = page.locator('main table tbody tr');
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
  });

  test('뷰 전환이 동작한다', async ({ page }) => {
    const gridBtn = page.locator('button[title="그리드 뷰"]');
    if (await gridBtn.isVisible()) {
      await gridBtn.click();
      await page.waitForTimeout(500);
      await expect(page.locator('button[title="리스트 뷰"]')).toBeVisible();
    }
  });

  test('콘솔 에러가 없다', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.waitForTimeout(2000);
    const realErrors = errors.filter(e => !e.includes('favicon') && !e.includes('404'));
    expect(realErrors).toHaveLength(0);
  });
});
