'use client'

import { useState, useEffect, useCallback } from 'react'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import { ko } from 'date-fns/locale'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Site } from '@/types'

interface DeploymentItem {
  id: string
  date: string
  company: { name: string }
  tradeType: { name: string }
  workerType: { name: string }
  headcount: number
}

interface DayData {
  date: string
  totalHeadcount: number
  deployments: DeploymentItem[]
}

export function DeploymentCalendar() {
  const [sites, setSites] = useState<Site[]>([])
  const [selectedSiteId, setSelectedSiteId] = useState<string>('all')
  const [currentMonth, setCurrentMonth] = useState(() => new Date())
  const [dayDataMap, setDayDataMap] = useState<Map<string, DayData>>(new Map())
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  // 현장 목록 로드
  useEffect(() => {
    fetch('/api/sites')
      .then((r) => r.json())
      .then((res) => setSites(res.data ?? []))
      .catch(() => {})
  }, [])

  // 월별 투입기록 로드
  const loadMonthData = useCallback(async () => {
    setIsLoading(true)
    setSelectedDay(null)
    try {
      const start = startOfMonth(currentMonth)
      const end = endOfMonth(currentMonth)
      const params = new URLSearchParams({
        startDate: format(start, 'yyyy-MM-dd'),
        endDate: format(end, 'yyyy-MM-dd'),
      })
      if (selectedSiteId !== 'all') {
        params.set('siteId', selectedSiteId)
      }

      const res = await fetch(`/api/deployments?${params}`)
      const json = await res.json()
      const deployments: DeploymentItem[] = json.data ?? []

      // 날짜별 집계
      const map = new Map<string, DayData>()
      for (const d of deployments) {
        const dateStr = d.date.slice(0, 10)
        let entry = map.get(dateStr)
        if (!entry) {
          entry = { date: dateStr, totalHeadcount: 0, deployments: [] }
          map.set(dateStr, entry)
        }
        entry.totalHeadcount += d.headcount
        entry.deployments.push(d)
      }

      setDayDataMap(map)
    } catch {
      setDayDataMap(new Map())
    } finally {
      setIsLoading(false)
    }
  }, [currentMonth, selectedSiteId])

  useEffect(() => {
    loadMonthData()
  }, [loadMonthData])

  // 달력 렌더링: 해당 월의 날짜 배열 생성
  const year = currentMonth.getFullYear()
  const month = currentMonth.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const startOffset = firstDay.getDay() // 0=일
  const daysInMonth = lastDay.getDate()

  // 6주 x 7일 그리드
  const cells: (number | null)[] = []
  for (let i = 0; i < startOffset; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)

  const selectedDayData = selectedDay ? dayDataMap.get(selectedDay) : null

  return (
    <div className="space-y-4">
      {/* 컨트롤 */}
      <div className="flex flex-wrap items-center gap-2">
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

        {/* 월 이동 */}
        <div className="flex items-center gap-2 ml-auto">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium w-28 text-center">
            {format(currentMonth, 'yyyy년 M월', { locale: ko })}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* 캘린더 그리드 */}
        <Card className="lg:col-span-2">
          <CardContent className="p-4">
            {/* 요일 헤더 */}
            <div className="grid grid-cols-7 mb-2">
              {['일', '월', '화', '수', '목', '금', '토'].map((d) => (
                <div
                  key={d}
                  className="text-center text-xs font-medium text-muted-foreground py-1"
                >
                  {d}
                </div>
              ))}
            </div>

            {/* 날짜 셀 */}
            {isLoading ? (
              <div className="flex h-60 items-center justify-center text-muted-foreground text-sm">
                데이터 로딩 중...
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-1">
                {cells.map((day, idx) => {
                  if (day === null) {
                    return <div key={`empty-${idx}`} className="aspect-square" />
                  }

                  const dateStr = format(new Date(year, month, day), 'yyyy-MM-dd')
                  const dayData = dayDataMap.get(dateStr)
                  const isSelected = selectedDay === dateStr
                  const isToday =
                    dateStr === format(new Date(), 'yyyy-MM-dd')

                  return (
                    <button
                      key={dateStr}
                      onClick={() =>
                        setSelectedDay(isSelected ? null : dateStr)
                      }
                      className={[
                        'flex flex-col items-center rounded-md p-1 transition-colors aspect-square',
                        'hover:bg-accent text-sm',
                        isSelected
                          ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                          : isToday
                          ? 'bg-accent font-semibold'
                          : '',
                      ].join(' ')}
                    >
                      <span className="text-xs leading-none">{day}</span>
                      {dayData && (
                        <span
                          className={[
                            'mt-auto text-[10px] font-semibold leading-none',
                            isSelected ? 'text-primary-foreground' : 'text-primary',
                          ].join(' ')}
                        >
                          {dayData.totalHeadcount}명
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 상세 패널 */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              {selectedDay
                ? format(new Date(selectedDay + 'T00:00:00'), 'M월 d일', { locale: ko }) +
                  ' 상세'
                : '날짜를 선택하세요'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!selectedDay && (
              <p className="text-sm text-muted-foreground">
                캘린더에서 날짜를 클릭하면 해당일의 투입 상세를 확인할 수 있습니다.
              </p>
            )}
            {selectedDay && !selectedDayData && (
              <p className="text-sm text-muted-foreground">
                해당일 투입 기록이 없습니다.
              </p>
            )}
            {selectedDayData && (
              <div className="space-y-3">
                <div className="text-sm font-semibold">
                  총 {selectedDayData.totalHeadcount}명
                </div>
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {selectedDayData.deployments.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-md border p-2 text-xs space-y-1"
                    >
                      <div className="font-medium">{d.company.name}</div>
                      <div className="flex gap-1 flex-wrap">
                        <Badge variant="secondary" className="text-xs py-0">
                          {d.tradeType.name}
                        </Badge>
                        <Badge variant="outline" className="text-xs py-0">
                          {d.workerType.name}
                        </Badge>
                      </div>
                      <div className="text-muted-foreground font-semibold">
                        {d.headcount}명
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
