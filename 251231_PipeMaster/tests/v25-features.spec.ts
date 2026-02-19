// v2.5.0 신규 기능 E2E 테스트 (데스크톱 전용 - 사이드바 네비게이션 기반)
import { test, expect } from '@playwright/test';

test.describe('보고서 센터 테스트', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '데스크톱 전용 테스트');
    await page.goto('/');
    await page.getByRole('button', { name: '보고서' }).click();
  });

  test('보고서 탭으로 이동하면 필터 바가 표시된다', async ({ page }) => {
    // 기간 필터 (날짜 입력 2개)
    const dateInputs = page.locator('input[type="date"]');
    await expect(dateInputs.first()).toBeVisible();
    await expect(dateInputs.nth(1)).toBeVisible();

    // 카테고리/거래처 셀렉트 (select 요소로 확인)
    const selects = page.locator('select');
    await expect(selects.first()).toBeVisible();
    await expect(selects.nth(1)).toBeVisible();
  });

  test('PDF 내보내기 버튼이 표시된다', async ({ page }) => {
    await expect(page.getByRole('button', { name: /PDF/ })).toBeVisible();
  });

  test('Excel 내보내기 버튼이 표시된다', async ({ page }) => {
    await expect(page.getByRole('button', { name: /Excel/ })).toBeVisible();
  });

  test('서브탭 4개가 모두 표시된다', async ({ page }) => {
    await expect(page.getByRole('button', { name: '재고 현황' })).toBeVisible();
    await expect(page.getByRole('button', { name: '발주 분석' })).toBeVisible();
    await expect(page.getByRole('button', { name: '비용 추이' })).toBeVisible();
    await expect(page.getByRole('button', { name: '분석', exact: true })).toBeVisible();
  });

  test('재고 현황 서브탭이 기본 선택된다', async ({ page }) => {
    // 재고 현황 관련 요약 카드가 표시되어야 함
    await expect(page.getByText('총 자재').first()).toBeVisible();
  });

  test('발주 분석 서브탭으로 전환된다', async ({ page }) => {
    await page.getByRole('button', { name: '발주 분석' }).click();
    // 발주 관련 콘텐츠가 보여야 함
    await expect(page.getByText(/발주/).first()).toBeVisible();
  });

  test('비용 추이 서브탭으로 전환된다', async ({ page }) => {
    await page.getByRole('button', { name: '비용 추이' }).click();
    // 비용 관련 콘텐츠가 보여야 함
    await expect(page.getByText(/비용|총 비용/).first()).toBeVisible();
  });

  test('분석 대시보드 서브탭으로 전환된다', async ({ page }) => {
    await page.getByRole('button', { name: '분석', exact: true }).click();
    // ABC 분석 등 분석 콘텐츠가 보여야 함
    await expect(page.getByText(/ABC 분석/).first()).toBeVisible();
  });
});

test.describe('변경 이력 (감사 추적) 테스트', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '데스크톱 전용 테스트');
    await page.goto('/');
    await page.getByRole('button', { name: '변경 이력' }).click();
  });

  test('변경 이력 페이지가 정상 로드된다', async ({ page }) => {
    await expect(page.getByRole('heading', { name: '변경 이력' })).toBeVisible();
    await expect(page.getByText(/총 \d+건의 기록/)).toBeVisible();
  });

  test('검색창이 표시된다', async ({ page }) => {
    await expect(page.getByPlaceholder(/검색/)).toBeVisible();
  });

  test('필터 셀렉트가 표시된다', async ({ page }) => {
    // 엔티티 타입 필터 + 액션 필터 (select 요소로 확인)
    const selects = page.locator('select');
    await expect(selects.first()).toBeVisible();
    await expect(selects.nth(1)).toBeVisible();
  });

  test('6개월 이전 삭제 버튼이 표시된다', async ({ page }) => {
    await expect(page.getByRole('button', { name: /6개월 이전 삭제/ })).toBeVisible();
  });
});

test.describe('네비게이션 확장 테스트 (v2.5)', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '데스크톱 전용 테스트');
    await page.goto('/');
  });

  test('사이드바에 보고서 메뉴가 표시된다', async ({ page }) => {
    await expect(page.getByRole('button', { name: '보고서' })).toBeVisible();
  });

  test('사이드바에 변경 이력 메뉴가 표시된다', async ({ page }) => {
    await expect(page.getByRole('button', { name: '변경 이력' })).toBeVisible();
  });

  test('보고서 → 변경 이력 → 대시보드 전환이 정상 동작한다', async ({ page }) => {
    // 1. 보고서 이동
    await page.getByRole('button', { name: '보고서' }).click();
    await expect(page.getByRole('button', { name: '재고 현황' })).toBeVisible();

    // 2. 변경 이력 이동
    await page.getByRole('button', { name: '변경 이력' }).click();
    await expect(page.getByRole('heading', { name: '변경 이력' })).toBeVisible();

    // 3. 대시보드 복귀
    await page.getByRole('button', { name: '대시보드' }).click();
    await expect(page.getByText('PROJECT STATUS')).toBeVisible();
  });
});

test.describe('대시보드 저재고 경고 테스트', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '데스크톱 전용 테스트');
    await page.goto('/');
    await page.getByRole('button', { name: '대시보드' }).click();
  });

  test('대시보드에 저재고 경고 섹션이 조건부로 표시된다', async ({ page }) => {
    // 저재고 경고는 안전재고 미달 품목이 있을 때만 표시됨
    // 데이터가 없으면 표시되지 않으므로 두 경우 모두 허용
    const alert = page.getByText('저재고 경고');
    const isVisible = await alert.isVisible().catch(() => false);

    if (isVisible) {
      // 저재고 경고가 있으면 건수 배지도 있어야 함
      await expect(page.getByText(/\d+건/)).toBeVisible();
    }
    // 저재고 품목이 없으면 경고가 안 보이는 것이 정상
  });
});
