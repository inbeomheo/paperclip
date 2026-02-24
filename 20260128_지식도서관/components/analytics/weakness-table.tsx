"use client"

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpDown } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { WeaknessBadge } from './weakness-badge'
import { CONCEPT_STATUS } from '@/lib/constants'
import type { ConceptWeakness, WeaknessGrade, ConceptStatus } from '@/types'

interface WeaknessTableProps {
  concepts: ConceptWeakness[]
  filterGrade?: WeaknessGrade | 'all'
}

export function WeaknessTable({ concepts, filterGrade = 'all' }: WeaknessTableProps) {
  const [sortField, setSortField] = useState<'score' | 'title'>('score')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const filtered = filterGrade === 'all'
    ? concepts
    : concepts.filter(c => c.weakness.grade === filterGrade)

  const sorted = [...filtered].sort((a, b) => {
    if (sortField === 'score') {
      return sortDir === 'desc'
        ? b.weakness.score - a.weakness.score
        : a.weakness.score - b.weakness.score
    }
    return sortDir === 'desc'
      ? b.concept.title.localeCompare(a.concept.title)
      : a.concept.title.localeCompare(b.concept.title)
  })

  const toggleSort = (field: 'score' | 'title') => {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  if (sorted.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        해당하는 개념이 없습니다.
      </div>
    )
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <Button variant="ghost" size="sm" onClick={() => toggleSort('title')}>
                제목 <ArrowUpDown className="ml-1 h-4 w-4" />
              </Button>
            </TableHead>
            <TableHead>
              <Button variant="ghost" size="sm" onClick={() => toggleSort('score')}>
                취약도 <ArrowUpDown className="ml-1 h-4 w-4" />
              </Button>
            </TableHead>
            <TableHead>상태</TableHead>
            <TableHead>도메인</TableHead>
            <TableHead className="text-right">복습 횟수</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map(c => (
            <TableRow key={c.conceptId}>
              <TableCell>
                <Link href={`/concepts/${c.conceptId}`} className="hover:underline font-medium">
                  {c.concept.title}
                </Link>
              </TableCell>
              <TableCell>
                <WeaknessBadge score={c.weakness.score} grade={c.weakness.grade} size="sm" />
              </TableCell>
              <TableCell>
                {CONCEPT_STATUS[c.concept.status as ConceptStatus]?.emoji || ''}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {c.concept.domain || '-'}
              </TableCell>
              <TableCell className="text-right">{c.totalReviews}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
