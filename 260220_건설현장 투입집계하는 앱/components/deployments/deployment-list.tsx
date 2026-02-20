'use client'

import { useState, useEffect, useCallback } from 'react'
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
import { Badge } from '@/components/ui/badge'
import { DeploymentEditDialog } from './deployment-edit-dialog'
// 인라인 타입 정의
interface DeploymentFilter {
  siteId?: string
  companyId?: string
  tradeTypeId?: string
  workerTypeId?: string
  startDate?: string
  endDate?: string
}

// API 응답에서 include된 관계 포함 타입 (독립 인터페이스)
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

interface DeploymentListProps {
  filter: DeploymentFilter
  refreshKey?: number
}

export function DeploymentList({ filter, refreshKey }: DeploymentListProps) {
  const [deployments, setDeployments] = useState<DeploymentWithRelations[]>([])
  const [loading, setLoading] = useState(true)
  const [editTarget, setEditTarget] = useState<DeploymentWithRelations | null>(null)
  const [editDialogOpen, setEditDialogOpen] = useState(false)

  const fetchDeployments = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filter.siteId) params.set('siteId', filter.siteId)
      if (filter.companyId) params.set('companyId', filter.companyId)
      if (filter.tradeTypeId) params.set('tradeTypeId', filter.tradeTypeId)
      if (filter.workerTypeId) params.set('workerTypeId', filter.workerTypeId)
      if (filter.startDate) params.set('startDate', filter.startDate)
      if (filter.endDate) params.set('endDate', filter.endDate)

      const res = await fetch(`/api/deployments?${params.toString()}`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '목록 로드 실패')
      setDeployments(json.data)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '투입기록을 불러올 수 없습니다.')
    } finally {
      setLoading(false)
    }
  }, [filter, refreshKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchDeployments()
  }, [fetchDeployments])

  async function handleDelete(id: string) {
    if (!confirm('이 투입기록을 삭제하시겠습니까?')) return
    try {
      const res = await fetch(`/api/deployments/${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '삭제 실패')
      toast.success('투입기록이 삭제되었습니다.')
      fetchDeployments()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '삭제 중 오류가 발생했습니다.')
    }
  }

  function handleEdit(deployment: DeploymentWithRelations) {
    setEditTarget(deployment)
    setEditDialogOpen(true)
  }

  function formatDate(dateVal: Date | string) {
    return new Date(dateVal).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
  }

  // 총 인원수 합계
  const totalHeadcount = deployments.reduce((sum, d) => sum + d.headcount, 0)

  if (loading) {
    return <p className="text-muted-foreground text-sm py-4">불러오는 중...</p>
  }

  if (deployments.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-sm">조건에 맞는 투입기록이 없습니다.</p>
      </div>
    )
  }

  return (
    <>
      {/* 합계 표시 */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-muted-foreground">
          총 <strong>{deployments.length}</strong>건
        </span>
        <Badge variant="secondary" className="text-sm">
          총 투입인원: <strong className="ml-1">{totalHeadcount.toLocaleString()}명</strong>
        </Badge>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>날짜</TableHead>
            <TableHead>현장</TableHead>
            <TableHead>업체</TableHead>
            <TableHead>공종</TableHead>
            <TableHead>인력유형</TableHead>
            <TableHead className="text-right">인원수</TableHead>
            <TableHead>메모</TableHead>
            <TableHead className="text-right">관리</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {deployments.map((d) => (
            <TableRow key={d.id}>
              <TableCell className="whitespace-nowrap">{formatDate(d.date)}</TableCell>
              <TableCell className="font-medium">{d.site.name}</TableCell>
              <TableCell>{d.company.name}</TableCell>
              <TableCell>
                <Badge variant="outline" className="text-xs">
                  {d.tradeType.name}
                </Badge>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">{d.workerType.name}</TableCell>
              <TableCell className="text-right font-semibold">{d.headcount}명</TableCell>
              <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                {d.memo ?? '-'}
              </TableCell>
              <TableCell className="text-right space-x-2 whitespace-nowrap">
                <Button variant="outline" size="sm" onClick={() => handleEdit(d)}>
                  수정
                </Button>
                <Button variant="destructive" size="sm" onClick={() => handleDelete(d.id)}>
                  삭제
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <DeploymentEditDialog
        open={editDialogOpen}
        onOpenChange={(open) => {
          setEditDialogOpen(open)
          if (!open) setEditTarget(null)
        }}
        deployment={editTarget}
        onSuccess={() => {
          setEditDialogOpen(false)
          setEditTarget(null)
          fetchDeployments()
        }}
      />
    </>
  )
}
