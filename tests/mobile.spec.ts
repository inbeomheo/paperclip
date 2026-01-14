import { test, expect } from '@playwright/test';

// 모바일 뷰포트 사용 (chromium 기반)
test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});

test.describe('모바일 버전 테스트', () => {
  test('모바일 홈 페이지가 로드된다', async ({ page }) => {
    await page.goto('/m');
    await page.waitForLoadState('networkidle');

    // 헤더 확인
    await expect(page.locator('text=PipeMaster')).toBeVisible();
    await expect(page.locator('text=조회 모드')).toBeVisible();

    // 오늘 작업 현황 카드 확인
    await expect(page.locator('text=오늘 작업 현황')).toBeVisible();

    // 하단 네비게이션 확인 - 버튼 역할로 더 구체적으로 찾기
    await expect(page.getByRole('button', { name: '홈' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^재고$/ })).toBeVisible();
    await expect(page.getByRole('button', { name: '이력' })).toBeVisible();
  });

  test('재고 탭으로 이동한다', async ({ page }) => {
    await page.goto('/m');
    await page.waitForLoadState('networkidle');

    // 재고 탭 클릭
    await page.getByRole('button', { name: /^재고$/ }).click();
    await page.waitForTimeout(500);

    // 검색 입력창 확인
    await expect(page.getByPlaceholder('품목명, 규격 검색')).toBeVisible();

    // 필터 버튼 확인
    await expect(page.getByRole('button', { name: '필터' })).toBeVisible();
  });

  test('입출고 탭이 열린다', async ({ page }) => {
    await page.goto('/m');
    await page.waitForLoadState('networkidle');

    // 입출고 버튼 클릭 (가운데 원형 버튼)
    const quickTransactionButton = page.locator('nav button').nth(2); // 가운데 버튼
    await quickTransactionButton.click();
    await page.waitForTimeout(500);

    // 빠른 입출고 페이지 확인
    await expect(page.getByRole('heading', { name: '빠른 입출고' })).toBeVisible();
    await expect(page.getByRole('button', { name: '자재 선택' })).toBeVisible();
  });

  test('이력 탭이 열린다', async ({ page }) => {
    await page.goto('/m');
    await page.waitForLoadState('networkidle');

    // 이력 탭 클릭
    await page.getByRole('button', { name: '이력' }).click();
    await page.waitForTimeout(500);

    // 필터 옵션 확인 - 더 구체적인 locator
    const filterButtons = page.locator('button.rounded-full');
    await expect(filterButtons.first()).toBeVisible();
  });

  test('발주 탭이 열린다', async ({ page }) => {
    await page.goto('/m');
    await page.waitForLoadState('networkidle');

    // 발주 탭 클릭 (하단 네비게이션의 마지막 버튼)
    const ordersTab = page.locator('nav button').last();
    await ordersTab.click();
    await page.waitForTimeout(500);

    // 발주 현황 확인
    await expect(page.locator('text=발주 현황')).toBeVisible();
    await expect(page.getByRole('button', { name: /진행중/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /완료/ })).toBeVisible();
  });

  test('자재 선택으로 입출고 화면에 진입한다', async ({ page }) => {
    await page.goto('/m');
    await page.waitForLoadState('networkidle');

    // 입출고 탭으로 이동
    const quickTransactionButton = page.locator('nav button').nth(2);
    await quickTransactionButton.click();
    await page.waitForTimeout(500);

    // 자재 선택 클릭
    await page.getByRole('button', { name: '자재 선택' }).click();
    await page.waitForTimeout(300);

    // 검색 모달이 열렸는지 확인
    await expect(page.getByPlaceholder('품목명, 규격 검색...')).toBeVisible();
  });
});
