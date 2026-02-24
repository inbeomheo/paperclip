'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, Building2, HardHat } from 'lucide-react'

interface StatsCardsProps {
  totalHeadcount: number
  companyCount: number
  tradeCount: number
  isLoading?: boolean
}

export function StatsCards({
  totalHeadcount,
  companyCount,
  tradeCount,
  isLoading = false,
}: StatsCardsProps) {
  const cards = [
    {
      title: '총 투입 인원',
      value: isLoading ? '-' : `${totalHeadcount.toLocaleString()}명`,
      icon: Users,
      description: '기간 내 누적 투입',
    },
    {
      title: '참여 업체 수',
      value: isLoading ? '-' : `${companyCount}개사`,
      icon: Building2,
      description: '투입 기록 업체 기준',
    },
    {
      title: '공종 수',
      value: isLoading ? '-' : `${tradeCount}개`,
      icon: HardHat,
      description: '투입된 공종 종류',
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {card.title}
            </CardTitle>
            <card.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{card.value}</div>
            <p className="text-xs text-muted-foreground mt-1">{card.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
