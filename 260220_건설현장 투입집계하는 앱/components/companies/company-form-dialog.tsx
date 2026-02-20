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
import type { Company, CompanyCreateInput } from '@/types'

interface CompanyFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  company?: Company | null
  onSuccess: () => void
}

export function CompanyFormDialog({ open, onOpenChange, company, onSuccess }: CompanyFormDialogProps) {
  const isEdit = !!company

  const [form, setForm] = useState<CompanyCreateInput>({
    name: '',
    rep: '',
    contact: '',
    memo: '',
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (company) {
      setForm({
        name: company.name,
        rep: company.rep ?? '',
        contact: company.contact ?? '',
        memo: company.memo ?? '',
      })
    } else {
      setForm({ name: '', rep: '', contact: '', memo: '' })
    }
  }, [company, open])

  function handleChange(field: keyof CompanyCreateInput, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) {
      toast.error('업체명을 입력하세요.')
      return
    }

    setSubmitting(true)
    try {
      const body: CompanyCreateInput = {
        name: form.name.trim(),
        rep: form.rep?.trim() || undefined,
        contact: form.contact?.trim() || undefined,
        memo: form.memo?.trim() || undefined,
      }

      const url = isEdit ? `/api/companies/${company.id}` : '/api/companies'
      const method = isEdit ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '저장 실패')

      toast.success(isEdit ? '업체가 수정되었습니다.' : '업체가 추가되었습니다.')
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
          <DialogTitle>{isEdit ? '업체 수정' : '업체 추가'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1">
            <Label htmlFor="companyName">업체명 *</Label>
            <Input
              id="companyName"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="업체명을 입력하세요"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="rep">대표자</Label>
            <Input
              id="rep"
              value={form.rep}
              onChange={(e) => handleChange('rep', e.target.value)}
              placeholder="대표자명을 입력하세요"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="contact">연락처</Label>
            <Input
              id="contact"
              value={form.contact}
              onChange={(e) => handleChange('contact', e.target.value)}
              placeholder="연락처를 입력하세요"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="companyMemo">메모</Label>
            <Textarea
              id="companyMemo"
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
