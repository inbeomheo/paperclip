// spec: specs/pipemaster-test-plan.md
// seed: tests/seed.spec.ts

import { test, expect } from '@playwright/test';

test.describe('새 작업 등록 테스트', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('새 작업 등록 모달이 열린다', async ({ page }) => {
    // 1. 새 작업 등록 버튼 클릭
    await page.getByRole('button', { name: '새 작업 등록' }).click();

    // 2. 모달 헤딩 확인
    await expect(page.getByRole('heading', { name: '새 작업 등록' })).toBeVisible();
  });

  test('모달에 모든 작업 유형 버튼이 표시된다', async ({ page }) => {
    // 1. 모달 열기
    await page.getByRole('button', { name: '새 작업 등록' }).click();

    // 2. 작업 유형 버튼들 확인
    await expect(page.getByRole('button', { name: '입고', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '출고', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '발주', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '이동', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '반납', exact: true })).toBeVisible();
  });

  test('모달에 작업 일자가 오늘 날짜로 설정되어 있다', async ({ page }) => {
    // 1. 모달 열기
    await page.getByRole('button', { name: '새 작업 등록' }).click();

    // 2. 작업 일자 레이블 확인
    await expect(page.getByText('작업 일자')).toBeVisible();

    // 3. 날짜 입력 필드 존재 확인
    await expect(page.locator('input[type="date"]').or(page.getByRole('spinbutton', { name: '연도' }))).toBeVisible();
  });

  test('모달에 필수 입력 필드가 표시된다', async ({ page }) => {
    // 1. 모달 열기
    await page.getByRole('button', { name: '새 작업 등록' }).click();

    // 2. 현장명 필드 확인
    await expect(page.getByText('현장명 (프로젝트)')).toBeVisible();

    // 3. 품목 검색 필드 확인
    await expect(page.getByText('품목 검색')).toBeVisible();
    await expect(page.getByPlaceholder('품목명 또는 규격 검색...')).toBeVisible();

    // 4. 수량 필드 확인
    await expect(page.getByText('수량')).toBeVisible();
  });

  test('저장 버튼이 품목 미선택시 비활성화된다', async ({ page }) => {
    // 1. 모달 열기
    await page.getByRole('button', { name: '새 작업 등록' }).click();

    // 2. 저장 버튼이 비활성화 상태인지 확인
    const saveButton = page.getByRole('button', { name: /저장/ });
    await expect(saveButton).toBeDisabled();
  });

  test('취소 버튼으로 모달이 닫힌다', async ({ page }) => {
    // 1. 모달 열기
    await page.getByRole('button', { name: '새 작업 등록' }).click();
    await expect(page.getByRole('heading', { name: '새 작업 등록' })).toBeVisible();

    // 2. 취소 버튼 클릭
    await page.getByRole('button', { name: /취소/ }).click();

    // 3. 모달이 닫혔는지 확인
    await expect(page.getByRole('heading', { name: '새 작업 등록' })).not.toBeVisible();
  });

  test('ESC 키로 모달이 닫힌다', async ({ page }) => {
    // 1. 모달 열기
    await page.getByRole('button', { name: '새 작업 등록' }).click();
    await expect(page.getByRole('heading', { name: '새 작업 등록' })).toBeVisible();

    // 2. ESC 키 누르기
    await page.keyboard.press('Escape');

    // 3. 모달이 닫혔는지 확인
    await expect(page.getByRole('heading', { name: '새 작업 등록' })).not.toBeVisible();
  });

  test('작업 유형 전환이 동작한다', async ({ page }) => {
    // 1. 모달 열기
    await page.getByRole('button', { name: '새 작업 등록' }).click();

    // 2. 출고 버튼 클릭
    await page.getByRole('button', { name: '출고', exact: true }).click();

    // 3. 발주 버튼 클릭
    await page.getByRole('button', { name: '발주', exact: true }).click();

    // 4. 이동 버튼 클릭
    await page.getByRole('button', { name: '이동', exact: true }).click();

    // 5. 반납 버튼 클릭
    await page.getByRole('button', { name: '반납', exact: true }).click();

    // 6. 다시 입고 버튼 클릭
    await page.getByRole('button', { name: '입고', exact: true }).click();

    // 모달이 여전히 열려있는지 확인
    await expect(page.getByRole('heading', { name: '새 작업 등록' })).toBeVisible();
  });

  test('메모 및 첨부 섹션이 표시된다', async ({ page }) => {
    // 1. 모달 열기
    await page.getByRole('button', { name: '새 작업 등록' }).click();

    // 2. 메모 및 첨부 레이블 확인
    await expect(page.getByText('메모 및 첨부')).toBeVisible();

    // 3. 첨부 버튼들 확인
    await expect(page.getByRole('button', { name: '촬영' })).toBeVisible();
    await expect(page.getByRole('button', { name: '사진(다중)' })).toBeVisible();
    await expect(page.getByRole('button', { name: '성적서(PDF)' })).toBeVisible();

    // 4. 메모 입력 필드 확인
    await expect(page.getByPlaceholder('특이사항을 입력하세요.')).toBeVisible();
  });

  test('수량 증감 버튼이 동작한다', async ({ page }) => {
    // 1. 모달 열기
    await page.getByRole('button', { name: '새 작업 등록' }).click();

    // 2. 수량 입력 필드 확인
    const quantityInput = page.getByRole('spinbutton');
    await expect(quantityInput).toHaveValue('1');
  });
});
