'use client'

import { useState, useEffect } from 'react'
import { ExportButton } from '@/components/export/export-button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FileSpreadsheet, CheckCircle2 } from 'lucide-react'
import type { Site } from '@/types'

export default function ExportPage() {
  const [sites, setSites] = useState<Site[]>([])

  useEffect(() => {
    fetch('/api/sites')
      .then((r) => r.json())
      .then((res) => setSites(res.data ?? []))
      .catch(() => {})
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">엑셀 내보내기</h1>
        <ExportButton sites={sites} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: '통합 보고서',
            desc: '투입기록, 일별집계, 업체별집계를 하나의 파일로',
            sheets: ['투입기록', '일별집계', '업체별집계'],
          },
          {
            title: '투입기록',
            desc: '날짜/현장/업체/공종/인력유형별 상세 내역',
            sheets: ['날짜', '현장', '업체', '공종', '인력유형', '인원', '메모'],
          },
          {
            title: '일별 집계',
            desc: '날짜별 총 투입 인원 합계',
            sheets: ['날짜', '총 투입 인원'],
          },
          {
            title: '업체별 집계',
            desc: '업체별 공종 크로스 집계표',
            sheets: ['업체명', '공종별 인원', '합계'],
          },
        ].map((item) => (
          <Card key={item.title}>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-green-600" />
                <CardTitle className="text-sm">{item.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-xs text-muted-foreground">{item.desc}</p>
              <div className="space-y-1">
                {item.sheets.map((sheet) => (
                  <div key={sheet} className="flex items-center gap-1.5 text-xs">
                    <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0" />
                    <span>{sheet}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="py-6">
          <p className="text-sm text-muted-foreground text-center">
            상단의 <strong>엑셀 내보내기</strong> 버튼을 클릭하여 현장과 기간을 선택한 후 다운로드하세요.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
