'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { CompanyList } from '@/components/companies/company-list'
import { CompanyFormDialog } from '@/components/companies/company-form-dialog'

export default function CompaniesPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  function handleSuccess() {
    setDialogOpen(false)
    setRefreshKey((k) => k + 1)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">업체 관리</h1>
        <Button onClick={() => setDialogOpen(true)}>업체 추가</Button>
      </div>

      <CompanyList key={refreshKey} />

      <CompanyFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        company={null}
        onSuccess={handleSuccess}
      />
    </div>
  )
}
