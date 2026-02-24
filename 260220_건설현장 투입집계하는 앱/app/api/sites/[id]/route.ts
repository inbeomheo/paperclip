import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { SiteUpdateInput } from '@/types'

// GET /api/sites/[id] — 현장 단건 조회
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const site = await prisma.site.findUnique({ where: { id } })

    if (!site) {
      return NextResponse.json(
        { error: '현장을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    return NextResponse.json({ data: site })
  } catch {
    return NextResponse.json(
      { error: '현장 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}

// PUT /api/sites/[id] — 현장 수정 (isActive 토글 포함)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body: SiteUpdateInput = await request.json()

    // 이름이 전달된 경우 빈 값 방지
    if (body.name !== undefined && body.name.trim() === '') {
      return NextResponse.json(
        { error: '현장명은 비워둘 수 없습니다.' },
        { status: 400 }
      )
    }

    const site = await prisma.site.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name.trim() }),
        ...(body.location !== undefined && { location: body.location }),
        ...(body.startDate !== undefined && {
          startDate: body.startDate ? new Date(body.startDate) : null,
        }),
        ...(body.endDate !== undefined && {
          endDate: body.endDate ? new Date(body.endDate) : null,
        }),
        ...(body.memo !== undefined && { memo: body.memo }),
        ...(body.isActive !== undefined && { isActive: body.isActive }),
      },
    })

    return NextResponse.json({ data: site })
  } catch (e: unknown) {
    // Prisma의 레코드 미존재 에러
    if (
      e instanceof Error &&
      e.message.includes('Record to update not found')
    ) {
      return NextResponse.json(
        { error: '현장을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: '현장 수정에 실패했습니다.' },
      { status: 500 }
    )
  }
}

// DELETE /api/sites/[id] — 현장 삭제 (hard delete)
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    await prisma.site.delete({ where: { id } })

    return NextResponse.json({ data: { id } })
  } catch (e: unknown) {
    if (
      e instanceof Error &&
      e.message.includes('Record to delete does not exist')
    ) {
      return NextResponse.json(
        { error: '현장을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: '현장 삭제에 실패했습니다.' },
      { status: 500 }
    )
  }
}
