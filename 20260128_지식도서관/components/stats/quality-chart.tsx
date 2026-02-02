"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { QUALITY_LABELS } from "@/lib/sm2"

interface QualityChartProps {
  data: number[] // [0-5] 각 품질의 개수
  labels: string[]
}

export function QualityChart({ data, labels }: QualityChartProps) {
  const total = data.reduce((sum, val) => sum + val, 0)
  const maxValue = Math.max(...data, 1)

  // 성공률 (quality >= 3)
  const successCount = data.slice(3).reduce((sum, val) => sum + val, 0)
  const successRate = total > 0 ? Math.round((successCount / total) * 100) : 0

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">복습 품질 분포</CardTitle>
          <div className="text-right">
            <span className="text-2xl font-bold text-emerald-500">
              {successRate}%
            </span>
            <p className="text-xs text-muted-foreground">성공률</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            아직 복습 기록이 없습니다
          </div>
        ) : (
          <div className="space-y-3">
            {data.map((count, index) => {
              const percentage = total > 0 ? (count / total) * 100 : 0
              const barWidth = maxValue > 0 ? (count / maxValue) * 100 : 0
              const color = QUALITY_LABELS[index]?.color || "#888"
              const isSuccess = index >= 3

              return (
                <div key={index} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <span className={isSuccess ? "text-foreground" : "text-muted-foreground"}>
                        {labels[index]}
                      </span>
                    </div>
                    <span className="text-muted-foreground">
                      {count}회 ({percentage.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${barWidth}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* 성공/실패 요약 */}
        {total > 0 && (
          <div className="flex gap-4 mt-4 pt-4 border-t text-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-emerald-500" />
              <span>성공 (3-5): {successCount}회</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-red-500" />
              <span>실패 (0-2): {total - successCount}회</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
