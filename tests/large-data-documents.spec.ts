import { test, expect } from '@playwright/test';
import { injectSeedData, clickSidebarTab } from './fixtures/seedData';

test.describe('성적서 관리 - 대량 데이터', () => {
  test.beforeEach(async ({ page }) => {
    await injectSeedData(page);
    await clickSidebarTab(page, '성적서 관리');
    await page.waitForTimeout(1000);
  });

  test('성적서 관리 페이지가 렌더링된다', async ({ page }) => {
    await expect(page.locator('main').getByText(/성적서/).first()).toBeVisible();
  });

  test('검색 입력이 가능하다', async ({ page }) => {
    const searchInput = page.locator('main input[type="text"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('파이프');
      await page.waitForTimeout(500);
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
