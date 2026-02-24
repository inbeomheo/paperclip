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
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Company, TradeType } from '@/types'

interface AssignCompanyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  siteId: string
  onSuccess: () => void
}

export function AssignCompanyDialog({
  open,
  onOpenChange,
  siteId,
  onSuccess,
}: AssignCompanyDialogProps) {
  const [companies, setCompanies] = useState<Company[]>([])
  const [tradeTypes, setTradeTypes] = useState<TradeType[]>([])
  const [companyId, setCompanyId] = useState('')
  const [tradeTypeId, setTradeTypeId] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    async function fetchOptions() {
      try {
        const [compRes, tradeRes] = await Promise.all([
          fetch('/api/companies'),
          fetch('/api/trade-types'),
        ])
        const [compJson, tradeJson] = await Promise.all([compRes.json(), tradeRes.json()])
        if (compRes.ok) setCompanies(compJson.data)
        if (tradeRes.ok) setTradeTypes(tradeJson.data)
      } catch {
        toast.error('목록을 불러올 수 없습니다.')
      }
    }
    fetchOptions()
    setCompanyId('')
    setTradeTypeId('')
  }, [open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!companyId) {
      toast.error('업체를 선택하세요.')
      return
    }
    if (!tradeTypeId) {
      toast.error('공종을 선택하세요.')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/site-companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId, companyId, tradeTypeId }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '배정 실패')
      toast.success('업체가 배정되었습니다.')
      onSuccess()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '배정 중 오류가 발생했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>업체 배정</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1">
            <Label>업체 *</Label>
            <Select value={companyId} onValueChange={setCompanyId}>
              <SelectTrigger>
                <SelectValue placeholder="업체를 선택하세요" />
              </SelectTrigger>
              <SelectContent>
                {companies.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>공종 *</Label>
            <Select value={tradeTypeId} onValueChange={setTradeTypeId}>
              <SelectTrigger>
                <SelectValue placeholder="공종을 선택하세요" />
              </SelectTrigger>
              <SelectContent>
                {tradeTypes.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              취소
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? '저장 중...' : '배정'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
