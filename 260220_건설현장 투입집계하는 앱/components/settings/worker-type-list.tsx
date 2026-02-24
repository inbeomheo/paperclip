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
import type { WorkerType } from '@/types'

export function WorkerTypeList() {
  const [workerTypes, setWorkerTypes] = useState<WorkerType[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchWorkerTypes() {
      try {
        const res = await fetch('/api/worker-types')
        const json = await res.json()
        if (!res.ok) throw new Error(json.error ?? '불러오기 실패')
        setWorkerTypes(json.data)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : '인력유형 목록을 불러올 수 없습니다.')
      } finally {
        setLoading(false)
      }
    }
    fetchWorkerTypes()
  }, [])

  if (loading) {
    return <p className="text-muted-foreground text-sm">불러오는 중...</p>
  }

  if (workerTypes.length === 0) {
    return <p className="text-muted-foreground text-sm">등록된 인력유형이 없습니다.</p>
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>#</TableHead>
          <TableHead>인력유형명</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {workerTypes.map((w, idx) => (
          <TableRow key={w.id}>
            <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
            <TableCell className="font-medium">{w.name}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
