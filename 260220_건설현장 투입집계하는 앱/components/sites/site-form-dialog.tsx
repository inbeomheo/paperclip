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
import type { Site, SiteCreateInput } from '@/types'

interface SiteFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  site?: Site | null
  onSuccess: () => void
}

export function SiteFormDialog({ open, onOpenChange, site, onSuccess }: SiteFormDialogProps) {
  const isEdit = !!site

  const [form, setForm] = useState<SiteCreateInput>({
    name: '',
    location: '',
    startDate: '',
    endDate: '',
    memo: '',
  })
  const [submitting, setSubmitting] = useState(false)

  // site가 바뀌면 폼 초기화
  useEffect(() => {
    if (site) {
      setForm({
        name: site.name,
        location: site.location ?? '',
        startDate: site.startDate ? site.startDate.toString().slice(0, 10) : '',
        endDate: site.endDate ? site.endDate.toString().slice(0, 10) : '',
        memo: site.memo ?? '',
      })
    } else {
      setForm({ name: '', location: '', startDate: '', endDate: '', memo: '' })
    }
  }, [site, open])

  function handleChange(field: keyof SiteCreateInput, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) {
      toast.error('현장명을 입력하세요.')
      return
    }

    setSubmitting(true)
    try {
      const body: SiteCreateInput = {
        name: form.name.trim(),
        location: form.location?.trim() || undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        memo: form.memo?.trim() || undefined,
      }

      const url = isEdit ? `/api/sites/${site.id}` : '/api/sites'
      const method = isEdit ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '저장 실패')

      toast.success(isEdit ? '현장이 수정되었습니다.' : '현장이 추가되었습니다.')
      onSuccess()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '저장 중 오류가 발생했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? '현장 수정' : '현장 추가'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1">
            <Label htmlFor="name">현장명 *</Label>
            <Input
              id="name"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="현장명을 입력하세요"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="location">위치</Label>
            <Input
              id="location"
              value={form.location}
              onChange={(e) => handleChange('location', e.target.value)}
              placeholder="위치를 입력하세요"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="startDate">시작일</Label>
              <Input
                id="startDate"
                type="date"
                value={form.startDate}
                onChange={(e) => handleChange('startDate', e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="endDate">종료일</Label>
              <Input
                id="endDate"
                type="date"
                value={form.endDate}
                onChange={(e) => handleChange('endDate', e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="memo">메모</Label>
            <Textarea
              id="memo"
              value={form.memo}
              onChange={(e) => handleChange('memo', e.target.value)}
              placeholder="메모를 입력하세요"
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
