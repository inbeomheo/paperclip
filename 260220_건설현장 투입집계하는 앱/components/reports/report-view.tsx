'use client'

import { useState, useEffect, useCallback } from 'react'
import { format, subDays, startOfMonth } from 'date-fns'
import { ko } from 'date-fns/locale'
import { CalendarIcon } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import type { Site } from '@/types'
import type { CompanySummary } from '@/types'

type DateRangeKey = 'this_month' | 'last_30' | 'last_90' | 'custom'

const DATE_RANGE_OPTIONS: { value: DateRangeKey; label: string }[] = [
  { value: 'this_month', label: '이번 달' },
  { value: 'last_30', label: '최근 30일' },
  { value: 'last_90', label: '최근 90일' },
  { value: 'custom', label: '직접 선택' },
]

function getPresetDates(key: DateRangeKey): { startDate: Date; endDate: Date } {
  const today = new Date()
  if (key === 'this_month') return { startDate: startOfMonth(today), endDate: today }
  if (key === 'last_90') return { startDate: subDays(today, 89), endDate: today }
  return { startDate: subDays(today, 29), endDate: today }
}

interface CrossTabRow {
  tradeTypeName: string
  workerTypeBreakdown: { workerTypeName: string; headcount: number }[]
  subtotal: number
}

interface CrossTabData {
  workerTypeNames: string[]
  rows: CrossTabRow[]
  grandTotal: number
}

export function ReportView() {
  const [sites, setSites] = useState<Site[]>([])
  const [selectedSiteId, setSelectedSiteId] = useState<string>('all')
  const [rangeKey, setRangeKey] = useState<DateRangeKey>('last_30')
  const [customStart, setCustomStart] = useState<Date | undefined>()
  const [customEnd, setCustomEnd] = useState<Date | undefined>()
  const [startPopOpen, setStartPopOpen] = useState(false)
  const [endPopOpen, setEndPopOpen] = useState(false)

  const [companySummary, setCompanySummary] = useState<CompanySummary[]>([])
  const [crossTab, setCrossTab] = useState<CrossTabData | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  // 현장 목록 로드
  useEffect(() => {
    fetch('/api/sites')
      .then((r) => r.json())
      .then((res) => setSites(res.data ?? []))
      .catch(() => {})
  }, [])

  const getEffectiveDates = useCallback((): { startDate: Date; endDate: Date } => {
    if (rangeKey === 'custom') {
      return {
        startDate: customStart ?? subDays(new Date(), 29),
        endDate: customEnd ?? new Date(),
      }
    }
    return getPresetDates(rangeKey)
  }, [rangeKey, customStart, customEnd])

  const loadData = useCallback(async () => {
    setIsLoading(true)
    try {
      const { startDate, endDate } = getEffectiveDates()
      const params = new URLSearchParams({
        startDate: format(startDate, 'yyyy-MM-dd'),
        endDate: format(endDate, 'yyyy-MM-dd'),
      })
      if (selectedSiteId !== 'all') params.set('siteId', selectedSiteId)

      const [summaryRes, deployRes] = await Promise.all([
        fetch(`/api/dashboard/company-summary?${params}`).then((r) => r.json()),
        fetch(`/api/deployments?${params}`).then((r) => r.json()),
      ])

      setCompanySummary(summaryRes.data ?? [])

      // 공종×인력유형 크로스탭 계산
      const deployments: {
        tradeType: { name: string }
        workerType: { name: string }
        headcount: number
      }[] = deployRes.data ?? []

      const workerTypeSet = new Set<string>()
      const tradeMap = new Map<
        string,
        { workerMap: Map<string, number>; subtotal: number }
      >()

      for (const d of deployments) {
        const trade = d.tradeType.name
        const worker = d.workerType.name
        workerTypeSet.add(worker)

        let tradeEntry = tradeMap.get(trade)
        if (!tradeEntry) {
          tradeEntry = { workerMap: new Map(), subtotal: 0 }
          tradeMap.set(trade, tradeEntry)
        }
        tradeEntry.subtotal += d.headcount
        tradeEntry.workerMap.set(
          worker,
          (tradeEntry.workerMap.get(worker) ?? 0) + d.headcount
        )
      }

      const workerTypeNames = Array.from(workerTypeSet).sort()
      const rows: CrossTabRow[] = Array.from(tradeMap.entries())
        .map(([tradeTypeName, { workerMap, subtotal }]) => ({
          tradeTypeName,
          workerTypeBreakdown: workerTypeNames.map((wn) => ({
            workerTypeName: wn,
            headcount: workerMap.get(wn) ?? 0,
          })),
          subtotal,
        }))
        .sort((a, b) => b.subtotal - a.subtotal)

      const grandTotal = rows.reduce((s, r) => s + r.subtotal, 0)

      setCrossTab({ workerTypeNames, rows, grandTotal })
    } catch {
      setCompanySummary([])
      setCrossTab(null)
    } finally {
      setIsLoading(false)
    }
  }, [selectedSiteId, getEffectiveDates])

  useEffect(() => {
    loadData()
  }, [loadData])

  const { startDate, endDate } = getEffectiveDates()

  return (
    <div className="space-y-6">
      {/* 필터 */}
      <div className="flex flex-wrap gap-2 items-center">
        <Select value={selectedSiteId} onValueChange={setSelectedSiteId}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="현장 선택" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체 현장</SelectItem>
            {sites.map((site) => (
              <SelectItem key={site.id} value={site.id}>
                {site.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={rangeKey}
          onValueChange={(v) => setRangeKey(v as DateRangeKey)}
        >
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DATE_RANGE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {rangeKey === 'custom' && (
          <div className="flex items-center gap-1">
            <Popover open={startPopOpen} onOpenChange={setStartPopOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1">
                  <CalendarIcon className="h-3.5 w-3.5" />
                  {customStart ? format(customStart, 'yy.MM.dd', { locale: ko }) : '시작일'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={customStart}
                  onSelect={(d) => { setCustomStart(d); setStartPopOpen(false) }}
                  locale={ko}
                />
              </PopoverContent>
            </Popover>
            <span className="text-muted-foreground text-sm">~</span>
            <Popover open={endPopOpen} onOpenChange={setEndPopOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1">
                  <CalendarIcon className="h-3.5 w-3.5" />
                  {customEnd ? format(customEnd, 'yy.MM.dd', { locale: ko }) : '종료일'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={customEnd}
                  onSelect={(d) => { setCustomEnd(d); setEndPopOpen(false) }}
                  locale={ko}
                  disabled={(d) => customStart ? d < customStart : false}
                />
              </PopoverContent>
            </Popover>
          </div>
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        {format(startDate, 'yyyy년 M월 d일', { locale: ko })} ~{' '}
        {format(endDate, 'yyyy년 M월 d일', { locale: ko })} 기준
      </p>

      {/* 업체별 투입 요약 테이블 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">업체별 투입 요약</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              데이터 로딩 중...
            </p>
          ) : companySummary.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              조회된 데이터가 없습니다.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>업체명</TableHead>
                  <TableHead className="text-right">총 투입 인원</TableHead>
                  <TableHead>공종별 상세</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {companySummary.map((company) => (
                  <TableRow key={company.companyId}>
                    <TableCell className="font-medium">
                      {company.companyName}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {company.totalHeadcount.toLocaleString()}명
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {company.tradeBreakdown.map((tb) => (
                          <Badge key={tb.tradeTypeName} variant="secondary">
                            {tb.tradeTypeName}: {tb.headcount}명
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 공종×인력유형 크로스탭 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">공종 × 인력유형 크로스탭</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              데이터 로딩 중...
            </p>
          ) : !crossTab || crossTab.rows.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              조회된 데이터가 없습니다.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>공종</TableHead>
                    {crossTab.workerTypeNames.map((wn) => (
                      <TableHead key={wn} className="text-right">
                        {wn}
                      </TableHead>
                    ))}
                    <TableHead className="text-right font-semibold">소계</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {crossTab.rows.map((row) => (
                    <TableRow key={row.tradeTypeName}>
                      <TableCell className="font-medium">
                        {row.tradeTypeName}
                      </TableCell>
                      {row.workerTypeBreakdown.map((wb) => (
                        <TableCell
                          key={wb.workerTypeName}
                          className="text-right"
                        >
                          {wb.headcount > 0 ? `${wb.headcount}명` : '-'}
                        </TableCell>
                      ))}
                      <TableCell className="text-right font-semibold">
                        {row.subtotal}명
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/50">
                    <TableCell className="font-semibold">합계</TableCell>
                    {crossTab.workerTypeNames.map((wn) => {
                      const colTotal = crossTab.rows.reduce(
                        (s, r) =>
                          s +
                          (r.workerTypeBreakdown.find(
                            (wb) => wb.workerTypeName === wn
                          )?.headcount ?? 0),
                        0
                      )
                      return (
                        <TableCell key={wn} className="text-right font-semibold">
                          {colTotal}명
                        </TableCell>
                      )
                    })}
                    <TableCell className="text-right font-bold">
                      {crossTab.grandTotal}명
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
