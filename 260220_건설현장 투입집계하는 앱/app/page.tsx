'use client'

import { useState, useEffect, useCallback } from 'react'
import { format, subDays, startOfMonth } from 'date-fns'
import { ko } from 'date-fns/locale'
import { CalendarIcon } from 'lucide-react'
import { StatsCards } from '@/components/dashboard/stats-cards'
import { DailyChart } from '@/components/dashboard/daily-chart'
import { TradePieChart } from '@/components/dashboard/trade-pie-chart'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import type { Site } from '@/types'

interface DashboardData {
  totalHeadcount: number
  companyCount: number
  tradeBreakdown: { tradeTypeName: string; headcount: number }[]
  dailyTrend: { date: string; headcount: number }[]
}

type DateRangeKey = 'this_month' | 'last_30' | 'last_90' | 'custom'

const DATE_RANGE_OPTIONS: { value: DateRangeKey; label: string }[] = [
  { value: 'this_month', label: '이번 달' },
  { value: 'last_30', label: '최근 30일' },
  { value: 'last_90', label: '최근 90일' },
  { value: 'custom', label: '직접 선택' },
]

function getDateRange(key: DateRangeKey): { startDate: Date; endDate: Date } {
  const today = new Date()
  if (key === 'this_month') {
    return { startDate: startOfMonth(today), endDate: today }
  }
  if (key === 'last_30') {
    return { startDate: subDays(today, 29), endDate: today }
  }
  if (key === 'last_90') {
    return { startDate: subDays(today, 89), endDate: today }
  }
  return { startDate: subDays(today, 29), endDate: today }
}

export default function HomePage() {
  const [sites, setSites] = useState<Site[]>([])
  const [selectedSiteId, setSelectedSiteId] = useState<string>('all')
  const [rangeKey, setRangeKey] = useState<DateRangeKey>('last_30')
  const [customStart, setCustomStart] = useState<Date | undefined>()
  const [customEnd, setCustomEnd] = useState<Date | undefined>()
  const [startPopOpen, setStartPopOpen] = useState(false)
  const [endPopOpen, setEndPopOpen] = useState(false)

  const [data, setData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // 현장 목록 로드
  useEffect(() => {
    fetch('/api/sites')
      .then((r) => r.json())
      .then((res) => setSites(res.data ?? []))
      .catch(() => {})
  }, [])

  // 실제 날짜 범위 계산
  const getEffectiveDates = useCallback(() => {
    if (rangeKey === 'custom') {
      return {
        startDate: customStart ?? subDays(new Date(), 29),
        endDate: customEnd ?? new Date(),
      }
    }
    return getDateRange(rangeKey)
  }, [rangeKey, customStart, customEnd])

  // 대시보드 데이터 로드
  const loadData = useCallback(async () => {
    setIsLoading(true)
    try {
      const { startDate, endDate } = getEffectiveDates()
      const params = new URLSearchParams({
        startDate: format(startDate, 'yyyy-MM-dd'),
        endDate: format(endDate, 'yyyy-MM-dd'),
      })
      if (selectedSiteId !== 'all') {
        params.set('siteId', selectedSiteId)
      }
      const res = await fetch(`/api/dashboard?${params}`)
      const json = await res.json()
      setData(json.data ?? null)
    } catch {
      setData(null)
    } finally {
      setIsLoading(false)
    }
  }, [selectedSiteId, getEffectiveDates])

  useEffect(() => {
    loadData()
  }, [loadData])

  const { startDate: effectiveStart, endDate: effectiveEnd } = getEffectiveDates()

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">대시보드</h1>
        <div className="flex flex-wrap gap-2 items-center">
          {/* 현장 선택 */}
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

          {/* 기간 선택 */}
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

          {/* 커스텀 날짜 선택 */}
          {rangeKey === 'custom' && (
            <div className="flex items-center gap-1">
              <Popover open={startPopOpen} onOpenChange={setStartPopOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1">
                    <CalendarIcon className="h-3.5 w-3.5" />
                    {customStart
                      ? format(customStart, 'yy.MM.dd', { locale: ko })
                      : '시작일'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={customStart}
                    onSelect={(d) => {
                      setCustomStart(d)
                      setStartPopOpen(false)
                    }}
                    locale={ko}
                  />
                </PopoverContent>
              </Popover>
              <span className="text-muted-foreground text-sm">~</span>
              <Popover open={endPopOpen} onOpenChange={setEndPopOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1">
                    <CalendarIcon className="h-3.5 w-3.5" />
                    {customEnd
                      ? format(customEnd, 'yy.MM.dd', { locale: ko })
                      : '종료일'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={customEnd}
                    onSelect={(d) => {
                      setCustomEnd(d)
                      setEndPopOpen(false)
                    }}
                    locale={ko}
                    disabled={(d) => customStart ? d < customStart : false}
                  />
                </PopoverContent>
              </Popover>
            </div>
          )}
        </div>
      </div>

      {/* 기간 표시 */}
      <p className="text-sm text-muted-foreground">
        {format(effectiveStart, 'yyyy년 M월 d일', { locale: ko })} ~{' '}
        {format(effectiveEnd, 'yyyy년 M월 d일', { locale: ko })} 기준
      </p>

      {/* 요약 카드 */}
      <StatsCards
        totalHeadcount={data?.totalHeadcount ?? 0}
        companyCount={data?.companyCount ?? 0}
        tradeCount={data?.tradeBreakdown?.length ?? 0}
        isLoading={isLoading}
      />

      {/* 차트 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DailyChart data={data?.dailyTrend ?? []} isLoading={isLoading} />
        <TradePieChart data={data?.tradeBreakdown ?? []} isLoading={isLoading} />
      </div>
    </div>
  )
}
