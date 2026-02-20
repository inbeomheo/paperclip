'use client'

import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DeploymentForm } from '@/components/deployments/deployment-form'
import { BulkInput } from '@/components/deployments/bulk-input'

export default function DeploymentNewPage() {
  const router = useRouter()

  function handleSuccess() {
    // 저장 후 목록 페이지로 이동 (개별 입력의 경우)
    router.push('/deployments')
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* 헤더 */}
      <div>
        <h1 className="text-2xl font-bold">투입 기록 등록</h1>
        <p className="text-sm text-muted-foreground mt-1">
          개별 입력 또는 일괄 입력으로 투입기록을 등록합니다.
        </p>
      </div>

      {/* 탭 */}
      <Tabs defaultValue="single">
        <TabsList className="w-full">
          <TabsTrigger value="single" className="flex-1">
            개별 입력
          </TabsTrigger>
          <TabsTrigger value="bulk" className="flex-1">
            일괄 입력
          </TabsTrigger>
        </TabsList>

        {/* 개별 입력 탭 */}
        <TabsContent value="single">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">투입기록 개별 등록</CardTitle>
            </CardHeader>
            <CardContent>
              <DeploymentForm onSuccess={handleSuccess} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* 일괄 입력 탭 */}
        <TabsContent value="bulk">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">투입기록 일괄 등록</CardTitle>
            </CardHeader>
            <CardContent>
              <BulkInput />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
