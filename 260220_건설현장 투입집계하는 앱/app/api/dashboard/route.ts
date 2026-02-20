import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/dashboard — 대시보드 집계 데이터 조회
// 쿼리 파라미터: siteId, startDate, endDate
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl

    const siteId = searchParams.get('siteId') ?? undefined
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    const dateFilter =
      startDate || endDate
        ? {
            date: {
              ...(startDate && { gte: new Date(startDate) }),
              ...(endDate && { lte: new Date(endDate) }),
            },
          }
        : {}

    const where = {
      ...(siteId && { siteId }),
      ...dateFilter,
    }

    // 전체 투입기록 조회 (집계용)
    const deployments = await prisma.deployment.findMany({
      where,
      include: {
        tradeType: true,
        company: true,
      },
      orderBy: { date: 'asc' },
    })

    // 총 인원 집계
    const totalHeadcount = deployments.reduce((sum, d) => sum + d.headcount, 0)

    // 업체 수 (중복 제거)
    const companyCount = new Set(deployments.map((d) => d.companyId)).size

    // 공종별 합계
    const tradeMap = new Map<string, { tradeTypeName: string; headcount: number }>()
    for (const d of deployments) {
      const key = d.tradeTypeId
      const existing = tradeMap.get(key)
      if (existing) {
        existing.headcount += d.headcount
      } else {
        tradeMap.set(key, { tradeTypeName: d.tradeType.name, headcount: d.headcount })
      }
    }
    const tradeBreakdown = Array.from(tradeMap.values()).sort(
      (a, b) => b.headcount - a.headcount
    )

    // 일별 추이 (날짜별 합계)
    const dailyMap = new Map<string, number>()
    for (const d of deployments) {
      const dateStr = d.date.toISOString().slice(0, 10)
      dailyMap.set(dateStr, (dailyMap.get(dateStr) ?? 0) + d.headcount)
    }
    const dailyTrend = Array.from(dailyMap.entries())
      .map(([date, headcount]) => ({ date, headcount }))
      .sort((a, b) => a.date.localeCompare(b.date))

    return NextResponse.json({
      data: {
        totalHeadcount,
        companyCount,
        tradeBreakdown,
        dailyTrend,
      },
    })
  } catch {
    return NextResponse.json(
      { error: '대시보드 데이터 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}
