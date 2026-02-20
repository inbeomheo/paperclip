import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/worker-types — 인력유형 목록 조회 (sortOrder 오름차순)
export async function GET() {
  try {
    const workerTypes = await prisma.workerType.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    })

    return NextResponse.json({ data: workerTypes })
  } catch {
    return NextResponse.json(
      { error: '인력유형 목록 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}
