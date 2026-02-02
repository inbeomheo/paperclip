"use client"

import Link from "next/link"
import { StatsCard } from "@/components/dashboard/stats-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useStats } from "@/hooks/use-stats"
import { useConcepts } from "@/hooks/use-concepts"
import { useDailyNote } from "@/hooks/use-daily"
import { CONCEPT_STATUS, FLYWHEEL_STEPS } from "@/lib/constants"
import { formatRelativeDate, getTodayDateString } from "@/lib/utils"
import { Brain, Link2, Calendar, Flame, ArrowRight } from "lucide-react"
import { ReviewCard } from "@/components/dashboard/review-card"
import { WeaknessSummaryCard } from "@/components/dashboard/weakness-summary-card"
import { WeeklyPlanCard } from "@/components/dashboard/weekly-plan-card"
import { LearningPathCard } from "@/components/learning/learning-path-card"
import type { ConceptStatus, FlywheelProgress } from "@/types"

export default function Home() {
  const { data: stats } = useStats()
  const { data: concepts } = useConcepts()
  const { data: todayNote } = useDailyNote(getTodayDateString())

  const recentConcepts = concepts?.slice(0, 5) || []
  const flywheelProgress = (todayNote?.flywheelProgress as FlywheelProgress) || {
    curiosity: false,
    learning: false,
    building: false,
    sharing: false,
    feedback: false,
    compounding: false,
  }
  const completedFlywheel = Object.values(flywheelProgress).filter(Boolean).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">대시보드</h1>
        <p className="text-muted-foreground">
          지식의 복리 성장을 추적하세요
        </p>
      </div>

      {/* 통계 카드 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="총 개념"
          value={stats?.totalConcepts || 0}
          icon={Brain}
          description="등록된 개념 노트"
        />
        <StatsCard
          title="연결"
          value={stats?.totalRelations || 0}
          icon={Link2}
          description="개념 간 관계"
        />
        <StatsCard
          title="일간 노트"
          value={stats?.totalDailyNotes || 0}
          icon={Calendar}
          description="작성된 일간 노트"
        />
        <StatsCard
          title="연속 기록"
          value={stats?.streak || 0}
          icon={Flame}
          description="일 연속 학습"
          suffix="일"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* 최근 개념 */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">최근 개념</CardTitle>
            <Link href="/concepts">
              <Button variant="ghost" size="sm" className="gap-1">
                전체보기 <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentConcepts.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-sm text-muted-foreground mb-3">
                  아직 등록된 개념이 없습니다.
                </p>
                <Link href="/concepts/new">
                  <Button variant="outline" size="sm">
                    첫 개념 추가하기
                  </Button>
                </Link>
              </div>
            ) : (
              <ul className="space-y-3">
                {recentConcepts.map((concept) => (
                  <li key={concept.id}>
                    <Link
                      href={`/concepts/${concept.id}`}
                      className="flex items-center justify-between hover:bg-accent rounded-lg p-2 -mx-2"
                    >
                      <div className="flex items-center gap-2">
                        <Badge variant={concept.status as ConceptStatus}>
                          {CONCEPT_STATUS[concept.status as ConceptStatus]?.label}
                        </Badge>
                        <span className="font-medium">{concept.title}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formatRelativeDate(concept.updatedAt)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* 오늘의 플라이휠 */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">오늘의 플라이휠</CardTitle>
            <Link href="/daily">
              <Button variant="ghost" size="sm" className="gap-1">
                작성하기 <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* 진행률 */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>진행률</span>
                  <span className="font-medium">
                    {completedFlywheel}/{FLYWHEEL_STEPS.length}
                  </span>
                </div>
                <div className="h-2 bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{
                      width: `${(completedFlywheel / FLYWHEEL_STEPS.length) * 100}%`,
                    }}
                  />
                </div>
              </div>

              {/* 체크리스트 미니 */}
              <div className="flex flex-wrap gap-2">
                {FLYWHEEL_STEPS.map((step) => {
                  const checked = flywheelProgress[step.key as keyof FlywheelProgress]
                  return (
                    <div
                      key={step.key}
                      className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs ${
                        checked
                          ? "bg-primary/10 text-primary"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      <span>{step.emoji}</span>
                      <span>{step.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 학습 추천 & 복습 권장 */}
      <div className="grid gap-4 md:grid-cols-2">
        <LearningPathCard />
        <ReviewCard />
      </div>

      {/* 취약 영역 & 주간 플랜 */}
      <div className="grid gap-4 md:grid-cols-2">
        <WeaknessSummaryCard />
        <WeeklyPlanCard />
      </div>

      {/* 상태별 분포 */}
      {stats && (stats.totalConcepts || 0) > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">지식 상태 분포</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              {Object.entries(CONCEPT_STATUS).map(([key, { label, color }]) => {
                const count =
                  stats.conceptsByStatus[key as keyof typeof stats.conceptsByStatus] || 0
                const percentage = Math.round(
                  (count / stats.totalConcepts) * 100
                )
                return (
                  <div key={key} className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <span className="text-sm font-medium">{label}</span>
                    </div>
                    <div className="h-2 bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {count}개 ({percentage}%)
                    </p>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
