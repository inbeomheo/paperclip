'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { CompanyFormDialog } from './company-form-dialog'
import type { Company } from '@/types'

export function CompanyList() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [loading, setLoading] = useState(true)
  const [editTarget, setEditTarget] = useState<Company | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  async function fetchCompanies() {
    try {
      const res = await fetch('/api/companies')
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '불러오기 실패')
      setCompanies(json.data)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '업체 목록을 불러올 수 없습니다.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCompanies()
  }, [])

  async function handleDelete(id: string) {
    if (!confirm('이 업체를 삭제하시겠습니까?')) return
    try {
      const res = await fetch(`/api/companies/${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '삭제 실패')
      toast.success('업체가 삭제되었습니다.')
      fetchCompanies()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '삭제 중 오류가 발생했습니다.')
    }
  }

  function handleEdit(company: Company) {
    setEditTarget(company)
    setDialogOpen(true)
  }

  function handleDialogClose() {
    setEditTarget(null)
    setDialogOpen(false)
  }

  if (loading) {
    return <p className="text-muted-foreground text-sm">불러오는 중...</p>
  }

  return (
    <>
      {companies.length === 0 ? (
        <p className="text-muted-foreground text-sm">등록된 업체가 없습니다.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>업체명</TableHead>
              <TableHead>대표자</TableHead>
              <TableHead>연락처</TableHead>
              <TableHead>메모</TableHead>
              <TableHead className="text-right">관리</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {companies.map((company) => (
              <TableRow key={company.id}>
                <TableCell className="font-medium">{company.name}</TableCell>
                <TableCell>{company.rep ?? '-'}</TableCell>
                <TableCell>{company.contact ?? '-'}</TableCell>
                <TableCell className="max-w-xs truncate">{company.memo ?? '-'}</TableCell>
                <TableCell className="text-right space-x-2">
                  <Button variant="outline" size="sm" onClick={() => handleEdit(company)}>
                    수정
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => handleDelete(company.id)}>
                    삭제
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <CompanyFormDialog
        open={dialogOpen}
        onOpenChange={handleDialogClose}
        company={editTarget}
        onSuccess={() => {
          handleDialogClose()
          fetchCompanies()
        }}
      />
    </>
  )
}
