import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { DeploymentCreateInput } from '@/types'

// GET /api/deployments — 투입기록 목록 조회 (필터링 지원)
// 쿼리 파라미터: siteId, companyId, tradeTypeId, workerTypeId, startDate, endDate
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl

    const siteId = searchParams.get('siteId') ?? undefined
    const companyId = searchParams.get('companyId') ?? undefined
    const tradeTypeId = searchParams.get('tradeTypeId') ?? undefined
    const workerTypeId = searchParams.get('workerTypeId') ?? undefined
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // date 범위 필터 구성
    const dateFilter =
      startDate || endDate
        ? {
            date: {
              ...(startDate && { gte: new Date(startDate) }),
              ...(endDate && { lte: new Date(endDate) }),
            },
          }
        : {}

    const deployments = await prisma.deployment.findMany({
      where: {
        ...(siteId && { siteId }),
        ...(companyId && { companyId }),
        ...(tradeTypeId && { tradeTypeId }),
        ...(workerTypeId && { workerTypeId }),
        ...dateFilter,
      },
      include: {
        site: true,
        company: true,
        tradeType: true,
        workerType: true,
      },
      orderBy: { date: 'desc' },
    })

    return NextResponse.json({ data: deployments })
  } catch {
    return NextResponse.json(
      { error: '투입기록 목록 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}

// POST /api/deployments — 투입기록 생성
export async function POST(request: NextRequest) {
  try {
    const body: DeploymentCreateInput = await request.json()

    // 필수 필드 검증
    if (
      !body.date ||
      !body.siteId ||
      !body.companyId ||
      !body.tradeTypeId ||
      !body.workerTypeId
    ) {
      return NextResponse.json(
        { error: 'date, siteId, companyId, tradeTypeId, workerTypeId는 필수입니다.' },
        { status: 400 }
      )
    }

    // headcount 검증
    if (!Number.isInteger(body.headcount) || body.headcount < 1) {
      return NextResponse.json(
        { error: '투입인원(headcount)은 1 이상의 정수여야 합니다.' },
        { status: 400 }
      )
    }

    const deployment = await prisma.deployment.create({
      data: {
        date: new Date(body.date),
        siteId: body.siteId,
        companyId: body.companyId,
        tradeTypeId: body.tradeTypeId,
        workerTypeId: body.workerTypeId,
        headcount: body.headcount,
        memo: body.memo ?? null,
      },
      include: {
        site: true,
        company: true,
        tradeType: true,
        workerType: true,
      },
    })

    return NextResponse.json({ data: deployment }, { status: 201 })
  } catch (e: unknown) {
    // 유니크 제약 위반 — 동일 날짜/현장/업체/공종/직종 중복
    if (e instanceof Error && e.message.includes('Unique constraint')) {
      return NextResponse.json(
        { error: '동일한 날짜, 현장, 업체, 공종, 직종의 투입기록이 이미 존재합니다.' },
        { status: 409 }
      )
    }
    return NextResponse.json(
      { error: '투입기록 생성에 실패했습니다.' },
      { status: 500 }
    )
  }
}
