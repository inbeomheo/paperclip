import { expect, test } from '@playwright/test';

const isMobileProject = (projectName: string) => projectName === 'mobile';

// 사이드바 탭 클릭 헬퍼 (aside nav 스코핑)
const clickSidebarTab = async (page: any, name: string) => {
  await page.locator('aside nav').getByRole('button', { name }).click();
};

test.describe('Smoke test', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    if (isMobileProject(testInfo.project.name)) {
      test.skip(true, '모바일 프로젝트는 데스크톱 전용 네비/액션 버튼이 없어서 스킵합니다.');
    }

    await page.goto('/');
  });

  test('네비게이션 이동이 렌더링을 바꾼다', async ({ page }) => {
    // 자재 현황
    await clickSidebarTab(page, '자재 현황');
    await expect(page.getByPlaceholder('자재명 검색...')).toBeVisible();

    // 발주 관리
    await clickSidebarTab(page, '발주 관리');
    await expect(page.getByPlaceholder('거래처, 품목명, 메모 검색...')).toBeVisible();

    // 물량 현황
    await clickSidebarTab(page, '물량 현황');
    await expect(page.locator('main').getByText('물량 현황')).toBeVisible();

    // 입출고 이력
    await clickSidebarTab(page, '입출고 이력');
    await expect(page.getByRole('heading', { name: '입출고 이력', exact: true })).toBeVisible();

    // 거래처 관리
    await clickSidebarTab(page, '거래처 관리');
    await expect(page.getByPlaceholder('거래처명, 담당자 검색...')).toBeVisible();
  });

  test('가져오기/내보내기 모달이 열리고 닫힌다', async ({ page }) => {
    // 가져오기
    await page.getByRole('button', { name: '가져오기' }).click();
    await expect(page.getByTestId('import-modal')).toBeVisible();
    await page.getByTestId('import-modal-close').click();
    await expect(page.getByTestId('import-modal')).toBeHidden();

    // 내보내기
    await page.getByRole('button', { name: '내보내기' }).click();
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
