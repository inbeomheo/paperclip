// spec: specs/pipemaster-test-plan.md
// seed: tests/seed.spec.ts

import { test, expect } from '@playwright/test';

test.describe('거래처 관리 테스트', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // 거래처 관리 페이지로 이동
    await page.getByRole('button', { name: '거래처 관리' }).click();
  });

  test('거래처 관리 페이지가 정상 로드된다', async ({ page }) => {
    // 1. 페이지 헤딩 확인
    await expect(page.locator('main').getByRole('heading', { name: '거래처 관리' })).toBeVisible();

    // 2. 검색창 확인
    await expect(page.getByPlaceholder('거래처명, 담당자 검색...')).toBeVisible();

    // 3. 뷰 전환 버튼 확인
    await expect(page.locator('main').getByRole('button', { name: '리스트 뷰' })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: '그리드 뷰' })).toBeVisible();

    // 4. 등록 버튼 확인
    await expect(page.locator('main').getByRole('button', { name: '등록', exact: true })).toBeVisible();
  });

  test('빈 상태에서 적절한 메시지가 표시된다', async ({ page }) => {
    // 1. 빈 상태 메시지 확인
    await expect(page.getByText('등록된 거래처가 없습니다')).toBeVisible();
    await expect(page.getByText('새로운 공급업체를 등록하여 발주 관리를 시작하세요.')).toBeVisible();

    // 2. 새 거래처 등록 버튼 확인
    await expect(page.getByRole('button', { name: '새 거래처 등록하기' })).toBeVisible();
  });

  test('거래처 등록 모달이 열린다', async ({ page }) => {
    // 1. 등록 버튼 클릭 (main 영역 내, exact match)
    await page.locator('main').getByRole('button', { name: '등록', exact: true }).click();

    // 2. 모달이 열리는지 확인 - "새 거래처 등록" 헤딩 확인
    await expect(page.getByRole('heading', { name: '새 거래처 등록' })).toBeVisible({ timeout: 3000 });
  });

  test('새 거래처 등록하기 버튼으로 모달이 열린다', async ({ page }) => {
    // 1. 새 거래처 등록하기 버튼 클릭
    await page.getByRole('button', { name: '새 거래처 등록하기' }).click();

    // 2. 모달이 열리는지 확인 - "새 거래처 등록" 헤딩 확인
    await expect(page.getByRole('heading', { name: '새 거래처 등록' })).toBeVisible({ timeout: 3000 });
  });

  test('뷰 전환이 동작한다', async ({ page }) => {
    // 1. 그리드 뷰 버튼 클릭
    await page.getByRole('button', { name: '그리드 뷰' }).click();

    // 2. 리스트 뷰 버튼 클릭
    await page.getByRole('button', { name: '리스트 뷰' }).click();

    // 뷰 전환이 에러 없이 완료되는지 확인
    await expect(page.getByRole('heading', { name: '거래처 관리' })).toBeVisible();
  });
});
