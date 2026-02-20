import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// DELETE /api/site-companies/[id] — 현장-업체 연결 해제
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    await prisma.siteCompany.delete({ where: { id } })

    return NextResponse.json({ data: { id } })
  } catch (e: unknown) {
    if (
      e instanceof Error &&
      e.message.includes('Record to delete does not exist')
    ) {
      return NextResponse.json(
        { error: '현장-업체 연결을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: '현장-업체 연결 해제에 실패했습니다.' },
      { status: 500 }
    )
  }
}
