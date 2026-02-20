import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/dashboard/company-summary — 업체별 투입 합계 조회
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

    const deployments = await prisma.deployment.findMany({
      where,
      include: {
        company: true,
        tradeType: true,
      },
    })

    // 업체별 집계
    const companyMap = new Map<
      string,
      {
        companyId: string
        companyName: string
        totalHeadcount: number
        tradeMap: Map<string, { tradeTypeName: string; headcount: number }>
      }
    >()

    for (const d of deployments) {
      let entry = companyMap.get(d.companyId)
      if (!entry) {
        entry = {
          companyId: d.companyId,
          companyName: d.company.name,
          totalHeadcount: 0,
          tradeMap: new Map(),
        }
        companyMap.set(d.companyId, entry)
      }
      entry.totalHeadcount += d.headcount

      const tradeEntry = entry.tradeMap.get(d.tradeTypeId)
      if (tradeEntry) {
        tradeEntry.headcount += d.headcount
      } else {
        entry.tradeMap.set(d.tradeTypeId, {
          tradeTypeName: d.tradeType.name,
          headcount: d.headcount,
        })
      }
    }

    const companySummary = Array.from(companyMap.values())
      .map((entry) => ({
        companyId: entry.companyId,
        companyName: entry.companyName,
        totalHeadcount: entry.totalHeadcount,
        tradeBreakdown: Array.from(entry.tradeMap.values()).sort(
          (a, b) => b.headcount - a.headcount
        ),
      }))
      .sort((a, b) => b.totalHeadcount - a.totalHeadcount)

    return NextResponse.json({ data: companySummary })
  } catch {
    return NextResponse.json(
      { error: '업체별 집계 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}
