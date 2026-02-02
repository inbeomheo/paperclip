"use client"

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import type { WeaknessBreakdown } from '@/types'

interface WeaknessBreakdownCardProps {
  breakdown: WeaknessBreakdown
}

export function WeaknessBreakdownCard({ breakdown }: WeaknessBreakdownCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">취약도 상세</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span>망각 횟수 ({breakdown.lapses.value}회)</span>
            <span className="text-muted-foreground">{breakdown.lapses.score.toFixed(0)}점</span>
          </div>
          <Progress value={breakdown.lapses.score} className="h-2" />
        </div>
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span>낮은 평가 ({breakdown.lowRatings.count}/{breakdown.lowRatings.total})</span>
            <span className="text-muted-foreground">{breakdown.lowRatings.score.toFixed(0)}점</span>
          </div>
          <Progress value={breakdown.lowRatings.score} className="h-2" />
        </div>
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span>간격 단축 ({breakdown.intervalShrinks.count}/{breakdown.intervalShrinks.total})</span>
            <span className="text-muted-foreground">{breakdown.intervalShrinks.score.toFixed(0)}점</span>
          </div>
          <Progress value={breakdown.intervalShrinks.score} className="h-2" />
        </div>
      </CardContent>
    </Card>
  )
}
