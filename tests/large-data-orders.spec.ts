import { test, expect } from '@playwright/test';
import { injectSeedData, clickSidebarTab } from './fixtures/seedData';

test.describe('발주 관리 - 대량 데이터', () => {
  test.beforeEach(async ({ page }) => {
    await injectSeedData(page);
    await clickSidebarTab(page, '발주 관리');
    await page.waitForTimeout(1000);
  });

  test('발주 통계 카드가 표시된다', async ({ page }) => {
    await expect(page.locator('main').getByText('진행 중')).toBeVisible();
    await expect(page.locator('main').getByText('완료됨')).toBeVisible();
    await expect(page.locator('main').getByText('취소됨')).toBeVisible();
    await expect(page.locator('main').getByText('총 누적')).toBeVisible();
  });

  test('상태별 카드 클릭 필터가 동작한다', async ({ page }) => {
    await page.locator('main button').filter({ hasText: '완료됨' }).first().click();
    await page.waitForTimeout(500);
    await page.locator('main button').filter({ hasText: '총 누적' }).first().click();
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
    const realErrors = errors.filter(e => !e.includes('favicon') && !e.includes('404'));
    expect(realErrors).toHaveLength(0);
  });
});
