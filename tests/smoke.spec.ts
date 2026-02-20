import { expect, test } from '@playwright/test';

const isMobileProject = (projectName: string) => projectName === 'mobile';

test.describe('Smoke test', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    if (isMobileProject(testInfo.project.name)) {
      test.skip(true, '모바일 프로젝트는 데스크톱 전용 네비/액션 버튼이 없어서 스킵합니다.');
    }

    await page.goto('/');
  });

  test('네비게이션 이동이 렌더링을 바꾼다', async ({ page }) => {
    await expect(page.getByTestId('nav-dashboard')).toHaveClass(/bg-brand-500/);

    await page.getByTestId('nav-inventory').click();
    await expect(page.getByTestId('nav-inventory')).toHaveClass(/bg-brand-500/);
    await expect(page.getByPlaceholder('자재명, 규격, 비고 검색...')).toBeVisible();

    await page.getByTestId('nav-orders').click();
    await expect(page.getByTestId('nav-orders')).toHaveClass(/bg-brand-500/);
    await expect(page.getByPlaceholder('거래처, 품목명, 메모 검색...')).toBeVisible();

    await page.getByTestId('nav-quantity').click();
    await expect(page.getByTestId('nav-quantity')).toHaveClass(/bg-brand-500/);

    await page.getByTestId('nav-history').click();
    await expect(page.getByTestId('nav-history')).toHaveClass(/bg-brand-500/);

    await page.getByTestId('nav-suppliers').click();
    await expect(page.getByTestId('nav-suppliers')).toHaveClass(/bg-brand-500/);
    await expect(page.getByPlaceholder('거래처명, 담당자 검색...')).toBeVisible();
  });

  test('가져오기/내보내기 모달이 열리고 닫힌다', async ({ page }) => {
    await page.getByTestId('top-import-button').click();
    await expect(page.getByTestId('import-modal')).toBeVisible();
    await page.getByTestId('import-modal-close').click();
    await expect(page.getByTestId('import-modal')).toBeHidden();

    await page.getByTestId('top-export-button').click();
    await expect(page.getByTestId('export-modal')).toBeVisible();
    await page.getByTestId('export-modal-close').click();
    await expect(page.getByTestId('export-modal')).toBeHidden();
  });

  test('테마 토글이 동작한다', async ({ page }) => {
    const themeButtons = page.getByTestId('theme-toggle').locator('button');

    await themeButtons.nth(0).click();
    await expect
      .poll(async () => await page.evaluate(() => document.documentElement.classList.contains('dark')))
      .toBe(false);

    await themeButtons.nth(2).click();
    await expect
      .poll(async () => await page.evaluate(() => document.documentElement.classList.contains('dark')))
      .toBe(true);

    await themeButtons.nth(0).click();
    await expect
      .poll(async () => await page.evaluate(() => document.documentElement.classList.contains('dark')))
      .toBe(false);
  });
});
