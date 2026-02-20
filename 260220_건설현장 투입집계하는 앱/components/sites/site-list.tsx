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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SiteFormDialog } from './site-form-dialog'
import type { Site } from '@/types'

export function SiteList() {
  const [sites, setSites] = useState<Site[]>([])
  const [loading, setLoading] = useState(true)
  const [editTarget, setEditTarget] = useState<Site | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  async function fetchSites() {
    try {
      const res = await fetch('/api/sites')
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '불러오기 실패')
      setSites(json.data)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '현장 목록을 불러올 수 없습니다.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSites()
  }, [])

  async function handleDelete(id: string) {
    if (!confirm('이 현장을 삭제하시겠습니까?')) return
    try {
      const res = await fetch(`/api/sites/${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '삭제 실패')
      toast.success('현장이 삭제되었습니다.')
      fetchSites()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '삭제 중 오류가 발생했습니다.')
    }
  }

  function handleEdit(site: Site) {
    setEditTarget(site)
    setDialogOpen(true)
  }

  function handleDialogClose() {
    setEditTarget(null)
    setDialogOpen(false)
  }

  function formatDate(dateStr: string | null | undefined) {
    if (!dateStr) return '-'
    return new Date(dateStr).toLocaleDateString('ko-KR')
  }

  if (loading) {
    return <p className="text-muted-foreground text-sm">불러오는 중...</p>
  }

  return (
    <>
      {sites.length === 0 ? (
        <p className="text-muted-foreground text-sm">등록된 현장이 없습니다.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>현장명</TableHead>
              <TableHead>위치</TableHead>
              <TableHead>시작일</TableHead>
              <TableHead>종료일</TableHead>
              <TableHead>상태</TableHead>
              <TableHead className="text-right">관리</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sites.map((site) => (
              <TableRow key={site.id}>
                <TableCell className="font-medium">{site.name}</TableCell>
                <TableCell>{site.location ?? '-'}</TableCell>
                <TableCell>{formatDate(site.startDate?.toString())}</TableCell>
                <TableCell>{formatDate(site.endDate?.toString())}</TableCell>
                <TableCell>
                  <Badge variant={site.isActive ? 'default' : 'secondary'}>
                    {site.isActive ? '진행중' : '완료'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right space-x-2">
                  <Button variant="outline" size="sm" onClick={() => handleEdit(site)}>
                    수정
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => handleDelete(site.id)}>
                    삭제
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <SiteFormDialog
        open={dialogOpen}
        onOpenChange={handleDialogClose}
        site={editTarget}
        onSuccess={() => {
          handleDialogClose()
          fetchSites()
        }}
      />
    </>
  )
}
