import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { CompanyCreateInput } from '@/types'

// GET /api/companies — 업체 목록 조회
export async function GET() {
  try {
    const companies = await prisma.company.findMany({
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ data: companies })
  } catch {
    return NextResponse.json(
      { error: '업체 목록 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}

// POST /api/companies — 업체 생성
export async function POST(request: NextRequest) {
  try {
    const body: CompanyCreateInput = await request.json()

    // 필수 필드 검증
    if (!body.name || body.name.trim() === '') {
      return NextResponse.json(
        { error: '업체명은 필수입니다.' },
        { status: 400 }
      )
    }

    const company = await prisma.company.create({
      data: {
        name: body.name.trim(),
        contact: body.contact ?? null,
        rep: body.rep ?? null,
        memo: body.memo ?? null,
      },
    })

    return NextResponse.json({ data: company }, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: '업체 생성에 실패했습니다.' },
      { status: 500 }
    )
  }
}
