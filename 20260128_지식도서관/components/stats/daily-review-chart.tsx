"use client"

import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface DailyReviewChartProps {
  data: Array<{
    date: string
    count: number
    successCount: number
  }>
}

export function DailyReviewChart({ data }: DailyReviewChartProps) {
  const { chartData, maxCount, totalReviews, avgPerDay } = useMemo(() => {
    const maxCount = Math.max(...data.map((d) => d.count), 1)
    const totalReviews = data.reduce((sum, d) => sum + d.count, 0)
    const daysWithReviews = data.filter((d) => d.count > 0).length
    const avgPerDay = daysWithReviews > 0
      ? (totalReviews / daysWithReviews).toFixed(1)
      : "0"

    // 최근 14일만 표시
    const chartData = data.slice(-14)

    return { chartData, maxCount, totalReviews, avgPerDay }
  }, [data])

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">일별 복습 추이</CardTitle>
          <div className="text-right">
            <span className="text-2xl font-bold">{totalReviews}</span>
            <p className="text-xs text-muted-foreground">
              최근 30일 (평균 {avgPerDay}회/일)
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {totalReviews === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            아직 복습 기록이 없습니다
          </div>
        ) : (
          <div className="space-y-2">
            {/* 차트 */}
            <div className="flex items-end gap-1 h-32">
              {chartData.map((day) => {
                const height = maxCount > 0 ? (day.count / maxCount) * 100 : 0
                const successHeight =
                  day.count > 0 ? (day.successCount / day.count) * height : 0
                const failHeight = height - successHeight
                const date = new Date(day.date)
                const isToday =
                  date.toDateString() === new Date().toDateString()

                return (
                  <div
                    key={day.date}
                    className="flex-1 flex flex-col justify-end group relative"
                  >
                    {/* 툴팁 */}
                    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-popover text-popover-foreground text-xs px-2 py-1 rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                      <p className="font-medium">
                        {date.toLocaleDateString("ko-KR", {
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                      <p>복습: {day.count}회</p>
                      <p>성공: {day.successCount}회</p>
                    </div>

                    {/* 바 */}
                    <div
                      className={`w-full rounded-t transition-all ${
                        isToday ? "ring-2 ring-primary ring-offset-1" : ""
                      }`}
                      style={{ height: `${height}%`, minHeight: day.count > 0 ? "4px" : "0" }}
                    >
                      {/* 성공 부분 */}
                      <div
                        className="w-full bg-emerald-500 rounded-t"
                        style={{ height: `${(successHeight / height) * 100 || 0}%` }}
                      />
                      {/* 실패 부분 */}
                      <div
                        className="w-full bg-red-400"
                        style={{ height: `${(failHeight / height) * 100 || 0}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            {/* X축 라벨 */}
            <div className="flex gap-1 text-[10px] text-muted-foreground">
              {chartData.map((day, i) => {
                const date = new Date(day.date)
                // 첫째, 중간, 마지막만 표시
                const showLabel =
                  i === 0 || i === Math.floor(chartData.length / 2) || i === chartData.length - 1
                return (
                  <div key={day.date} className="flex-1 text-center">
                    {showLabel
                      ? date.toLocaleDateString("ko-KR", {
                          month: "numeric",
                          day: "numeric",
                        })
                      : ""}
                  </div>
                )
              })}
            </div>

            {/* 범례 */}
            <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground pt-2">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-emerald-500" />
                <span>성공</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-red-400" />
                <span>실패</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
