import { test, expect } from '@playwright/test'

test.describe('디버그 테스트', () => {
  test('페이지 로드 확인', async ({ page }) => {
    // 콘솔 메시지 수집
    const consoleMessages: string[] = []
    page.on('console', msg => {
      consoleMessages.push(`${msg.type()}: ${msg.text()}`)
    })

    // 페이지 오류 수집
    const pageErrors: string[] = []
    page.on('pageerror', err => {
      pageErrors.push(err.message)
    })

    // 홈페이지로 이동
    await page.goto('http://localhost:3000')
    await page.waitForLoadState('networkidle')

    // 페이지 콘텐츠 확인
    const content = await page.content()
    console.log('Page HTML length:', content.length)
    console.log('HTML snippet:', content.substring(0, 500))

    // 콘솔 메시지 출력
    console.log('Console messages:', consoleMessages)

    // 페이지 오류 출력
    console.log('Page errors:', pageErrors)

    // body 내용 확인
    const bodyText = await page.locator('body').textContent()
    console.log('Body text length:', bodyText?.length)
    console.log('Body text:', bodyText?.substring(0, 200))

    // 페이지가 비어있지 않은지 확인
    expect(content.length).toBeGreaterThan(100)
  })

  test('/concepts/new 페이지 확인', async ({ page }) => {
    // 콘솔 메시지 수집
    const consoleMessages: string[] = []
    page.on('console', msg => {
      consoleMessages.push(`${msg.type()}: ${msg.text()}`)
    })

    // 페이지 오류 수집
    const pageErrors: string[] = []
    page.on('pageerror', err => {
      pageErrors.push(err.message)
    })

    // concepts/new 페이지로 이동
    await page.goto('http://localhost:3000/concepts/new')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(3000) // 추가 대기

    // 페이지 콘텐츠 확인
    const content = await page.content()
    console.log('Page HTML length:', content.length)
    console.log('HTML snippet:', content.substring(0, 1000))

    // 콘솔 메시지 출력
    console.log('Console messages:', consoleMessages)

    // 페이지 오류 출력
    console.log('Page errors:', pageErrors)

    // 스크린샷 저장
    await page.screenshot({ path: 'e2e/debug-screenshot.png', fullPage: true })

    // title input 찾기
    const titleInput = page.locator('#title')
    const exists = await titleInput.count()
    console.log('Title input count:', exists)

    // 모든 input 요소 찾기
    const inputs = page.locator('input')
    const inputCount = await inputs.count()
    console.log('All inputs count:', inputCount)

    // 모든 form 요소 찾기
    const forms = page.locator('form')
    const formCount = await forms.count()
    console.log('All forms count:', formCount)
  })
})
