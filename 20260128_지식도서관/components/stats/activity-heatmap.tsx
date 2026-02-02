"use client"

import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface ActivityHeatmapProps {
  data: Array<{ date: string; count: number }>
  title?: string
}

export function ActivityHeatmap({ data, title = "학습 활동" }: ActivityHeatmapProps) {
  // 데이터를 주 단위로 그룹화
  const { weeks, maxCount, totalActivities } = useMemo(() => {
    // 날짜를 Map으로 변환
    const dateMap = new Map(data.map((d) => [d.date, d.count]))

    // 오늘 날짜
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // 90일 전부터 시작
    const startDate = new Date(today)
    startDate.setDate(startDate.getDate() - 89)

    // 시작일을 일요일로 맞춤
    const dayOfWeek = startDate.getDay()
    startDate.setDate(startDate.getDate() - dayOfWeek)

    const weeks: Array<Array<{ date: string; count: number; isInRange: boolean }>> = []
    let currentWeek: Array<{ date: string; count: number; isInRange: boolean }> = []
    let maxCount = 0
    let totalActivities = 0

    const currentDate = new Date(startDate)
    const ninetyDaysAgo = new Date(today)
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 89)

    while (currentDate <= today) {
      const dateKey = currentDate.toISOString().split("T")[0]
      const count = dateMap.get(dateKey) || 0
      const isInRange = currentDate >= ninetyDaysAgo && currentDate <= today

      if (isInRange) {
        maxCount = Math.max(maxCount, count)
        totalActivities += count
      }

      currentWeek.push({ date: dateKey, count, isInRange })

      if (currentDate.getDay() === 6) {
        // 토요일
        weeks.push(currentWeek)
        currentWeek = []
      }

      currentDate.setDate(currentDate.getDate() + 1)
    }

    // 마지막 주 추가
    if (currentWeek.length > 0) {
      weeks.push(currentWeek)
    }

    return { weeks, maxCount, totalActivities }
  }, [data])

  // 색상 레벨 계산 (0-4)
  const getColorLevel = (count: number, isInRange: boolean): number => {
    if (!isInRange) return -1
    if (count === 0) return 0
    if (maxCount === 0) return 0

    const ratio = count / maxCount
    if (ratio <= 0.25) return 1
    if (ratio <= 0.5) return 2
    if (ratio <= 0.75) return 3
    return 4
  }

  // 색상 클래스
  const colorClasses: Record<number, string> = {
    [-1]: "bg-transparent",
    0: "bg-secondary",
    1: "bg-emerald-200 dark:bg-emerald-900",
    2: "bg-emerald-300 dark:bg-emerald-700",
    3: "bg-emerald-400 dark:bg-emerald-500",
    4: "bg-emerald-500 dark:bg-emerald-400",
  }

  // 월 라벨
  const monthLabels = useMemo(() => {
    const labels: Array<{ label: string; weekIndex: number }> = []
    let lastMonth = -1

    weeks.forEach((week, weekIndex) => {
      const firstDay = week[0]
      if (firstDay) {
        const date = new Date(firstDay.date)
        const month = date.getMonth()
        if (month !== lastMonth) {
          labels.push({
            label: date.toLocaleDateString("ko-KR", { month: "short" }),
            weekIndex,
          })
          lastMonth = month
        }
      }
    })

    return labels
  }, [weeks])

  const dayLabels = ["일", "월", "화", "수", "목", "금", "토"]

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{title}</CardTitle>
          <span className="text-sm text-muted-foreground">
            최근 90일: {totalActivities}회 활동
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          {/* 월 라벨 */}
          <div className="flex mb-1 ml-8">
            {monthLabels.map(({ label, weekIndex }, i) => (
              <div
                key={i}
                className="text-xs text-muted-foreground"
                style={{
                  position: "relative",
                  left: `${weekIndex * 14}px`,
                  marginRight: i < monthLabels.length - 1 ? "0" : "auto",
                }}
              >
                {label}
              </div>
            ))}
          </div>

          <div className="flex gap-1">
            {/* 요일 라벨 */}
            <div className="flex flex-col gap-1 mr-1">
              {dayLabels.map((day, i) => (
                <div
                  key={day}
                  className="h-3 w-6 text-[10px] text-muted-foreground flex items-center"
                  style={{ visibility: i % 2 === 1 ? "visible" : "hidden" }}
                >
                  {day}
                </div>
              ))}
            </div>

            {/* 히트맵 그리드 */}
            <div className="flex gap-1">
              {weeks.map((week, weekIndex) => (
                <div key={weekIndex} className="flex flex-col gap-1">
                  {week.map((day, dayIndex) => {
                    const level = getColorLevel(day.count, day.isInRange)
                    return (
                      <div
                        key={day.date}
                        className={`w-3 h-3 rounded-sm ${colorClasses[level]} transition-colors`}
                        title={
                          day.isInRange
                            ? `${day.date}: ${day.count}회 활동`
                            : ""
                        }
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* 범례 */}
          <div className="flex items-center justify-end gap-1 mt-3 text-xs text-muted-foreground">
            <span>적음</span>
            {[0, 1, 2, 3, 4].map((level) => (
              <div
                key={level}
                className={`w-3 h-3 rounded-sm ${colorClasses[level]}`}
              />
            ))}
            <span>많음</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
