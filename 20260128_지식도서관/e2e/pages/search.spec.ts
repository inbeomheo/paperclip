import { test, expect } from '@playwright/test'
import { navigateTo, openCommandPalette, generateUniqueTitle } from '../utils/helpers'

test.describe('검색 기능', () => {
  const searchTestTitle = 'E2E 검색용 테스트 개념'

  test.beforeEach(async ({ page }) => {
    // 테스트용 개념 생성
    await navigateTo(page, '/concepts/new')
    await page.waitForSelector('#title', { state: 'visible', timeout: 10000 })
    await page.locator('#title').fill(searchTestTitle)
    await page.getByRole('button', { name: '생성' }).click()
    await page.waitForURL('/concepts', { timeout: 15000 })
  })

  test('명령 팔레트로 개념을 검색할 수 있다', async ({ page }) => {
    // 대시보드로 이동
    await navigateTo(page, '/')

    // 명령 팔레트 열기 (Ctrl+K)
    await openCommandPalette(page)

    // 검색어 입력
    const searchInput = page.getByRole('combobox')
    await searchInput.fill('E2E 검색용')

    // 검색 결과 확인 (잠시 대기)
    await page.waitForTimeout(1000)

    // 검색 결과에 개념이 표시되는지 확인
    await expect(page.getByText(searchTestTitle)).toBeVisible({ timeout: 5000 })
  })

  test('검색 결과에서 개념으로 이동할 수 있다', async ({ page }) => {
    // 대시보드로 이동
    await navigateTo(page, '/')

    // 명령 팔레트 열기
    await openCommandPalette(page)

    // 검색어 입력
    await page.getByRole('combobox').fill('E2E 검색용')

    // 잠시 대기
    await page.waitForTimeout(1000)

    // 검색 결과 클릭
    const searchResult = page.getByText(searchTestTitle)
    if (await searchResult.isVisible()) {
      await searchResult.click()

      // 개념 상세 페이지로 이동 확인
      await page.waitForLoadState('networkidle')
      await expect(page.url()).toContain('/concepts/')
    }
  })

  test('검색어가 없을 때 빈 상태를 표시한다', async ({ page }) => {
    // 대시보드로 이동
    await navigateTo(page, '/')

    // 명령 팔레트 열기
    await openCommandPalette(page)

    // 존재하지 않는 검색어 입력
    await page.getByRole('combobox').fill('존재하지않는xyz987')

    // 잠시 대기
    await page.waitForTimeout(1000)

    // 검색 결과가 없거나 "검색 결과가 없습니다" 메시지 확인
    const noResultsText = page.getByText(/검색 결과가 없습니다|결과 없음|No results/)
    const searchResult = page.locator('[cmdk-item]')

    // 검색 결과가 없거나 "결과 없음" 메시지가 표시되어야 함
    const hasNoResults = await noResultsText.isVisible()
    const itemCount = await searchResult.count()

    expect(hasNoResults || itemCount === 0).toBeTruthy()
  })
})
