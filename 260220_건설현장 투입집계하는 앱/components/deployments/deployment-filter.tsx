'use client'

import { useState, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
// 인라인 타입 정의
interface SiteItem { id: string; name: string }
interface DeploymentFilter {
  siteId?: string
  companyId?: string
  tradeTypeId?: string
  workerTypeId?: string
  startDate?: string
  endDate?: string
}

interface DeploymentFilterProps {
  onChange: (filter: DeploymentFilter) => void
}

export function DeploymentFilterBar({ onChange }: DeploymentFilterProps) {
  const [sites, setSites] = useState<SiteItem[]>([])
  const [filter, setFilter] = useState<DeploymentFilter>({
    siteId: '',
    startDate: '',
    endDate: '',
  })

  useEffect(() => {
    async function fetchSites() {
      try {
        const res = await fetch('/api/sites')
        const json = await res.json()
        if (!res.ok) throw new Error(json.error ?? '현장 목록 로드 실패')
        setSites(json.data)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : '현장 목록을 불러올 수 없습니다.')
      }
    }
    fetchSites()
  }, [])

  function handleChange(field: keyof DeploymentFilter, value: string) {
    const updated = { ...filter, [field]: value || undefined }
    setFilter(updated)
    onChange(updated)
  }

  function handleReset() {
    const cleared: DeploymentFilter = { siteId: '', startDate: '', endDate: '' }
    setFilter(cleared)
    onChange({})
  }

  const hasFilter = filter.siteId || filter.startDate || filter.endDate

  return (
    <div className="flex flex-wrap items-end gap-3 p-4 bg-muted/40 rounded-lg">
      {/* 현장 필터 */}
      <div className="space-y-1 min-w-[180px]">
        <Label className="text-xs text-muted-foreground">현장</Label>
        <Select
          value={filter.siteId ?? ''}
          onValueChange={(v) => handleChange('siteId', v === '_all' ? '' : v)}
        >
          <SelectTrigger className="h-8 text-sm">
            <SelectValue placeholder="전체 현장" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">전체 현장</SelectItem>
            {sites.map((site) => (
              <SelectItem key={site.id} value={site.id}>
                {site.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 시작일 */}
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">시작일</Label>
        <Input
          type="date"
          className="h-8 text-sm w-36"
          value={filter.startDate ?? ''}
          onChange={(e) => handleChange('startDate', e.target.value)}
        />
      </div>

      {/* 종료일 */}
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">종료일</Label>
        <Input
          type="date"
          className="h-8 text-sm w-36"
          value={filter.endDate ?? ''}
          onChange={(e) => handleChange('endDate', e.target.value)}
        />
      </div>

      {/* 초기화 버튼 */}
      {hasFilter && (
        <Button variant="ghost" size="sm" className="h-8" onClick={handleReset}>
          초기화
        </Button>
      )}
    </div>
  )
}
