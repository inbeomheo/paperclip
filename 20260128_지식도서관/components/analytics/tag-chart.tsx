"use client"

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { WEAKNESS_GRADES } from '@/lib/constants'
import type { TagWeakness } from '@/types'

interface TagChartProps {
  data: TagWeakness[]
}

export function TagChart({ data }: TagChartProps) {
  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">태그별 취약도</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">
            데이터가 없습니다.
          </div>
        </CardContent>
      </Card>
    )
  }

  const chartData = data.slice(0, 8).map(t => ({
    name: t.tag.name,
    avgScore: t.avgScore,
    grade: t.grade,
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">태그별 취약도</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
            <XAxis type="number" domain={[0, 100]} />
            <YAxis type="category" dataKey="name" width={80} fontSize={12} />
            <Tooltip
              formatter={(value) => [`${Number(value).toFixed(1)}점`, '평균 취약도']}
              labelFormatter={(label) => `태그: ${label}`}
            />
            <Bar dataKey="avgScore" radius={[0, 4, 4, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={index} fill={WEAKNESS_GRADES[entry.grade].color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
