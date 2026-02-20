import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { DeploymentUpdateInput } from '@/types'

// PUT /api/deployments/[id] — 투입기록 수정
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body: DeploymentUpdateInput = await request.json()

    // headcount가 전달된 경우 검증
    if (body.headcount !== undefined) {
      if (!Number.isInteger(body.headcount) || body.headcount < 1) {
        return NextResponse.json(
          { error: '투입인원(headcount)은 1 이상의 정수여야 합니다.' },
          { status: 400 }
        )
      }
    }

    const deployment = await prisma.deployment.update({
      where: { id },
      data: {
        ...(body.companyId !== undefined && { companyId: body.companyId }),
        ...(body.tradeTypeId !== undefined && { tradeTypeId: body.tradeTypeId }),
        ...(body.workerTypeId !== undefined && { workerTypeId: body.workerTypeId }),
        ...(body.headcount !== undefined && { headcount: body.headcount }),
        ...(body.memo !== undefined && { memo: body.memo }),
      },
      include: {
        site: true,
        company: true,
        tradeType: true,
        workerType: true,
      },
    })

    return NextResponse.json({ data: deployment })
  } catch (e: unknown) {
    if (
      e instanceof Error &&
      e.message.includes('Record to update not found')
    ) {
      return NextResponse.json(
        { error: '투입기록을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }
    // 유니크 제약 위반
    if (e instanceof Error && e.message.includes('Unique constraint')) {
      return NextResponse.json(
        { error: '동일한 날짜, 현장, 업체, 공종, 직종의 투입기록이 이미 존재합니다.' },
        { status: 409 }
      )
    }
    return NextResponse.json(
      { error: '투입기록 수정에 실패했습니다.' },
      { status: 500 }
    )
  }
}

// DELETE /api/deployments/[id] — 투입기록 삭제
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    await prisma.deployment.delete({ where: { id } })

    return NextResponse.json({ data: { id } })
  } catch (e: unknown) {
    if (
      e instanceof Error &&
      e.message.includes('Record to delete does not exist')
    ) {
      return NextResponse.json(
        { error: '투입기록을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: '투입기록 삭제에 실패했습니다.' },
      { status: 500 }
    )
  }
}
