"use client"

import Link from 'next/link'
import { ArrowRight, AlertTriangle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { WeaknessBadge } from '@/components/analytics/weakness-badge'
import { useWeaknessAnalysis } from '@/hooks/use-weakness'
import { WEAKNESS_GRADES } from '@/lib/constants'

export function WeaknessSummaryCard() {
  const { data, isLoading } = useWeaknessAnalysis()

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="h-5 w-5" />
            취약 영역
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-muted rounded w-3/4" />
            <div className="h-4 bg-muted rounded w-1/2" />
            <div className="h-4 bg-muted rounded w-2/3" />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!data) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <AlertTriangle className="h-5 w-5" />
          취약 영역
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 등급별 카운트 */}
        <div className="flex gap-4 text-sm">
          <div className="flex items-center gap-1">
            <span>{WEAKNESS_GRADES.danger.emoji}</span>
            <span className="font-semibold">{data.summary.dangerCount}</span>
          </div>
          <div className="flex items-center gap-1">
            <span>{WEAKNESS_GRADES.warning.emoji}</span>
            <span className="font-semibold">{data.summary.warningCount}</span>
          </div>
          <div className="flex items-center gap-1">
            <span>{WEAKNESS_GRADES.good.emoji}</span>
            <span className="font-semibold">{data.summary.goodCount}</span>
          </div>
        </div>

        {/* 상위 취약 개념 */}
        {data.topWeakConcepts.length > 0 && (
          <div>
            <p className="text-sm text-muted-foreground mb-2">이번 주 집중 공략:</p>
            <ul className="space-y-2">
              {data.topWeakConcepts.slice(0, 3).map(c => (
                <li key={c.conceptId} className="flex items-center justify-between text-sm">
                  <Link href={`/concepts/${c.conceptId}`} className="hover:underline truncate mr-2">
                    {c.concept.title}
                  </Link>
                  <WeaknessBadge score={c.weakness.score} grade={c.weakness.grade} size="sm" />
                </li>
              ))}
            </ul>
          </div>
        )}

        {data.topWeakConcepts.length === 0 && (
          <p className="text-sm text-muted-foreground">취약한 개념이 없습니다. 잘하고 계세요!</p>
        )}

        <Link href="/analytics/weakness">
          <Button variant="ghost" size="sm" className="w-full">
            상세 분석 보기 <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  )
}
