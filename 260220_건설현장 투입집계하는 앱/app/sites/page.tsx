'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { SiteList } from '@/components/sites/site-list'
import { SiteFormDialog } from '@/components/sites/site-form-dialog'

export default function SitesPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  function handleSuccess() {
    setDialogOpen(false)
    setRefreshKey((k) => k + 1)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">현장 관리</h1>
        <Button onClick={() => setDialogOpen(true)}>현장 추가</Button>
      </div>

      <SiteList key={refreshKey} />

      <SiteFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        site={null}
        onSuccess={handleSuccess}
      />
    </div>
  )
}
