import { test, expect } from '@playwright/test';
import { injectSeedData, clickSidebarTab } from './fixtures/seedData';

test.describe('물량 현황 - 대량 데이터', () => {
  test.beforeEach(async ({ page }) => {
    await injectSeedData(page);
    await clickSidebarTab(page, '물량 현황');
    await page.waitForTimeout(1000);
  });

  test('물량 현황 페이지가 렌더링된다', async ({ page }) => {
    await expect(page.locator('main').getByRole('heading', { name: '물량 현황' })).toBeVisible();
  });

  test('카테고리 데이터가 표시된다', async ({ page }) => {
    // select option이 아닌 visible 텍스트를 찾음
    await expect(page.locator('main td, main th, main span, main div').filter({ hasText: /파이프/ }).first()).toBeVisible();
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
