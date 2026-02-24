"use client"

import { Brain, Target, TrendingUp, Calendar, Zap, Award } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { useStats, useReviewStats } from "@/hooks/use-stats"
import { ActivityHeatmap } from "@/components/stats/activity-heatmap"
import { QualityChart } from "@/components/stats/quality-chart"
import { DailyReviewChart } from "@/components/stats/daily-review-chart"
import { CONCEPT_STATUS } from "@/lib/constants"

export default function StatsPage() {
  const { data: basicStats, isLoading: basicLoading } = useStats()
  const { data: reviewStats, isLoading: reviewLoading } = useReviewStats()

  const isLoading = basicLoading || reviewLoading

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">학습 통계</h1>
          <p className="text-muted-foreground">로딩 중...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">학습 통계</h1>
        <p className="text-muted-foreground">
          복리 성장의 궤적을 확인하세요
        </p>
      </div>

      {/* 핵심 지표 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="총 개념"
          value={basicStats?.totalConcepts || 0}
          icon={Brain}
          description="등록된 지식"
        />
        <StatCard
          title="복습 성공률"
          value={`${reviewStats?.successRate || 0}%`}
          icon={Target}
          description="quality ≥ 3"
          highlight={(reviewStats?.successRate ?? 0) >= 80}
        />
        <StatCard
          title="연속 학습"
          value={basicStats?.streak || 0}
          suffix="일"
          icon={Zap}
          description="매일 학습 중"
          highlight={(basicStats?.streak ?? 0) >= 7}
        />
        <StatCard
          title="총 복습"
          value={reviewStats?.totalReviews || 0}
          suffix="회"
          icon={Calendar}
          description="누적 복습 횟수"
        />
      </div>

      {/* 주간 요약 */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-1">
          <CardContent className="pt-6">
            <div className="text-center">
              <Award className="h-8 w-8 text-amber-500 mx-auto mb-2" />
              <h3 className="text-lg font-semibold mb-4">이번 주 성과</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-3xl font-bold">
                    {reviewStats?.weekly.reviewCount || 0}
                  </p>
                  <p className="text-sm text-muted-foreground">복습 횟수</p>
                </div>
                <div>
                  <p className="text-3xl font-bold">
                    {reviewStats?.weekly.successRate || 0}%
                  </p>
                  <p className="text-sm text-muted-foreground">성공률</p>
                </div>
                <div>
                  <p className="text-3xl font-bold">
                    {reviewStats?.activeConceptsCount || 0}
                  </p>
                  <p className="text-sm text-muted-foreground">활성 개념</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 개념 상태 분포 */}
        <Card className="md:col-span-2">
          <CardContent className="pt-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              지식 성장 단계
            </h3>
            <div className="grid grid-cols-3 gap-4">
              {Object.entries(CONCEPT_STATUS).map(([key, { label, color, emoji }]) => {
                const count =
                  basicStats?.conceptsByStatus?.[
                    key as keyof typeof basicStats.conceptsByStatus
                  ] || 0
                const total = basicStats?.totalConcepts || 1
                const percentage = Math.round((count / total) * 100)

                return (
                  <div key={key} className="text-center">
                    <div
                      className="w-16 h-16 rounded-full mx-auto mb-2 flex items-center justify-center text-2xl"
                      style={{ backgroundColor: color + "20" }}
                    >
                      {emoji}
                    </div>
                    <p className="text-2xl font-bold">{count}</p>
                    <p className="text-sm text-muted-foreground">
                      {label} ({percentage}%)
                    </p>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 활동 히트맵 */}
      {reviewStats?.activityHeatmap && (
        <ActivityHeatmap data={reviewStats.activityHeatmap} />
      )}

      {/* 차트 영역 */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* 품질 분포 */}
        {reviewStats?.qualityDistribution && (
          <QualityChart
            data={reviewStats.qualityDistribution.data}
            labels={reviewStats.qualityDistribution.labels}
          />
        )}

        {/* 일별 복습 추이 */}
        {reviewStats?.dailyReviews && (
          <DailyReviewChart data={reviewStats.dailyReviews} />
        )}
      </div>

      {/* 난이도 계수 */}
      {reviewStats && reviewStats.totalReviews > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">평균 난이도 계수</h3>
                <p className="text-sm text-muted-foreground">
                  SM2 알고리즘의 EaseFactor 평균 (높을수록 쉬움)
                </p>
              </div>
              <div className="text-right">
                <p className="text-4xl font-bold font-mono">
                  {reviewStats.avgEaseFactor.toFixed(2)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {reviewStats.avgEaseFactor >= 2.5
                    ? "양호 (≥2.5)"
                    : reviewStats.avgEaseFactor >= 2.0
                    ? "보통 (2.0-2.5)"
                    : "어려움 (<2.0)"}
                </p>
              </div>
            </div>
            {/* 난이도 바 */}
            <div className="mt-4 h-3 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-500 via-amber-500 to-emerald-500 rounded-full transition-all"
                style={{
                  width: `${Math.min(((reviewStats.avgEaseFactor - 1.3) / (3.0 - 1.3)) * 100, 100)}%`,
                }}
              />
            </div>
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>1.3 (어려움)</span>
              <span>2.5 (기본)</span>
              <span>3.0+ (쉬움)</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// 통계 카드 컴포넌트
function StatCard({
  title,
  value,
  suffix,
  icon: Icon,
  description,
  highlight,
}: {
  title: string
  value: number | string
  suffix?: string
  icon: React.ElementType
  description: string
  highlight?: boolean
}) {
  return (
    <Card className={highlight ? "border-primary" : ""}>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold">
              {value}
              {suffix && <span className="text-lg ml-1">{suffix}</span>}
            </p>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
          <div
            className={`p-3 rounded-full ${
              highlight ? "bg-primary/10" : "bg-secondary"
            }`}
          >
            <Icon
              className={`h-6 w-6 ${
                highlight ? "text-primary" : "text-muted-foreground"
              }`}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
