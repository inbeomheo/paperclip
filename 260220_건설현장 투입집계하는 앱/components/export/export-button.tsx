'use client'

import { useState, useCallback } from 'react'
import { format, subDays, startOfMonth } from 'date-fns'
import { ko } from 'date-fns/locale'
import { CalendarIcon, Download, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import {
  exportAll,
  type DeploymentRow,
  type DailySummaryRow,
  type CompanySummaryRow,
} from '@/lib/export-excel'
import type { Site } from '@/types'

type ExportType = 'all' | 'deployments' | 'daily' | 'company'
type DateRangeKey = 'this_month' | 'last_30' | 'last_90' | 'custom'

const EXPORT_TYPE_OPTIONS: { value: ExportType; label: string; desc: string }[] = [
  { value: 'all', label: '통합 보고서', desc: '투입기록 + 일별집계 + 업체별집계 (3시트)' },
  { value: 'deployments', label: '투입기록', desc: '날짜별 상세 투입 내역' },
  { value: 'daily', label: '일별 집계', desc: '날짜별 합계 인원' },
  { value: 'company', label: '업체별 집계', desc: '업체별 공종 크로스 집계' },
]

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

interface ExportButtonProps {
  sites: Site[]
}

export function ExportButton({ sites }: ExportButtonProps) {
  const [open, setOpen] = useState(false)
  const [exportType, setExportType] = useState<ExportType>('all')
  const [selectedSiteId, setSelectedSiteId] = useState<string>('all')
  const [rangeKey, setRangeKey] = useState<DateRangeKey>('last_30')
  const [customStart, setCustomStart] = useState<Date | undefined>()
  const [customEnd, setCustomEnd] = useState<Date | undefined>()
  const [startPopOpen, setStartPopOpen] = useState(false)
  const [endPopOpen, setEndPopOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  const getEffectiveDates = useCallback((): { startDate: Date; endDate: Date } => {
    if (rangeKey === 'custom') {
      return {
        startDate: customStart ?? subDays(new Date(), 29),
        endDate: customEnd ?? new Date(),
      }
    }
    return getPresetDates(rangeKey)
  }, [rangeKey, customStart, customEnd])

  const handleExport = useCallback(async () => {
    setIsExporting(true)
    try {
      const { startDate, endDate } = getEffectiveDates()
      const params = new URLSearchParams({
        startDate: format(startDate, 'yyyy-MM-dd'),
        endDate: format(endDate, 'yyyy-MM-dd'),
      })
      if (selectedSiteId !== 'all') params.set('siteId', selectedSiteId)

      const startStr = format(startDate, 'yyyyMMdd')
      const endStr = format(endDate, 'yyyyMMdd')
      const siteSuffix =
        selectedSiteId !== 'all'
          ? (sites.find((s) => s.id === selectedSiteId)?.name ?? selectedSiteId)
          : '전체현장'
      const fileBase = `투입집계_${siteSuffix}_${startStr}-${endStr}`

      // 투입기록 로드
      const depRes = await fetch(`/api/deployments?${params}`)
      const depJson = await depRes.json()
      const rawDeployments = depJson.data ?? []

      const deployments: DeploymentRow[] = rawDeployments.map(
        (d: {
          date: string
          site: { name: string }
          company: { name: string }
          tradeType: { name: string }
          workerType: { name: string }
          headcount: number
          memo?: string | null
        }) => ({
          date: d.date.slice(0, 10),
          siteName: d.site.name,
          companyName: d.company.name,
          tradeTypeName: d.tradeType.name,
          workerTypeName: d.workerType.name,
          headcount: d.headcount,
          memo: d.memo,
        })
      )

      // 일별 집계
      const dailyMap = new Map<string, number>()
      for (const d of deployments) {
        dailyMap.set(d.date, (dailyMap.get(d.date) ?? 0) + d.headcount)
      }
      const dailySummary: DailySummaryRow[] = Array.from(dailyMap.entries())
        .map(([date, headcount]) => ({ date, headcount }))
        .sort((a, b) => a.date.localeCompare(b.date))

      // 업체별 집계
      const companyRes = await fetch(`/api/dashboard/company-summary?${params}`)
      const companyJson = await companyRes.json()
      const companySummary: CompanySummaryRow[] = (companyJson.data ?? []).map(
        (c: CompanySummaryRow) => ({
          companyName: c.companyName,
          totalHeadcount: c.totalHeadcount,
          tradeBreakdown: c.tradeBreakdown,
        })
      )

      if (exportType === 'all') {
        exportAll({ deployments, dailySummary, companySummary }, `${fileBase}.xlsx`)
      } else if (exportType === 'deployments') {
        const { exportDeployments } = await import('@/lib/export-excel')
        exportDeployments(deployments, `${fileBase}_투입기록.xlsx`)
      } else if (exportType === 'daily') {
        const { exportDailySummary } = await import('@/lib/export-excel')
        exportDailySummary(dailySummary, `${fileBase}_일별집계.xlsx`)
      } else {
        const { exportCompanySummary } = await import('@/lib/export-excel')
        exportCompanySummary(companySummary, `${fileBase}_업체별집계.xlsx`)
      }

      toast.success('엑셀 파일이 다운로드되었습니다.')
      setOpen(false)
    } catch {
      toast.error('내보내기에 실패했습니다. 다시 시도해 주세요.')
    } finally {
      setIsExporting(false)
    }
  }, [exportType, selectedSiteId, sites, getEffectiveDates])

  const { startDate, endDate } = getEffectiveDates()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Download className="h-4 w-4" />
          엑셀 내보내기
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>엑셀 내보내기</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* 내보내기 유형 */}
          <div className="space-y-1.5">
            <Label>내보내기 유형</Label>
            <Select
              value={exportType}
              onValueChange={(v) => setExportType(v as ExportType)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EXPORT_TYPE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    <div>
                      <div className="font-medium">{opt.label}</div>
                      <div className="text-xs text-muted-foreground">{opt.desc}</div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 현장 선택 */}
          <div className="space-y-1.5">
            <Label>현장</Label>
            <Select value={selectedSiteId} onValueChange={setSelectedSiteId}>
              <SelectTrigger>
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
          </div>

          {/* 기간 선택 */}
          <div className="space-y-1.5">
            <Label>기간</Label>
            <Select
              value={rangeKey}
              onValueChange={(v) => setRangeKey(v as DateRangeKey)}
            >
              <SelectTrigger>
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
          </div>

          {/* 커스텀 날짜 */}
          {rangeKey === 'custom' && (
            <div className="flex items-center gap-2">
              <Popover open={startPopOpen} onOpenChange={setStartPopOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="flex-1 gap-1">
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
                  <Button variant="outline" size="sm" className="flex-1 gap-1">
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

          {/* 기간 요약 */}
          <p className="text-xs text-muted-foreground">
            {format(startDate, 'yyyy년 M월 d일', { locale: ko })} ~{' '}
            {format(endDate, 'yyyy년 M월 d일', { locale: ko })} 데이터를 내보냅니다.
          </p>

          {/* 다운로드 버튼 */}
          <Button
            className="w-full gap-2"
            onClick={handleExport}
            disabled={isExporting}
          >
            {isExporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                생성 중...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                다운로드
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
