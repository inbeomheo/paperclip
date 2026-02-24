'use client'

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  type PieLabelRenderProps,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface TradeBreakdownItem {
  tradeTypeName: string
  headcount: number
}

interface TradePieChartProps {
  data: TradeBreakdownItem[]
  isLoading?: boolean
}

// 차트 색상 팔레트
const COLORS = [
  '#2563eb', // blue-600
  '#16a34a', // green-600
  '#dc2626', // red-600
  '#d97706', // amber-600
  '#7c3aed', // violet-600
  '#0891b2', // cyan-600
  '#be185d', // pink-700
  '#65a30d', // lime-600
]

export function TradePieChart({ data, isLoading = false }: TradePieChartProps) {
  const total = data.reduce((sum, item) => sum + item.headcount, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">공종별 투입 비율</CardTitle>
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
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="45%"
                outerRadius={90}
                dataKey="headcount"
                nameKey="tradeTypeName"
                label={(props: PieLabelRenderProps) => {
                  const name = props.name as string
                  const percent = props.percent ?? 0
                  return `${name} ${(percent * 100).toFixed(0)}%`
                }}
                labelLine={false}
              >
                {data.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number | undefined, name: string | undefined) => [
                  value !== undefined
                    ? `${value}명 (${total > 0 ? ((value / total) * 100).toFixed(1) : 0}%)`
                    : '-',
                  name ?? '',
                ]}
                contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: '12px' }}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
