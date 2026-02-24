"use client"

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { WEAKNESS_GRADES } from '@/lib/constants'
import type { DomainWeakness } from '@/types'

interface DomainChartProps {
  data: DomainWeakness[]
}

export function DomainChart({ data }: DomainChartProps) {
  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">도메인별 취약도</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">
            데이터가 없습니다.
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">도메인별 취약도</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data.slice(0, 8)} layout="vertical" margin={{ left: 20 }}>
            <XAxis type="number" domain={[0, 100]} />
            <YAxis type="category" dataKey="domain" width={80} fontSize={12} />
            <Tooltip
              formatter={(value) => [`${Number(value).toFixed(1)}점`, '평균 취약도']}
              labelFormatter={(label) => `도메인: ${label}`}
            />
            <Bar dataKey="avgScore" radius={[0, 4, 4, 0]}>
              {data.slice(0, 8).map((entry, index) => (
                <Cell key={index} fill={WEAKNESS_GRADES[entry.grade].color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
