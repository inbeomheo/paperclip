import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { SiteCreateInput } from '@/types'

// GET /api/sites — 현장 목록 조회 (isActive 필터 지원)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const activeParam = searchParams.get('isActive')

    const where =
      activeParam !== null ? { isActive: activeParam === 'true' } : {}

    const sites = await prisma.site.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ data: sites })
  } catch {
    return NextResponse.json(
      { error: '현장 목록 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}

// POST /api/sites — 현장 생성
export async function POST(request: NextRequest) {
  try {
    const body: SiteCreateInput = await request.json()

    // 필수 필드 검증
    if (!body.name || body.name.trim() === '') {
      return NextResponse.json(
        { error: '현장명은 필수입니다.' },
        { status: 400 }
      )
    }

    const site = await prisma.site.create({
      data: {
        name: body.name.trim(),
        location: body.location ?? null,
        startDate: body.startDate ? new Date(body.startDate) : null,
        endDate: body.endDate ? new Date(body.endDate) : null,
        memo: body.memo ?? null,
      },
    })

    return NextResponse.json({ data: site }, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: '현장 생성에 실패했습니다.' },
      { status: 500 }
    )
  }
}
