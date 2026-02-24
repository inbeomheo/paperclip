'use client'

import { use } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { SiteDetail } from '@/components/sites/site-detail'

interface SiteDetailPageProps {
  params: Promise<{ id: string }>
}

export default function SiteDetailPage({ params }: SiteDetailPageProps) {
  const { id } = use(params)

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/sites">
          <Button variant="outline" size="sm">
            ← 목록으로
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">현장 상세</h1>
      </div>

      <SiteDetail siteId={id} />
    </div>
  )
}
