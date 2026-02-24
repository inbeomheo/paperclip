import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

// Prisma 모킹
vi.mock('@/lib/prisma', () => ({
  prisma: {
    company: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}))

import { prisma } from '@/lib/prisma'
import { GET as listCompanies, POST as createCompany } from '@/app/api/companies/route'
import {
  GET as getCompany,
  PUT as updateCompany,
  DELETE as deleteCompany,
} from '@/app/api/companies/[id]/route'

// 테스트용 업체 fixture
const mockCompany = {
  id: 'company-1',
  name: '테스트 건설',
  contact: '02-1234-5678',
  rep: '홍길동',
  memo: null,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
}

// params Promise 헬퍼
const makeParams = (id: string) =>
  ({ params: Promise.resolve({ id }) } as { params: Promise<{ id: string }> })

beforeEach(() => {
  vi.clearAllMocks()
})

// ─── GET /api/companies ───────────────────────────────────────────
describe('GET /api/companies', () => {
  it('업체 목록을 반환한다', async () => {
    vi.mocked(prisma.company.findMany).mockResolvedValue([mockCompany])

    const res = await listCompanies()
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.data).toHaveLength(1)
    expect(json.data[0].name).toBe('테스트 건설')
  })

  it('DB 에러 발생 시 500을 반환한다', async () => {
    vi.mocked(prisma.company.findMany).mockRejectedValue(new Error('DB error'))

    const res = await listCompanies()

    expect(res.status).toBe(500)
  })
})

// ─── POST /api/companies ──────────────────────────────────────────
describe('POST /api/companies', () => {
  it('유효한 데이터로 업체를 생성한다', async () => {
    vi.mocked(prisma.company.create).mockResolvedValue(mockCompany)

    const req = new NextRequest('http://localhost/api/companies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '테스트 건설', rep: '홍길동' }),
    })
    const res = await createCompany(req)
    const json = await res.json()

    expect(res.status).toBe(201)
    expect(json.data.name).toBe('테스트 건설')
  })

  it('name이 없으면 400을 반환한다', async () => {
    const req = new NextRequest('http://localhost/api/companies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contact: '02-1234-5678' }),
    })
    const res = await createCompany(req)
    const json = await res.json()

    expect(res.status).toBe(400)
    expect(json.error).toContain('필수')
  })

  it('name이 공백만 있으면 400을 반환한다', async () => {
    const req = new NextRequest('http://localhost/api/companies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '   ' }),
    })
    const res = await createCompany(req)

    expect(res.status).toBe(400)
  })

  it('DB 에러 발생 시 500을 반환한다', async () => {
    vi.mocked(prisma.company.create).mockRejectedValue(new Error('DB error'))

    const req = new NextRequest('http://localhost/api/companies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '업체명' }),
    })
    const res = await createCompany(req)

    expect(res.status).toBe(500)
  })
})

// ─── GET /api/companies/[id] ─────────────────────────────────────
describe('GET /api/companies/[id]', () => {
  it('존재하는 업체를 반환한다', async () => {
    vi.mocked(prisma.company.findUnique).mockResolvedValue(mockCompany)

    const req = new NextRequest('http://localhost/api/companies/company-1')
    const res = await getCompany(req, makeParams('company-1'))
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.data.id).toBe('company-1')
  })

  it('존재하지 않는 id면 404를 반환한다', async () => {
    vi.mocked(prisma.company.findUnique).mockResolvedValue(null)

    const req = new NextRequest('http://localhost/api/companies/no-such')
    const res = await getCompany(req, makeParams('no-such'))

    expect(res.status).toBe(404)
  })
})

// ─── PUT /api/companies/[id] ─────────────────────────────────────
describe('PUT /api/companies/[id]', () => {
  it('업체명을 수정한다', async () => {
    const updated = { ...mockCompany, name: '수정된 건설' }
    vi.mocked(prisma.company.update).mockResolvedValue(updated)

    const req = new NextRequest('http://localhost/api/companies/company-1', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '수정된 건설' }),
    })
    const res = await updateCompany(req, makeParams('company-1'))
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.data.name).toBe('수정된 건설')
  })

  it('name을 빈 문자열로 수정하려 하면 400을 반환한다', async () => {
    const req = new NextRequest('http://localhost/api/companies/company-1', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '' }),
    })
    const res = await updateCompany(req, makeParams('company-1'))

    expect(res.status).toBe(400)
  })

  it('존재하지 않는 업체 수정 시 404를 반환한다', async () => {
    vi.mocked(prisma.company.update).mockRejectedValue(
      new Error('Record to update not found')
    )

    const req = new NextRequest('http://localhost/api/companies/no-such', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '수정' }),
    })
    const res = await updateCompany(req, makeParams('no-such'))

    expect(res.status).toBe(404)
  })
})

// ─── DELETE /api/companies/[id] ──────────────────────────────────
describe('DELETE /api/companies/[id]', () => {
  it('업체를 삭제하고 id를 반환한다', async () => {
    vi.mocked(prisma.company.delete).mockResolvedValue(mockCompany)

    const req = new NextRequest('http://localhost/api/companies/company-1', {
      method: 'DELETE',
    })
    const res = await deleteCompany(req, makeParams('company-1'))
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.data.id).toBe('company-1')
  })

  it('존재하지 않는 id를 삭제하려 하면 404를 반환한다', async () => {
    vi.mocked(prisma.company.delete).mockRejectedValue(
      new Error('Record to delete does not exist')
    )

    const req = new NextRequest('http://localhost/api/companies/no-such', {
      method: 'DELETE',
    })
    const res = await deleteCompany(req, makeParams('no-such'))

    expect(res.status).toBe(404)
  })
})
