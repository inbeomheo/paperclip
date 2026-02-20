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
import type { TradeType } from '@/types'

export function TradeTypeList() {
  const [tradeTypes, setTradeTypes] = useState<TradeType[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchTradeTypes() {
      try {
        const res = await fetch('/api/trade-types')
        const json = await res.json()
        if (!res.ok) throw new Error(json.error ?? '불러오기 실패')
        setTradeTypes(json.data)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : '공종 목록을 불러올 수 없습니다.')
      } finally {
        setLoading(false)
      }
    }
    fetchTradeTypes()
  }, [])

  if (loading) {
    return <p className="text-muted-foreground text-sm">불러오는 중...</p>
  }

  if (tradeTypes.length === 0) {
    return <p className="text-muted-foreground text-sm">등록된 공종이 없습니다.</p>
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>#</TableHead>
          <TableHead>공종명</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tradeTypes.map((t, idx) => (
          <TableRow key={t.id}>
            <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
            <TableCell className="font-medium">{t.name}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
