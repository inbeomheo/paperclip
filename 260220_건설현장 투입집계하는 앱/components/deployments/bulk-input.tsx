'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
// 인라인 타입 정의
interface DeploymentCreateInput {
  date: string
  siteId: string
  companyId: string
  tradeTypeId: string
  workerTypeId: string
  headcount: number
  memo?: string
}

// API 응답 타입 (독립 인터페이스)
interface SiteItem { id: string; name: string }
interface WorkerTypeItem { id: string; name: string }
interface SiteCompanyItem {
  id: string
  companyId: string
  tradeTypeId: string
  company: { id: string; name: string }
  tradeType: { id: string; name: string }
}

// 일괄 입력 행 상태
interface BulkRow {
  key: string           // "companyId-tradeTypeId" unique key
  companyId: string
  companyName: string
  tradeTypeId: string
  tradeTypeName: string
  workerTypeId: string
  headcount: string     // 빈 문자열 허용 (입력 중 상태)
  alreadySaved: boolean // 이미 저장된 레코드 여부
  savedHeadcount?: number
}

interface BulkInputProps {
  onSuccess?: () => void
}

export function BulkInput({ onSuccess }: BulkInputProps) {
  const [sites, setSites] = useState<SiteItem[]>([])
  const [workerTypes, setWorkerTypes] = useState<WorkerTypeItem[]>([])
  const [selectedSiteId, setSelectedSiteId] = useState('')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10))
  const [rows, setRows] = useState<BulkRow[]>([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // 초기 데이터 로드
  useEffect(() => {
    async function init() {
      try {
        const [sitesRes, wtRes] = await Promise.all([
          fetch('/api/sites'),
          fetch('/api/worker-types'),
        ])
        const sitesJson = await sitesRes.json()
        const wtJson = await wtRes.json()
        if (!sitesRes.ok) throw new Error(sitesJson.error ?? '현장 로드 실패')
        if (!wtRes.ok) throw new Error(wtJson.error ?? '인력유형 로드 실패')
        setSites(sitesJson.data)
        setWorkerTypes(wtJson.data)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : '초기 데이터 로드 실패')
      }
    }
    init()
  }, [])

  // 현장 + 날짜 변경 시 배정 업체 그리드 로드
  async function loadRows(siteId: string, date: string) {
    if (!siteId || !date) {
      setRows([])
      return
    }

    setLoading(true)
    try {
      // 1. 현장에 배정된 업체/공종 조합 가져오기
      const scRes = await fetch(`/api/site-companies?siteId=${siteId}`)
      const scJson = await scRes.json()
      if (!scRes.ok) throw new Error(scJson.error ?? '업체 목록 로드 실패')
      const siteCompanies: SiteCompanyItem[] = scJson.data

      // 2. 해당 날짜에 이미 저장된 투입기록 가져오기
      const params = new URLSearchParams({ siteId, startDate: date, endDate: date })
      const depRes = await fetch(`/api/deployments?${params}`)
      const depJson = await depRes.json()
      if (!depRes.ok) throw new Error(depJson.error ?? '기존 기록 로드 실패')

      // 기존 기록을 "companyId-tradeTypeId" 맵으로 인덱싱
      type ExistingRecord = { companyId: string; tradeTypeId: string; headcount: number }
      const existingMap = new Map<string, ExistingRecord>()
      for (const dep of depJson.data as ExistingRecord[]) {
        existingMap.set(`${dep.companyId}-${dep.tradeTypeId}`, dep)
      }

      // 3. 기본 인력유형 (첫 번째)
      const defaultWorkerTypeId = workerTypes[0]?.id ?? ''

      // 4. 행 생성
      const newRows: BulkRow[] = siteCompanies.map((sc) => {
        const key = `${sc.companyId}-${sc.tradeTypeId}`
        const existing = existingMap.get(key)
        return {
          key,
          companyId: sc.companyId,
          companyName: sc.company.name,
          tradeTypeId: sc.tradeTypeId,
          tradeTypeName: sc.tradeType.name,
          workerTypeId: defaultWorkerTypeId,
          headcount: existing ? String(existing.headcount) : '',
          alreadySaved: !!existing,
          savedHeadcount: existing?.headcount,
        }
      })

      setRows(newRows)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '데이터 로드 실패')
    } finally {
      setLoading(false)
    }
  }

  function handleSiteChange(siteId: string) {
    setSelectedSiteId(siteId)
    loadRows(siteId, selectedDate)
  }

  function handleDateChange(date: string) {
    setSelectedDate(date)
    loadRows(selectedSiteId, date)
  }

  function updateRow(key: string, field: keyof BulkRow, value: string) {
    setRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, [field]: value } : row))
    )
  }

  async function handleSubmit() {
    // 인원수가 입력된 행만 (이미 저장된 행 중 변경된 것 제외하고 새로 입력된 것)
    const toSave = rows.filter((row) => {
      if (row.alreadySaved) return false  // 이미 저장된 것은 건너뜀
      const n = parseInt(row.headcount, 10)
      return !isNaN(n) && n >= 1 && row.workerTypeId
    })

    if (toSave.length === 0) {
      toast.error('저장할 투입기록이 없습니다. 인원수를 입력하세요.')
      return
    }

    setSubmitting(true)
    let successCount = 0
    let errorCount = 0

    for (const row of toSave) {
      try {
        const body: DeploymentCreateInput = {
          date: selectedDate,
          siteId: selectedSiteId,
          companyId: row.companyId,
          tradeTypeId: row.tradeTypeId,
          workerTypeId: row.workerTypeId,
          headcount: parseInt(row.headcount, 10),
        }
        const res = await fetch('/api/deployments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (!res.ok) {
          const json = await res.json()
          throw new Error(json.error ?? '저장 실패')
        }
        successCount++
      } catch (e) {
        errorCount++
        console.error(`${row.companyName} 저장 실패:`, e)
      }
    }

    setSubmitting(false)

    if (successCount > 0) {
      toast.success(`${successCount}건 저장되었습니다.`)
      onSuccess?.()
      // 저장 완료 후 그리드 새로고침
      await loadRows(selectedSiteId, selectedDate)
    }
    if (errorCount > 0) {
      toast.error(`${errorCount}건 저장에 실패했습니다.`)
    }
  }

  // 입력 가능한 행 수 (미저장)
  const inputtableRows = rows.filter((r) => !r.alreadySaved)
  const filledRows = inputtableRows.filter((r) => {
    const n = parseInt(r.headcount, 10)
    return !isNaN(n) && n >= 1
  })

  return (
    <div className="space-y-5">
      {/* 현장 + 날짜 선택 */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>현장 *</Label>
          <Select value={selectedSiteId} onValueChange={handleSiteChange}>
            <SelectTrigger>
              <SelectValue placeholder="현장을 선택하세요" />
            </SelectTrigger>
            <SelectContent>
              {sites.map((site) => (
                <SelectItem key={site.id} value={site.id}>
                  {site.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>날짜 *</Label>
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => handleDateChange(e.target.value)}
          />
        </div>
      </div>

      {/* 그리드 */}
      {selectedSiteId && selectedDate && (
        <>
          {loading ? (
            <p className="text-sm text-muted-foreground py-4">업체 목록 불러오는 중...</p>
          ) : rows.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              이 현장에 배정된 업체가 없습니다.
            </div>
          ) : (
            <>
              {/* 범례 */}
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-muted inline-block" />
                  이미 저장된 기록 (수정 불가)
                </span>
                <span>빈 칸: 투입 없음</span>
              </div>

              {/* 입력 그리드 */}
              <div className="border rounded-lg overflow-hidden">
                {/* 헤더 */}
                <div className="grid grid-cols-[1fr_1fr_1fr_80px] bg-muted/50 text-xs font-medium text-muted-foreground px-4 py-2 gap-3">
                  <span>업체명</span>
                  <span>공종</span>
                  <span>인력유형</span>
                  <span className="text-right">인원수</span>
                </div>

                {/* 행 목록 */}
                <div className="divide-y">
                  {rows.map((row) => (
                    <div
                      key={row.key}
                      className={`grid grid-cols-[1fr_1fr_1fr_80px] px-4 py-2 gap-3 items-center ${
                        row.alreadySaved ? 'bg-muted/30' : ''
                      }`}
                    >
                      {/* 업체명 */}
                      <span className="text-sm font-medium">
                        {row.companyName}
                        {row.alreadySaved && (
                          <Badge variant="secondary" className="ml-2 text-xs">
                            저장됨
                          </Badge>
                        )}
                      </span>

                      {/* 공종 */}
                      <span className="text-sm text-muted-foreground">{row.tradeTypeName}</span>

                      {/* 인력유형 선택 */}
                      {row.alreadySaved ? (
                        <span className="text-sm text-muted-foreground">-</span>
                      ) : (
                        <Select
                          value={row.workerTypeId}
                          onValueChange={(v) => updateRow(row.key, 'workerTypeId', v)}
                        >
                          <SelectTrigger className="h-7 text-xs">
                            <SelectValue placeholder="선택" />
                          </SelectTrigger>
                          <SelectContent>
                            {workerTypes.map((wt) => (
                              <SelectItem key={wt.id} value={wt.id} className="text-xs">
                                {wt.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}

                      {/* 인원수 */}
                      {row.alreadySaved ? (
                        <span className="text-sm text-right font-semibold text-muted-foreground">
                          {row.savedHeadcount}명
                        </span>
                      ) : (
                        <Input
                          type="number"
                          min={1}
                          placeholder="0"
                          className="h-7 text-sm text-right"
                          value={row.headcount}
                          onChange={(e) => updateRow(row.key, 'headcount', e.target.value)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* 저장 버튼 */}
              <div className="flex items-center justify-between pt-2">
                <span className="text-sm text-muted-foreground">
                  {filledRows.length > 0
                    ? `${filledRows.length}건 입력됨`
                    : '인원수를 입력하세요'}
                </span>
                <Button
                  onClick={handleSubmit}
                  disabled={submitting || filledRows.length === 0}
                >
                  {submitting ? '저장 중...' : `${filledRows.length}건 일괄 저장`}
                </Button>
              </div>
            </>
          )}
        </>
      )}

      {!selectedSiteId && (
        <div className="text-center py-12 text-muted-foreground text-sm border-2 border-dashed rounded-lg">
          현장과 날짜를 선택하면 배정된 업체 목록이 표시됩니다.
        </div>
      )}
    </div>
  )
}
