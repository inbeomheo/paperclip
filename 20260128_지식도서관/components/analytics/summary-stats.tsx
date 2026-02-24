"use client"

import { Card, CardContent } from '@/components/ui/card'
import { WEAKNESS_GRADES } from '@/lib/constants'
import type { WeaknessSummary } from '@/types'

interface SummaryStatsProps {
  summary: WeaknessSummary
}

export function SummaryStats({ summary }: SummaryStatsProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      <Card>
        <CardContent className="pt-6">
          <div className="text-2xl font-bold">{summary.totalConcepts}</div>
          <p className="text-sm text-muted-foreground">전체 개념</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <div className="text-2xl font-bold" style={{ color: WEAKNESS_GRADES.danger.color }}>
            {summary.dangerCount}
          </div>
          <p className="text-sm text-muted-foreground">{WEAKNESS_GRADES.danger.emoji} 위험</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <div className="text-2xl font-bold" style={{ color: WEAKNESS_GRADES.warning.color }}>
            {summary.warningCount}
          </div>
          <p className="text-sm text-muted-foreground">{WEAKNESS_GRADES.warning.emoji} 주의</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <div className="text-2xl font-bold" style={{ color: WEAKNESS_GRADES.good.color }}>
            {summary.goodCount}
          </div>
          <p className="text-sm text-muted-foreground">{WEAKNESS_GRADES.good.emoji} 양호</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <div className="text-2xl font-bold">{summary.avgWeaknessScore}</div>
          <p className="text-sm text-muted-foreground">평균 취약도</p>
        </CardContent>
      </Card>
    </div>
  )
}
