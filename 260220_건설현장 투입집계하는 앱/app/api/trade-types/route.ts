import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/trade-types — 공종 목록 조회 (sortOrder 오름차순)
export async function GET() {
  try {
    const tradeTypes = await prisma.tradeType.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    })

    return NextResponse.json({ data: tradeTypes })
  } catch {
    return NextResponse.json(
      { error: '공종 목록 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}
