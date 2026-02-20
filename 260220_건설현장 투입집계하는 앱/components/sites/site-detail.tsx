'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { AssignCompanyDialog } from './assign-company-dialog'
import type { Site, SiteCompany, Company, TradeType } from '@/types'

// API에서 반환되는 SiteCompany with relations 타입
interface SiteCompanyWithRelations extends SiteCompany {
  company: Company
  tradeType: TradeType
}

interface SiteDetailProps {
  siteId: string
}

export function SiteDetail({ siteId }: SiteDetailProps) {
  const [site, setSite] = useState<Site | null>(null)
  const [siteCompanies, setSiteCompanies] = useState<SiteCompanyWithRelations[]>([])
  const [loading, setLoading] = useState(true)
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)

  async function fetchSite() {
    try {
      const res = await fetch(`/api/sites/${siteId}`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '불러오기 실패')
      setSite(json.data)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '현장 정보를 불러올 수 없습니다.')
    }
  }

  async function fetchSiteCompanies() {
    try {
      const res = await fetch(`/api/site-companies?siteId=${siteId}`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '불러오기 실패')
      setSiteCompanies(json.data)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '배정 업체 목록을 불러올 수 없습니다.')
    }
  }

  useEffect(() => {
    async function load() {
      setLoading(true)
      await Promise.all([fetchSite(), fetchSiteCompanies()])
      setLoading(false)
    }
    load()
  }, [siteId])

  async function handleRemoveCompany(id: string) {
    if (!confirm('이 업체 배정을 해제하시겠습니까?')) return
    try {
      const res = await fetch(`/api/site-companies/${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '삭제 실패')
      toast.success('업체 배정이 해제되었습니다.')
      fetchSiteCompanies()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '해제 중 오류가 발생했습니다.')
    }
  }

  function formatDate(dateStr: string | null | undefined) {
    if (!dateStr) return '-'
    return new Date(dateStr).toLocaleDateString('ko-KR')
  }

  if (loading) {
    return <p className="text-muted-foreground text-sm">불러오는 중...</p>
  }

  if (!site) {
    return <p className="text-muted-foreground text-sm">현장 정보를 찾을 수 없습니다.</p>
  }

  return (
    <div className="space-y-6">
      {/* 기본 정보 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">기본 정보</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">현장명</p>
              <p className="font-medium">{site.name}</p>
            </div>
            <div>
              <p className="text-muted-foreground">상태</p>
              <Badge variant={site.isActive ? 'default' : 'secondary'}>
                {site.isActive ? '진행중' : '완료'}
              </Badge>
            </div>
            <div>
              <p className="text-muted-foreground">위치</p>
              <p>{site.location ?? '-'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">기간</p>
              <p>
                {formatDate(site.startDate?.toString())} ~ {formatDate(site.endDate?.toString())}
              </p>
            </div>
            {site.memo && (
              <div className="col-span-2">
                <p className="text-muted-foreground">메모</p>
                <p>{site.memo}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 배정 업체 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">배정 업체</CardTitle>
            <Button size="sm" onClick={() => setAssignDialogOpen(true)}>
              업체 배정
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Separator className="mb-4" />
          {siteCompanies.length === 0 ? (
            <p className="text-muted-foreground text-sm">배정된 업체가 없습니다.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>업체명</TableHead>
                  <TableHead>공종</TableHead>
                  <TableHead>연락처</TableHead>
                  <TableHead className="text-right">관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {siteCompanies.map((sc) => (
                  <TableRow key={sc.id}>
                    <TableCell className="font-medium">{sc.company.name}</TableCell>
                    <TableCell>{sc.tradeType.name}</TableCell>
                    <TableCell>{sc.company.contact ?? '-'}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleRemoveCompany(sc.id)}
                      >
                        해제
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AssignCompanyDialog
        open={assignDialogOpen}
        onOpenChange={setAssignDialogOpen}
        siteId={siteId}
        onSuccess={() => {
          setAssignDialogOpen(false)
          fetchSiteCompanies()
        }}
      />
    </div>
  )
}
