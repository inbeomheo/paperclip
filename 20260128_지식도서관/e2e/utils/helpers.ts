import { Page, expect } from '@playwright/test'

// 명령 팔레트 열기
export async function openCommandPalette(page: Page) {
  await page.keyboard.press('Control+k')
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 })
}

// 명령 팔레트 닫기
export async function closeCommandPalette(page: Page) {
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
}

// 페이지 네비게이션 (사이드바 사용)
export async function navigateTo(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
}

// 토스트 메시지 확인
export async function expectToast(page: Page, message: string) {
  await expect(page.getByText(message)).toBeVisible({ timeout: 5000 })
}

// 개념 생성 헬퍼
export async function createConcept(
  page: Page,
  data: { title: string; description?: string; definitionL5?: string; domain?: string }
) {
  await page.goto('/concepts/new')
  await page.waitForLoadState('networkidle')

  // 제목 입력
  await page.getByLabel('제목').fill(data.title)

  // 설명 입력 (마크다운 에디터)
  if (data.description) {
    const descEditor = page.locator('.w-md-editor-text-input')
    if (await descEditor.isVisible()) {
      await descEditor.fill(data.description)
    }
  }

  // 5살 정의 입력
  if (data.definitionL5) {
    await page.getByLabel('5살에게 설명하기').fill(data.definitionL5)
  }

  // 도메인 선택
  if (data.domain) {
    await page.locator('#domain').selectOption(data.domain)
  }

  // 저장 버튼 클릭
  await page.getByRole('button', { name: '생성' }).click()

  // 목록 페이지로 이동 대기
  await page.waitForURL('/concepts', { timeout: 10000 })
}

// 개념 삭제 헬퍼
export async function deleteConcept(page: Page, conceptTitle: string) {
  // 개념 목록에서 해당 개념 찾기
  await page.goto('/concepts')
  await page.waitForLoadState('networkidle')

  // 개념 카드 클릭하여 상세 페이지로 이동
  await page.getByText(conceptTitle).first().click()
  await page.waitForLoadState('networkidle')

  // 확인 다이얼로그 핸들러 설정
  page.once('dialog', dialog => dialog.accept())

  // 삭제 버튼 클릭
  await page.getByRole('button').filter({ has: page.locator('svg.lucide-trash-2') }).click()

  // 목록 페이지로 이동 대기
  await page.waitForURL('/concepts', { timeout: 10000 })
}

// 일간 노트 생성/수정 헬퍼
export async function fillDailyNote(
  page: Page,
  data: { curiosity?: string; execution?: string; feedback?: string; insightL5?: string }
) {
  await page.goto('/daily')
  await page.waitForLoadState('networkidle')

  if (data.curiosity) {
    const curiosityInput = page.locator('textarea').first()
    await curiosityInput.fill(data.curiosity)
  }

  if (data.execution) {
    const executionInput = page.locator('textarea').nth(1)
    await executionInput.fill(data.execution)
  }

  if (data.feedback) {
    const feedbackInput = page.locator('textarea').nth(2)
    await feedbackInput.fill(data.feedback)
  }

  if (data.insightL5) {
    const insightInput = page.locator('textarea').nth(3)
    await insightInput.fill(data.insightL5)
  }
}

// 랜덤 문자열 생성
export function generateRandomString(length: number = 8): string {
  return Math.random().toString(36).substring(2, 2 + length)
}

// 테스트용 고유 제목 생성
export function generateUniqueTitle(prefix: string = 'E2E 테스트'): string {
  return `${prefix} ${generateRandomString()}`
}

// 요소가 보일 때까지 대기
export async function waitForElement(page: Page, selector: string, timeout: number = 5000) {
  await page.waitForSelector(selector, { state: 'visible', timeout })
}

// 로딩 완료 대기
export async function waitForLoading(page: Page) {
  // "로딩 중..." 텍스트가 사라질 때까지 대기
  const loadingText = page.getByText('로딩 중...')
  if (await loadingText.isVisible()) {
    await expect(loadingText).not.toBeVisible({ timeout: 10000 })
  }
}
