'use client'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TradeTypeList } from '@/components/settings/trade-type-list'
import { WorkerTypeList } from '@/components/settings/worker-type-list'

export default function SettingsPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">설정</h1>
        <p className="text-muted-foreground text-sm mt-1">
          공종 및 인력유형은 시스템에 사전 정의된 목록입니다.
        </p>
      </div>

      <Tabs defaultValue="trade-types">
        <TabsList>
          <TabsTrigger value="trade-types">공종</TabsTrigger>
          <TabsTrigger value="worker-types">인력유형</TabsTrigger>
        </TabsList>

        <TabsContent value="trade-types" className="mt-4">
          <TradeTypeList />
        </TabsContent>

        <TabsContent value="worker-types" className="mt-4">
          <WorkerTypeList />
        </TabsContent>
      </Tabs>
    </div>
  )
}
