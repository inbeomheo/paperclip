// spec: specs/pipemaster-test-plan.md
// seed: tests/seed.spec.ts

import { test, expect } from '@playwright/test';

test.describe('자재 관리 테스트', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // 자재 현황 페이지로 이동
    await page.getByRole('button', { name: '자재 현황' }).click();
  });

  test('자재 현황 페이지가 정상 로드된다', async ({ page }) => {
    // 1. 브레드크럼 확인
    await expect(page.locator('main').getByText('자재 현황')).toBeVisible();

    // 2. 검색창 확인
    await expect(page.getByPlaceholder('자재명, 규격, 비고 검색...')).toBeVisible();

    // 3. 뷰 전환 버튼 확인
    await expect(page.getByRole('button', { name: '리스트 뷰' })).toBeVisible();
    await expect(page.getByRole('button', { name: '그리드 뷰' })).toBeVisible();

    // 4. 관리 도구 버튼 확인
    await expect(page.getByRole('button', { name: '관리 도구' })).toBeVisible();
  });

  test('카테고리 필터 버튼이 모두 표시된다', async ({ page }) => {
    // 카테고리 버튼들 확인
    await expect(page.getByRole('button', { name: '전체' })).toBeVisible();
    await expect(page.getByRole('button', { name: '파이프' })).toBeVisible();
    await expect(page.getByRole('button', { name: '이음관 (피팅)' })).toBeVisible();
    await expect(page.getByRole('button', { name: '밸브' })).toBeVisible();
    await expect(page.getByRole('button', { name: '플랜지' })).toBeVisible();
    await expect(page.getByRole('button', { name: '가스켓' })).toBeVisible();
    await expect(page.getByRole('button', { name: '형강류' })).toBeVisible();
    await expect(page.getByRole('button', { name: '힐티' })).toBeVisible();
    await expect(page.getByRole('button', { name: '볼트' })).toBeVisible();
  });

  test('카테고리 필터링이 동작한다', async ({ page }) => {
    // 1. 파이프 카테고리 클릭
    await page.getByRole('button', { name: '파이프' }).click();

    // 2. 전체 버튼 클릭하여 필터 해제
    await page.getByRole('button', { name: '전체' }).click();

    // 필터링이 에러 없이 동작하는지 확인
    await expect(page.locator('main').getByText('자재 현황')).toBeVisible();
  });

  test('뷰 전환이 동작한다', async ({ page }) => {
    // 1. 그리드 뷰로 전환
    await page.getByRole('button', { name: '그리드 뷰' }).click();

    // 2. 리스트 뷰로 전환
    await page.getByRole('button', { name: '리스트 뷰' }).click();

    // 뷰 전환이 에러 없이 완료되는지 확인
    await expect(page.locator('main').getByText('자재 현황')).toBeVisible();
  });

  test('빈 데이터 상태에서 적절한 메시지가 표시된다', async ({ page }) => {
    // 빈 상태 메시지 확인
    await expect(page.locator('main').getByRole('heading', { name: '데이터가 없습니다' })).toBeVisible();
    await expect(page.locator('main').getByText('검색 조건에 맞는 자재를 찾을 수 없습니다.').first()).toBeVisible();
  });

  test('검색창에 입력이 가능하다', async ({ page }) => {
    // 1. 검색창에 텍스트 입력
    const searchInput = page.getByPlaceholder('자재명, 규격, 비고 검색...');
    await searchInput.fill('테스트 검색어');

    // 2. 입력값 확인
    await expect(searchInput).toHaveValue('테스트 검색어');
  });

  test('재고/대기 범례가 표시된다', async ({ page }) => {
    // 범례 확인
    await expect(page.getByText('범례:')).toBeVisible();
    await expect(page.getByText('사용', { exact: true })).toBeVisible();
    await expect(page.getByText('재고', { exact: true })).toBeVisible();
    await expect(page.getByText('대기', { exact: true })).toBeVisible();
  });

  test('일괄 작업 버튼이 표시된다', async ({ page }) => {
    // 일괄 작업 버튼들 확인
    await expect(page.getByRole('button', { name: '일괄 수정' })).toBeVisible();
    await expect(page.getByRole('button', { name: '발주', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '출고', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '삭제' })).toBeVisible();
  });
});
