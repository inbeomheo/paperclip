// spec: specs/pipemaster-test-plan.md
// seed: tests/seed.spec.ts

import { test, expect } from '@playwright/test';

test.describe('네비게이션 테스트', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('사이드바 메뉴 전환이 정상 동작한다', async ({ page }) => {
    // 1. 대시보드 버튼 클릭
    await page.getByRole('button', { name: '대시보드' }).click();
    await expect(page.locator('main').getByText('대시보드')).toBeVisible();

    // 2. 자재 현황 버튼 클릭
    await page.getByRole('button', { name: '자재 현황' }).click();
    await expect(page.locator('main').getByText('자재 현황')).toBeVisible();

    // 3. 발주 관리 버튼 클릭
    await page.getByRole('button', { name: '발주 관리' }).click();
    await expect(page.locator('main').getByText('발주 관리').first()).toBeVisible();

    // 4. 물량 현황 버튼 클릭
    await page.getByRole('button', { name: '물량 현황' }).click();
    await expect(page.locator('main').getByText('물량 현황').first()).toBeVisible();

    // 5. 입출고 이력 버튼 클릭
    await page.getByRole('button', { name: '입출고 이력' }).click();
    await expect(page.locator('main').getByText('입출고 이력')).toBeVisible();

    // 6. 거래처 관리 버튼 클릭
    await page.getByRole('button', { name: '거래처 관리' }).click();
    await expect(page.locator('main').getByText('거래처 관리')).toBeVisible();
  });

  test('브레드크럼이 현재 위치를 표시한다', async ({ page }) => {
    // 1. 자재 현황으로 이동
    await page.getByRole('button', { name: '자재 현황' }).click();

    // 2. 브레드크럼 확인
    await expect(page.locator('main').getByText('홈')).toBeVisible();
    await expect(page.locator('main').getByText('/', { exact: true })).toBeVisible();
    await expect(page.locator('main').getByText('자재 현황')).toBeVisible();
  });
});
