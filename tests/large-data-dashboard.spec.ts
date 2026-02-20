import { test, expect } from '@playwright/test';
import { injectSeedData } from './fixtures/seedData';

test.describe('대시보드 - 대량 데이터', () => {
  test.beforeEach(async ({ page }) => {
    await injectSeedData(page);
  });

  test('대시보드 통계가 렌더링된다', async ({ page }) => {
    await expect(page.locator('main').getByText('자재 투입 공정률')).toBeVisible();
  });

  test('공정률 퍼센트가 표시된다', async ({ page }) => {
    // h1 내 공정률 퍼센트
    await expect(page.locator('h1').getByText('%')).toBeVisible();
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
    const realErrors = errors.filter(e => !e.includes('favicon') && !e.includes('404'));
    expect(realErrors).toHaveLength(0);
  });
});
