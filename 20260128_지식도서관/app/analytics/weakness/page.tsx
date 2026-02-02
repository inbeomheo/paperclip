"use client"

import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { SummaryStats } from '@/components/analytics/summary-stats'
import { GradeFilter } from '@/components/analytics/grade-filter'
import { WeaknessTable } from '@/components/analytics/weakness-table'
import { DomainChart } from '@/components/analytics/domain-chart'
import { TagChart } from '@/components/analytics/tag-chart'
import { WeeklyPlanCard } from '@/components/dashboard/weekly-plan-card'
import { useWeaknessAnalysis } from '@/hooks/use-weakness'
import type { WeaknessGrade } from '@/types'

export default function WeaknessAnalysisPage() {
  const { data, isLoading, error } = useWeaknessAnalysis()
  const [filterGrade, setFilterGrade] = useState<WeaknessGrade | 'all'>('all')

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <AlertTriangle className="h-8 w-8" />
          취약 영역 분석
        </h1>
        <div className="animate-pulse space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-24 bg-muted rounded-lg" />
            ))}
          </div>
          <div className="h-64 bg-muted rounded-lg" />
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <AlertTriangle className="h-8 w-8" />
          취약 영역 분석
        </h1>
        <div className="text-center py-12 text-muted-foreground">
          데이터를 불러오는데 실패했습니다.
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <AlertTriangle className="h-8 w-8" />
        취약 영역 분석
      </h1>

      {/* 요약 통계 */}
      <SummaryStats summary={data.summary} />

      {/* 주간 플랜 + 공백 */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-1">
          <WeeklyPlanCard />
        </div>
        <div className="md:col-span-2" />
      </div>

      {/* 차트 */}
      <div className="grid md:grid-cols-2 gap-6">
        <DomainChart data={data.byDomain} />
        <TagChart data={data.byTag} />
      </div>

      {/* 필터 */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">전체 개념</h2>
        <GradeFilter
          value={filterGrade}
          onChange={setFilterGrade}
          counts={{
            danger: data.summary.dangerCount,
            warning: data.summary.warningCount,
            good: data.summary.goodCount,
          }}
        />
      </div>

      {/* 테이블 */}
      <WeaknessTable concepts={data.allConcepts} filterGrade={filterGrade} />
    </div>
  )
}
