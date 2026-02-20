'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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

interface DeploymentFormProps {
  onSuccess?: () => void
}

// API 응답 타입 (inline 정의)
interface SiteItem { id: string; name: string }
interface WorkerTypeItem { id: string; name: string }
interface SiteCompanyItem {
  id: string
  companyId: string
  tradeTypeId: string
  company: { id: string; name: string }
  tradeType: { id: string; name: string }
}

export function DeploymentForm({ onSuccess }: DeploymentFormProps) {
  const [sites, setSites] = useState<SiteItem[]>([])
  const [siteCompanies, setSiteCompanies] = useState<SiteCompanyItem[]>([])
  const [workerTypes, setWorkerTypes] = useState<WorkerTypeItem[]>([])
  const [loadingSites, setLoadingSites] = useState(true)
  const [loadingCompanies, setLoadingCompanies] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const today = new Date().toISOString().slice(0, 10)

  const [form, setForm] = useState<DeploymentCreateInput>({
    date: today,
    siteId: '',
    companyId: '',
    tradeTypeId: '',
    workerTypeId: '',
    headcount: 1,
    memo: '',
  })

  // 현장 목록 + 인력유형 초기 로드
  useEffect(() => {
    async function init() {
      try {
        const [sitesRes, workerTypesRes] = await Promise.all([
          fetch('/api/sites'),
          fetch('/api/worker-types'),
        ])
        const sitesJson = await sitesRes.json()
        const workerTypesJson = await workerTypesRes.json()
        if (!sitesRes.ok) throw new Error(sitesJson.error ?? '현장 목록 로드 실패')
        if (!workerTypesRes.ok) throw new Error(workerTypesJson.error ?? '인력유형 로드 실패')
        setSites(sitesJson.data)
        setWorkerTypes(workerTypesJson.data)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : '초기 데이터 로드 실패')
      } finally {
        setLoadingSites(false)
      }
    }
    init()
  }, [])

  // 현장 선택 시 해당 현장의 배정 업체 로드
  async function handleSiteChange(siteId: string) {
    setForm((prev) => ({
      ...prev,
      siteId,
      companyId: '',
      tradeTypeId: '',
    }))
    setSiteCompanies([])

    if (!siteId) return

    setLoadingCompanies(true)
    try {
      const res = await fetch(`/api/site-companies?siteId=${siteId}`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '업체 목록 로드 실패')
      setSiteCompanies(json.data)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '업체 목록을 불러올 수 없습니다.')
    } finally {
      setLoadingCompanies(false)
    }
  }

  // 업체 선택 시 해당 업체의 공종 자동 설정
  function handleCompanyChange(companyId: string) {
    const sc = siteCompanies.find((sc) => sc.companyId === companyId)
    setForm((prev) => ({
      ...prev,
      companyId,
      tradeTypeId: sc?.tradeTypeId ?? '',
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!form.siteId) { toast.error('현장을 선택하세요.'); return }
    if (!form.companyId) { toast.error('업체를 선택하세요.'); return }
    if (!form.tradeTypeId) { toast.error('공종을 선택하세요.'); return }
    if (!form.workerTypeId) { toast.error('인력유형을 선택하세요.'); return }
    if (!form.date) { toast.error('날짜를 입력하세요.'); return }
    if (!form.headcount || form.headcount < 1) { toast.error('인원수는 1 이상이어야 합니다.'); return }

    setSubmitting(true)
    try {
      const body: DeploymentCreateInput = {
        date: form.date,
        siteId: form.siteId,
        companyId: form.companyId,
        tradeTypeId: form.tradeTypeId,
        workerTypeId: form.workerTypeId,
        headcount: Number(form.headcount),
        memo: form.memo?.trim() || undefined,
      }

      const res = await fetch('/api/deployments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '저장 실패')

      toast.success('투입기록이 저장되었습니다.')

      // 폼 초기화 (현장/날짜 유지, 업체/인원 초기화)
      setForm((prev) => ({
        ...prev,
        companyId: '',
        tradeTypeId: '',
        workerTypeId: '',
        headcount: 1,
        memo: '',
      }))

      onSuccess?.()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '저장 중 오류가 발생했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  // 현장 선택된 업체 목록 (중복 제거: companyId 기준)
  const uniqueCompanies = siteCompanies.reduce<{ companyId: string; companyName: string }[]>(
    (acc, sc) => {
      if (!acc.find((c) => c.companyId === sc.companyId)) {
        acc.push({ companyId: sc.companyId, companyName: sc.company.name })
      }
      return acc
    },
    []
  )

  // 현재 선택된 업체의 공종 목록
  const selectedCompanySiteCompanies = siteCompanies.filter(
    (sc) => sc.companyId === form.companyId
  )

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* 현장 선택 */}
      <div className="space-y-1">
        <Label htmlFor="site">현장 *</Label>
        <Select
          value={form.siteId}
          onValueChange={handleSiteChange}
          disabled={loadingSites}
        >
          <SelectTrigger id="site">
            <SelectValue placeholder={loadingSites ? '불러오는 중...' : '현장을 선택하세요'} />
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

      {/* 업체 선택 (현장 선택 후 활성화) */}
      <div className="space-y-1">
        <Label htmlFor="company">업체 *</Label>
        <Select
          value={form.companyId}
          onValueChange={handleCompanyChange}
          disabled={!form.siteId || loadingCompanies}
        >
          <SelectTrigger id="company">
            <SelectValue
              placeholder={
                !form.siteId
                  ? '현장을 먼저 선택하세요'
                  : loadingCompanies
                  ? '불러오는 중...'
                  : uniqueCompanies.length === 0
                  ? '배정된 업체 없음'
                  : '업체를 선택하세요'
              }
            />
          </SelectTrigger>
          <SelectContent>
            {uniqueCompanies.map((c) => (
              <SelectItem key={c.companyId} value={c.companyId}>
                {c.companyName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 공종 선택 */}
      <div className="space-y-1">
        <Label htmlFor="tradeType">공종 *</Label>
        <Select
          value={form.tradeTypeId}
          onValueChange={(v) => setForm((prev) => ({ ...prev, tradeTypeId: v }))}
          disabled={!form.companyId}
        >
          <SelectTrigger id="tradeType">
            <SelectValue
              placeholder={!form.companyId ? '업체를 먼저 선택하세요' : '공종을 선택하세요'}
            />
          </SelectTrigger>
          <SelectContent>
            {selectedCompanySiteCompanies.map((sc) => (
              <SelectItem key={sc.tradeTypeId} value={sc.tradeTypeId}>
                {sc.tradeType.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 인력유형 선택 */}
      <div className="space-y-1">
        <Label htmlFor="workerType">인력유형 *</Label>
        <Select
          value={form.workerTypeId}
          onValueChange={(v) => setForm((prev) => ({ ...prev, workerTypeId: v }))}
        >
          <SelectTrigger id="workerType">
            <SelectValue placeholder="인력유형을 선택하세요" />
          </SelectTrigger>
          <SelectContent>
            {workerTypes.map((wt) => (
              <SelectItem key={wt.id} value={wt.id}>
                {wt.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 날짜 + 인원수 */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="date">날짜 *</Label>
          <Input
            id="date"
            type="date"
            value={form.date}
            onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="headcount">인원수 *</Label>
          <Input
            id="headcount"
            type="number"
            min={1}
            value={form.headcount}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, headcount: parseInt(e.target.value, 10) || 1 }))
            }
          />
        </div>
      </div>

      {/* 메모 */}
      <div className="space-y-1">
        <Label htmlFor="memo">메모</Label>
        <Textarea
          id="memo"
          value={form.memo}
          onChange={(e) => setForm((prev) => ({ ...prev, memo: e.target.value }))}
          placeholder="메모를 입력하세요 (선택사항)"
          rows={3}
        />
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" disabled={submitting}>
          {submitting ? '저장 중...' : '저장'}
        </Button>
      </div>
    </form>
  )
}
