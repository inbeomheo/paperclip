'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
interface DeploymentUpdateInput {
  companyId?: string
  tradeTypeId?: string
  workerTypeId?: string
  headcount?: number
  memo?: string
}

// API 응답 타입 (독립 인터페이스)
interface DeploymentWithRelations {
  id: string
  date: string | Date
  siteId: string
  companyId: string
  tradeTypeId: string
  workerTypeId: string
  headcount: number
  memo?: string | null
  site: { id: string; name: string }
  company: { id: string; name: string }
  tradeType: { id: string; name: string }
  workerType: { id: string; name: string }
}

interface SiteCompanyItem {
  id: string
  companyId: string
  tradeTypeId: string
  company: { id: string; name: string }
  tradeType: { id: string; name: string }
}

interface WorkerTypeItem { id: string; name: string }

interface DeploymentEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  deployment: DeploymentWithRelations | null
  onSuccess: () => void
}

export function DeploymentEditDialog({
  open,
  onOpenChange,
  deployment,
  onSuccess,
}: DeploymentEditDialogProps) {
  const [siteCompanies, setSiteCompanies] = useState<SiteCompanyItem[]>([])
  const [workerTypes, setWorkerTypes] = useState<WorkerTypeItem[]>([])
  const [submitting, setSubmitting] = useState(false)

  const [form, setForm] = useState<DeploymentUpdateInput & { companyId: string }>({
    companyId: '',
    tradeTypeId: '',
    workerTypeId: '',
    headcount: 1,
    memo: '',
  })

  // dialog가 열릴 때마다 기존 데이터 pre-fill
  useEffect(() => {
    if (!deployment || !open) return

    setForm({
      companyId: deployment.companyId,
      tradeTypeId: deployment.tradeTypeId,
      workerTypeId: deployment.workerTypeId,
      headcount: deployment.headcount,
      memo: deployment.memo ?? '',
    })

    // 현장에 배정된 업체 목록 로드
    async function loadSiteCompanies() {
      try {
        const [scRes, wtRes] = await Promise.all([
          fetch(`/api/site-companies?siteId=${deployment!.siteId}`),
          fetch('/api/worker-types'),
        ])
        const scJson = await scRes.json()
        const wtJson = await wtRes.json()
        if (!scRes.ok) throw new Error(scJson.error ?? '업체 목록 로드 실패')
        if (!wtRes.ok) throw new Error(wtJson.error ?? '인력유형 로드 실패')
        setSiteCompanies(scJson.data)
        setWorkerTypes(wtJson.data)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : '데이터 로드 실패')
      }
    }
    loadSiteCompanies()
  }, [deployment, open])

  // 업체 변경 시 공종도 연동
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
    if (!deployment) return
    if (!form.headcount || form.headcount < 1) {
      toast.error('인원수는 1 이상이어야 합니다.')
      return
    }

    setSubmitting(true)
    try {
      const body: DeploymentUpdateInput = {
        companyId: form.companyId,
        tradeTypeId: form.tradeTypeId,
        workerTypeId: form.workerTypeId,
        headcount: Number(form.headcount),
        memo: form.memo?.trim() || undefined,
      }

      const res = await fetch(`/api/deployments/${deployment.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '수정 실패')

      toast.success('투입기록이 수정되었습니다.')
      onSuccess()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '수정 중 오류가 발생했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  // 업체 목록 (중복 제거)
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

  if (!deployment) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>투입기록 수정</DialogTitle>
        </DialogHeader>

        {/* 변경 불가 정보 표시 */}
        <div className="grid grid-cols-2 gap-3 p-3 bg-muted/40 rounded-md text-sm">
          <div>
            <span className="text-muted-foreground">현장:</span>{' '}
            <strong>{deployment.site.name}</strong>
          </div>
          <div>
            <span className="text-muted-foreground">날짜:</span>{' '}
            <strong>
              {new Date(deployment.date).toLocaleDateString('ko-KR')}
            </strong>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-1">
          {/* 업체 */}
          <div className="space-y-1">
            <Label>업체 *</Label>
            <Select value={form.companyId} onValueChange={handleCompanyChange}>
              <SelectTrigger>
                <SelectValue placeholder="업체를 선택하세요" />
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

          {/* 공종 */}
          <div className="space-y-1">
            <Label>공종 *</Label>
            <Select
              value={form.tradeTypeId}
              onValueChange={(v) => setForm((prev) => ({ ...prev, tradeTypeId: v }))}
              disabled={!form.companyId}
            >
              <SelectTrigger>
                <SelectValue placeholder="공종을 선택하세요" />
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

          {/* 인력유형 */}
          <div className="space-y-1">
            <Label>인력유형 *</Label>
            <Select
              value={form.workerTypeId}
              onValueChange={(v) => setForm((prev) => ({ ...prev, workerTypeId: v }))}
            >
              <SelectTrigger>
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

          {/* 인원수 */}
          <div className="space-y-1">
            <Label htmlFor="headcount-edit">인원수 *</Label>
            <Input
              id="headcount-edit"
              type="number"
              min={1}
              value={form.headcount}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, headcount: parseInt(e.target.value, 10) || 1 }))
              }
            />
          </div>

          {/* 메모 */}
          <div className="space-y-1">
            <Label htmlFor="memo-edit">메모</Label>
            <Textarea
              id="memo-edit"
              value={form.memo}
              onChange={(e) => setForm((prev) => ({ ...prev, memo: e.target.value }))}
              placeholder="메모를 입력하세요 (선택사항)"
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              취소
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? '저장 중...' : '저장'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
