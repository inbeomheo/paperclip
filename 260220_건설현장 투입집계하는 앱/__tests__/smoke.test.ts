import { describe, it, expect } from 'vitest'

describe('프로젝트 스모크 테스트', () => {
  it('테스트 러너가 정상 작동한다', () => {
    expect(1 + 1).toBe(2)
  })

  it('환경 변수가 정의되어 있다', () => {
    // vitest 환경에서는 .env를 자동 로드하지 않으므로 기본 확인만
    expect(typeof process.env).toBe('object')
  })
})
