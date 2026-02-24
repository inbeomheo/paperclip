import { test, expect } from '@playwright/test'
import { testConcept } from '../fixtures/test-data'
import { navigateTo, generateUniqueTitle, waitForLoading } from '../utils/helpers'

test.describe('개념 관리 (CRUD)', () => {
  test('새 개념을 생성할 수 있다', async ({ page }) => {
    const uniqueTitle = generateUniqueTitle('생성 테스트')

    // 개념 생성 페이지로 이동
    await navigateTo(page, '/concepts/new')

    // 폼이 로드될 때까지 대기
    await page.waitForSelector('#title', { state: 'visible', timeout: 10000 })

    // 제목 입력 (id 셀렉터 사용)
    await page.locator('#title').fill(uniqueTitle)

    // 5살 정의 입력
    await page.locator('#definitionL5').fill(testConcept.definitionL5)

    // 생성 버튼 클릭
    await page.getByRole('button', { name: '생성' }).click()

    // 목록 페이지로 이동 확인
    await page.waitForURL('/concepts', { timeout: 15000 })

    // 생성된 개념이 목록에 표시되는지 확인
    await expect(page.getByText(uniqueTitle)).toBeVisible({ timeout: 10000 })
  })

  test('개념 목록에서 생성된 개념을 확인할 수 있다', async ({ page }) => {
    const uniqueTitle = generateUniqueTitle('목록 테스트')

    // 먼저 개념 생성
    await navigateTo(page, '/concepts/new')
    await page.waitForSelector('#title', { state: 'visible', timeout: 10000 })
    await page.locator('#title').fill(uniqueTitle)
    await page.getByRole('button', { name: '생성' }).click()
    await page.waitForURL('/concepts', { timeout: 15000 })

    // 개념 목록 페이지로 이동
    await navigateTo(page, '/concepts')
    await waitForLoading(page)

    // 개념이 목록에 표시되는지 확인
    await expect(page.getByText(uniqueTitle)).toBeVisible({ timeout: 10000 })

    // 개념 카드 클릭
    await page.getByText(uniqueTitle).first().click()

    // 상세 페이지로 이동 확인
    await page.waitForLoadState('networkidle')
    await expect(page.url()).toContain('/concepts/')
  })

  test('개념을 수정할 수 있다', async ({ page }) => {
    const originalTitle = generateUniqueTitle('수정 전')
    const updatedTitle = generateUniqueTitle('수정 후')

    // 먼저 개념 생성
    await navigateTo(page, '/concepts/new')
    await page.waitForSelector('#title', { state: 'visible', timeout: 10000 })
    await page.locator('#title').fill(originalTitle)
    await page.getByRole('button', { name: '생성' }).click()
    await page.waitForURL('/concepts', { timeout: 15000 })

    // 생성된 개념 클릭하여 상세 페이지로 이동
    await page.getByText(originalTitle).first().click()
    await page.waitForLoadState('networkidle')

    // 수정 버튼 클릭 (연필 아이콘)
    await page.locator('a[href*="/edit"]').click()

    // 수정 페이지 확인
    await page.waitForURL(/\/edit/, { timeout: 10000 })
    await page.waitForSelector('#title', { state: 'visible', timeout: 10000 })

    // 제목 수정
    await page.locator('#title').clear()
    await page.locator('#title').fill(updatedTitle)

    // 수정 버튼 클릭
    await page.getByRole('button', { name: '수정' }).click()

    // 목록 페이지로 이동 확인
    await page.waitForURL('/concepts', { timeout: 15000 })

    // 수정된 제목이 목록에 표시되는지 확인
    await expect(page.getByText(updatedTitle)).toBeVisible({ timeout: 10000 })
  })

  test('개념을 삭제할 수 있다', async ({ page }) => {
    const uniqueTitle = generateUniqueTitle('삭제 테스트')

    // 먼저 개념 생성
    await navigateTo(page, '/concepts/new')
    await page.waitForSelector('#title', { state: 'visible', timeout: 10000 })
    await page.locator('#title').fill(uniqueTitle)
    await page.getByRole('button', { name: '생성' }).click()
    await page.waitForURL('/concepts', { timeout: 15000 })

    // 생성된 개념 클릭하여 상세 페이지로 이동
    await page.getByText(uniqueTitle).first().click()
    await page.waitForLoadState('networkidle')

    // 확인 다이얼로그 핸들러 설정
    page.once('dialog', dialog => dialog.accept())

    // 삭제 버튼 클릭 (휴지통 아이콘)
    await page.locator('button:has(svg.lucide-trash-2)').click()

    // 목록 페이지로 이동 확인
    await page.waitForURL('/concepts', { timeout: 15000 })

    // 삭제된 개념이 목록에서 사라졌는지 확인
    await expect(page.getByText(uniqueTitle)).not.toBeVisible({ timeout: 5000 })
  })
})
