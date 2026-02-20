'use client'

import { Sidebar } from './sidebar'
import { Toaster } from '@/components/ui/sonner'

export function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-6">
        {children}
      </main>
      <Toaster />
    </div>
  )
}
