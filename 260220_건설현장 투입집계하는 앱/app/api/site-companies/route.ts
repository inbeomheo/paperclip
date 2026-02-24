import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { SiteCompanyCreateInput } from '@/types'

// GET /api/site-companies?siteId=xxx — 현장-업체 연결 목록 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const siteId = searchParams.get('siteId')

    // siteId는 필수 파라미터
    if (!siteId) {
      return NextResponse.json(
        { error: 'siteId 파라미터는 필수입니다.' },
        { status: 400 }
      )
    }

    const siteCompanies = await prisma.siteCompany.findMany({
      where: { siteId },
      include: {
        company: true,
        tradeType: true,
      },
      orderBy: { company: { name: 'asc' } },
    })

    return NextResponse.json({ data: siteCompanies })
  } catch {
    return NextResponse.json(
      { error: '현장-업체 연결 목록 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}

// POST /api/site-companies — 현장-업체 연결 생성
export async function POST(request: NextRequest) {
  try {
    const body: SiteCompanyCreateInput = await request.json()

    // 필수 필드 검증
    if (!body.siteId || !body.companyId || !body.tradeTypeId) {
      return NextResponse.json(
        { error: 'siteId, companyId, tradeTypeId는 필수입니다.' },
        { status: 400 }
      )
    }

    const siteCompany = await prisma.siteCompany.create({
      data: {
        siteId: body.siteId,
        companyId: body.companyId,
        tradeTypeId: body.tradeTypeId,
      },
      include: {
        company: true,
        tradeType: true,
      },
    })

    return NextResponse.json({ data: siteCompany }, { status: 201 })
  } catch (e: unknown) {
    // 유니크 제약 위반 — 이미 동일한 연결 존재
    if (e instanceof Error && e.message.includes('Unique constraint')) {
      return NextResponse.json(
        { error: '이미 동일한 현장-업체-공종 연결이 존재합니다.' },
        { status: 409 }
      )
    }
    return NextResponse.json(
      { error: '현장-업체 연결 생성에 실패했습니다.' },
      { status: 500 }
    )
  }
}
