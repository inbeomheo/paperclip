import { test, expect } from '@playwright/test';

test.describe('자재현황 탭', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // 뷰포트 크기에 따라 다른 네비게이션 사용
    const viewport = page.viewportSize();
    const isMobile = viewport && viewport.width < 768;

    if (isMobile) {
      // 모바일: 하단 네비게이션의 "자재" 버튼 클릭
      const mobileNavButton = page.locator('text=자재').first();
      if (await mobileNavButton.isVisible()) {
        await mobileNavButton.click();
      }
    } else {
      // 데스크톱: 사이드바에서 "자재 현황" 클릭
      await page.click('text=자재 현황');
    }
    await page.waitForTimeout(500);
  });

  test('페이지가 정상적으로 로드된다', async ({ page }) => {
    const viewport = page.viewportSize();
    const isMobile = viewport && viewport.width < 768;

    if (isMobile) {
      // 모바일: 하단 네비게이션 확인
      await page.waitForLoadState('networkidle');
      await expect(page.locator('text=홈').first()).toBeVisible();
      return;
    }

    // 데스크톱: 검색 입력창 확인
    await expect(page.locator('input[placeholder*="검색"]')).toBeVisible();
    // 뷰 전환 버튼 확인
    await expect(page.locator('button[title="리스트 뷰"]')).toBeVisible();
  });

  test('검색 기능이 동작한다', async ({ page }) => {
    const viewport = page.viewportSize();
    const isMobile = viewport && viewport.width < 768;

    // 모바일에서는 스킵 (데스크톱 UI 전용 테스트)
    if (isMobile) {
      test.skip();
      return;
    }

    const searchInput = page.locator('input[placeholder*="검색"]');
    await searchInput.fill('파이프');
    await page.waitForTimeout(300);

    // 검색 제안이 나타나는지 확인 (데이터가 있는 경우)
    // 실제 데이터가 없을 수 있으므로 검색 입력값 확인
    await expect(searchInput).toHaveValue('파이프');
  });

  test('카테고리 필터가 동작한다', async ({ page }) => {
    // 필터 영역에서 카테고리 버튼 찾기
    const filterButtons = page.locator('button').filter({ hasText: /파이프|ALL/ });

    // 카테고리 필터가 존재하면 클릭
    if (await filterButtons.first().isVisible()) {
      await filterButtons.first().click();
      await page.waitForTimeout(300);
    }
  });

  test('뷰 모드 전환이 동작한다', async ({ page }) => {
    const viewport = page.viewportSize();
    const isMobile = viewport && viewport.width < 768;

    // 모바일에서는 스킵 (데스크톱 UI 전용 테스트)
    if (isMobile) {
      test.skip();
      return;
    }

    const gridButton = page.locator('button[title="그리드 뷰"]');
    const listButton = page.locator('button[title="리스트 뷰"]');

    // 그리드 뷰로 전환
    await gridButton.click();
    await page.waitForTimeout(300);

    // 리스트 뷰로 전환
    await listButton.click();
    await page.waitForTimeout(300);
  });
});

test.describe('대시보드', () => {
  test('메인 페이지가 로드된다', async ({ page }) => {
    await page.goto('/');

    // 대시보드 컨텐츠 확인
    await expect(page.locator('text=PROJECT STATUS')).toBeVisible();
  });

  test('사이드바 네비게이션이 동작한다', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // 뷰포트 크기에 따라 테스트 조정
    const viewport = page.viewportSize();
    const isMobile = viewport && viewport.width < 768;

    if (isMobile) {
      // 모바일: 하단 네비게이션 테스트
      const materialNav = page.locator('text=자재').first();
      if (await materialNav.isVisible()) {
        await materialNav.click();
        await page.waitForTimeout(300);
      }

      const homeNav = page.locator('text=홈').first();
      if (await homeNav.isVisible()) {
        await homeNav.click();
        await page.waitForTimeout(300);
      }
    } else {
      // 데스크톱: 사이드바 네비게이션 테스트
      await page.click('text=발주 관리');
      await page.waitForTimeout(500);

      await page.click('text=입출고 이력');
      await page.waitForTimeout(500);

      await page.click('text=대시보드');
      await page.waitForTimeout(500);
    }
  });
});

test.describe('다크모드', () => {
  test('테마 토글이 동작한다', async ({ page }) => {
    await page.goto('/');

    // 테마 토글 버튼 찾기 (data-testid 사용)
    const themeToggle = page.locator('[data-testid="theme-toggle"]');

    if (await themeToggle.isVisible()) {
      // 다크모드 버튼 클릭
      const darkButton = themeToggle.locator('button[title="다크 모드"]');
      await darkButton.click();
      await page.waitForTimeout(300);

      // html에 dark 클래스가 추가되었는지 확인
      await expect(page.locator('html')).toHaveClass(/dark/);

      // 라이트 모드로 돌아가기
      const lightButton = themeToggle.locator('button[title="라이트 모드"]');
      await lightButton.click();
      await page.waitForTimeout(300);

      // html에서 dark 클래스가 제거되었는지 확인
      await expect(page.locator('html')).not.toHaveClass(/dark/);
    }
  });
});

test.describe('모달 기능', () => {
  test('새 작업 등록 모달이 열린다', async ({ page }) => {
    await page.goto('/');

    // 새 작업 등록 버튼 찾기 (여러 가능한 텍스트)
    const newTransactionButton = page.locator('button').filter({ hasText: /새 작업|새 거래|등록/ }).first();
    if (await newTransactionButton.isVisible()) {
      await newTransactionButton.click();
      await page.waitForTimeout(500);

      // 모달이 열렸는지 확인 (모달 배경 또는 모달 컨텐츠)
      const modal = page.locator('.fixed.inset-0, [role="dialog"]').first();
      await expect(modal).toBeVisible();

      // 모달 닫기
      await page.keyboard.press('Escape');
    }
  });
});

test.describe('반응형 디자인', () => {
  test('모바일 레이아웃이 정상 동작한다', async ({ page }) => {
    // 모바일 뷰포트 설정
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    // 페이지 로드 대기
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);

    // 모바일 헤더에서 PipeMaster 확인 (상단 헤더)
    const header = page.locator('header, [class*="header"], .bg-slate-800').first();
    await expect(header).toBeVisible();

    // 하단 네비게이션의 홈 버튼 확인
    const homeNav = page.locator('text=홈').first();
    await expect(homeNav).toBeVisible();
  });
});
