'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { format, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'

interface DailyTrendItem {
  date: string
  headcount: number
}

interface DailyChartProps {
  data: DailyTrendItem[]
  isLoading?: boolean
}

export function DailyChart({ data, isLoading = false }: DailyChartProps) {
  // 날짜 표시 포맷 변환
  const chartData = data.map((item) => ({
    ...item,
    dateLabel: format(parseISO(item.date), 'M/d', { locale: ko }),
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">일별 투입 추이</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex h-[280px] items-center justify-center text-muted-foreground text-sm">
            데이터 로딩 중...
          </div>
        ) : data.length === 0 ? (
          <div className="flex h-[280px] items-center justify-center text-muted-foreground text-sm">
            조회된 데이터가 없습니다.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="dateLabel"
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                width={40}
              />
              <Tooltip
                formatter={(value: number | undefined) => [
                  value !== undefined ? `${value}명` : '-',
                  '투입 인원',
                ]}
                labelFormatter={(label) => `${label}`}
                contentStyle={{
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Line
                type="monotone"
                dataKey="headcount"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={{ r: 3, fill: 'hsl(var(--primary))' }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
