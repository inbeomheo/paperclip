import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { CompanyUpdateInput } from '@/types'

// GET /api/companies/[id] — 업체 단건 조회
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const company = await prisma.company.findUnique({ where: { id } })

    if (!company) {
      return NextResponse.json(
        { error: '업체를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    return NextResponse.json({ data: company })
  } catch {
    return NextResponse.json(
      { error: '업체 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}

// PUT /api/companies/[id] — 업체 수정
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body: CompanyUpdateInput = await request.json()

    // 이름이 전달된 경우 빈 값 방지
    if (body.name !== undefined && body.name.trim() === '') {
      return NextResponse.json(
        { error: '업체명은 비워둘 수 없습니다.' },
        { status: 400 }
      )
    }

    const company = await prisma.company.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name.trim() }),
        ...(body.contact !== undefined && { contact: body.contact }),
        ...(body.rep !== undefined && { rep: body.rep }),
        ...(body.memo !== undefined && { memo: body.memo }),
      },
    })

    return NextResponse.json({ data: company })
  } catch (e: unknown) {
    if (
      e instanceof Error &&
      e.message.includes('Record to update not found')
    ) {
      return NextResponse.json(
        { error: '업체를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: '업체 수정에 실패했습니다.' },
      { status: 500 }
    )
  }
}

// DELETE /api/companies/[id] — 업체 삭제 (hard delete)
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    await prisma.company.delete({ where: { id } })

    return NextResponse.json({ data: { id } })
  } catch (e: unknown) {
    if (
      e instanceof Error &&
      e.message.includes('Record to delete does not exist')
    ) {
      return NextResponse.json(
        { error: '업체를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: '업체 삭제에 실패했습니다.' },
      { status: 500 }
    )
  }
}
