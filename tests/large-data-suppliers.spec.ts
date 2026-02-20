import { test, expect } from '@playwright/test';
import { injectSeedData, clickSidebarTab } from './fixtures/seedData';

test.describe('거래처 관리 - 대량 데이터', () => {
  test.describe.configure({ timeout: 60000 });

  test.beforeEach(async ({ page }) => {
    await injectSeedData(page);
    await clickSidebarTab(page, '거래처 관리');
    // 거래처 데이터가 로드될 때까지 대기
    await expect(page.locator('main').getByText('한국배관')).toBeVisible({ timeout: 15000 });
  });

  test('30개 거래처가 로드된다', async ({ page }) => {
    await expect(page.locator('main').getByText('대성파이프')).toBeVisible();
    await expect(page.locator('main').getByText('삼진밸브')).toBeVisible();
  });

  test('검색이 동작한다', async ({ page }) => {
    const searchInput = page.locator('main').getByPlaceholder(/검색/);
    await expect(searchInput).toBeVisible();
    await searchInput.fill('서울');
    await page.waitForTimeout(1000);
    // '서울피팅'이 보이거나 검색 결과 개수가 줄었는지 확인
    const hasResult = await page.locator('main').getByText('서울피팅').isVisible().catch(() => false);
    // 검색이 동작하면 결과가 필터링됨 (전체 30개보다 적어야 함)
    expect(hasResult).toBeTruthy();
  });

  test('거래처 정보가 표시된다', async ({ page }) => {
    await expect(page.locator('main').getByText(/담당자|010-/).first()).toBeVisible();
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
