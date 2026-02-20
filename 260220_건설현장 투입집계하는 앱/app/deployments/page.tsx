'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { DeploymentList } from '@/components/deployments/deployment-list'
import { DeploymentFilterBar } from '@/components/deployments/deployment-filter'
// DeploymentFilter 인라인 정의 (worktree 타입 호환)
interface DeploymentFilter {
  siteId?: string
  companyId?: string
  tradeTypeId?: string
  workerTypeId?: string
  startDate?: string
  endDate?: string
}

export default function DeploymentsPage() {
  const [filter, setFilter] = useState<DeploymentFilter>({})
  const [refreshKey, setRefreshKey] = useState(0)

  function handleFilterChange(newFilter: DeploymentFilter) {
    setFilter(newFilter)
  }

  return (
    <div className="space-y-5">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">투입 기록</h1>
          <p className="text-sm text-muted-foreground mt-1">
            현장별 인력 투입 현황을 조회하고 관리합니다.
          </p>
        </div>
        <Button asChild>
          <Link href="/deployments/new">투입 기록 등록</Link>
        </Button>
      </div>

      {/* 필터 바 */}
      <DeploymentFilterBar onChange={handleFilterChange} />

      {/* 목록 */}
      <DeploymentList
        filter={filter}
        refreshKey={refreshKey}
        key={refreshKey}
      />
    </div>
  )
}
