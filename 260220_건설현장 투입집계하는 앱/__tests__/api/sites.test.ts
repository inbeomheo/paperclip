import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

// Prisma 모킹 — DB 접근 없이 라우트 로직 단위 테스트
vi.mock('@/lib/prisma', () => ({
  prisma: {
    site: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}))

import { prisma } from '@/lib/prisma'
import { GET as listSites, POST as createSite } from '@/app/api/sites/route'
import {
  GET as getSite,
  PUT as updateSite,
  DELETE as deleteSite,
} from '@/app/api/sites/[id]/route'

// 테스트용 현장 fixture
const mockSite = {
  id: 'site-1',
  name: '테스트 현장',
  location: '서울시 강남구',
  startDate: new Date('2026-01-01'),
  endDate: null,
  memo: null,
  isActive: true,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
}

// params Promise 헬퍼
const makeParams = (id: string) =>
  ({ params: Promise.resolve({ id }) } as { params: Promise<{ id: string }> })

// POST 요청 헬퍼
const makeRequest = (body: unknown, url = 'http://localhost/api/sites') =>
  new NextRequest(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeEach(() => {
  vi.clearAllMocks()
})

// ─── GET /api/sites ───────────────────────────────────────────────
describe('GET /api/sites', () => {
  it('현장 목록을 반환한다', async () => {
    vi.mocked(prisma.site.findMany).mockResolvedValue([mockSite])

    const req = new NextRequest('http://localhost/api/sites')
    const res = await listSites(req)
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.data).toHaveLength(1)
    expect(json.data[0].name).toBe('테스트 현장')
  })

  it('isActive=true 필터를 전달하면 where 조건에 포함된다', async () => {
    vi.mocked(prisma.site.findMany).mockResolvedValue([mockSite])

    const req = new NextRequest('http://localhost/api/sites?isActive=true')
    await listSites(req)

    expect(prisma.site.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isActive: true } })
    )
  })

  it('isActive=false 필터도 올바르게 전달된다', async () => {
    vi.mocked(prisma.site.findMany).mockResolvedValue([])

    const req = new NextRequest('http://localhost/api/sites?isActive=false')
    await listSites(req)

    expect(prisma.site.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isActive: false } })
    )
  })

  it('필터 없으면 where를 빈 객체로 전달한다', async () => {
    vi.mocked(prisma.site.findMany).mockResolvedValue([])

    const req = new NextRequest('http://localhost/api/sites')
    await listSites(req)

    expect(prisma.site.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {} })
    )
  })

  it('DB 에러 발생 시 500을 반환한다', async () => {
    vi.mocked(prisma.site.findMany).mockRejectedValue(new Error('DB error'))

    const req = new NextRequest('http://localhost/api/sites')
    const res = await listSites(req)
    const json = await res.json()

    expect(res.status).toBe(500)
    expect(json.error).toBeTruthy()
  })
})

// ─── POST /api/sites ──────────────────────────────────────────────
describe('POST /api/sites', () => {
  it('유효한 데이터로 현장을 생성한다', async () => {
    vi.mocked(prisma.site.create).mockResolvedValue(mockSite)

    const req = makeRequest({ name: '테스트 현장', location: '서울시 강남구' })
    const res = await createSite(req)
    const json = await res.json()

    expect(res.status).toBe(201)
    expect(json.data.name).toBe('테스트 현장')
  })

  it('name이 없으면 400을 반환한다', async () => {
    const req = makeRequest({ location: '서울' })
    const res = await createSite(req)
    const json = await res.json()

    expect(res.status).toBe(400)
    expect(json.error).toContain('필수')
  })

  it('name이 빈 문자열이면 400을 반환한다', async () => {
    const req = makeRequest({ name: '   ' })
    const res = await createSite(req)

    expect(res.status).toBe(400)
  })

  it('DB 에러 발생 시 500을 반환한다', async () => {
    vi.mocked(prisma.site.create).mockRejectedValue(new Error('DB error'))

    const req = makeRequest({ name: '현장명' })
    const res = await createSite(req)

    expect(res.status).toBe(500)
  })
})

// ─── GET /api/sites/[id] ─────────────────────────────────────────
describe('GET /api/sites/[id]', () => {
  it('존재하는 현장을 반환한다', async () => {
    vi.mocked(prisma.site.findUnique).mockResolvedValue(mockSite)

    const req = new NextRequest('http://localhost/api/sites/site-1')
    const res = await getSite(req, makeParams('site-1'))
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.data.id).toBe('site-1')
  })

  it('존재하지 않는 id면 404를 반환한다', async () => {
    vi.mocked(prisma.site.findUnique).mockResolvedValue(null)

    const req = new NextRequest('http://localhost/api/sites/no-such')
    const res = await getSite(req, makeParams('no-such'))

    expect(res.status).toBe(404)
  })
})

// ─── PUT /api/sites/[id] ─────────────────────────────────────────
describe('PUT /api/sites/[id]', () => {
  it('현장명을 수정한다', async () => {
    const updated = { ...mockSite, name: '수정된 현장' }
    vi.mocked(prisma.site.update).mockResolvedValue(updated)

    const req = new NextRequest('http://localhost/api/sites/site-1', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '수정된 현장' }),
    })
    const res = await updateSite(req, makeParams('site-1'))
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.data.name).toBe('수정된 현장')
  })

  it('isActive를 false로 토글한다', async () => {
    const deactivated = { ...mockSite, isActive: false }
    vi.mocked(prisma.site.update).mockResolvedValue(deactivated)

    const req = new NextRequest('http://localhost/api/sites/site-1', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: false }),
    })
    const res = await updateSite(req, makeParams('site-1'))
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.data.isActive).toBe(false)
  })

  it('name을 빈 문자열로 수정하려 하면 400을 반환한다', async () => {
    const req = new NextRequest('http://localhost/api/sites/site-1', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '' }),
    })
    const res = await updateSite(req, makeParams('site-1'))

    expect(res.status).toBe(400)
  })
})

// ─── DELETE /api/sites/[id] ──────────────────────────────────────
describe('DELETE /api/sites/[id]', () => {
  it('현장을 삭제하고 id를 반환한다', async () => {
    vi.mocked(prisma.site.delete).mockResolvedValue(mockSite)

    const req = new NextRequest('http://localhost/api/sites/site-1', {
      method: 'DELETE',
    })
    const res = await deleteSite(req, makeParams('site-1'))
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.data.id).toBe('site-1')
  })

  it('존재하지 않는 id를 삭제하려 하면 404를 반환한다', async () => {
    vi.mocked(prisma.site.delete).mockRejectedValue(
      new Error('Record to delete does not exist')
    )

    const req = new NextRequest('http://localhost/api/sites/no-such', {
      method: 'DELETE',
    })
    const res = await deleteSite(req, makeParams('no-such'))

    expect(res.status).toBe(404)
  })
})
