"use client"

import { useState, useEffect } from "react"
import { Loader2, CheckCircle, AlertCircle, RefreshCw, Layers } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface ConnectionStatus {
  connected: boolean
  message: string
  decks?: string[]
  targetDeck?: {
    name: string
    exists: boolean
    stats?: {
      total: number
      new: number
      learning: number
      review: number
    } | null
  }
}

interface SyncResult {
  success: boolean
  message: string
  stats?: {
    added: number
    failed: number
    skipped: number
    errors: string[]
  }
}

export function AnkiSettings() {
  const [deckName, setDeckName] = useState("복리성장::개념")
  const [isTesting, setIsTesting] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus | null>(null)
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null)

  // 컴포넌트 마운트 시 연결 상태 확인
  useEffect(() => {
    handleTestConnection()
  }, [])

  const handleTestConnection = async () => {
    setIsTesting(true)
    setConnectionStatus(null)

    try {
      const res = await fetch("/api/anki/test")
      const data = await res.json()
      setConnectionStatus(data)
    } catch (error) {
      setConnectionStatus({
        connected: false,
        message: "API 호출 실패",
      })
    } finally {
      setIsTesting(false)
    }
  }

  const handleSync = async () => {
    setIsSyncing(true)
    setSyncResult(null)

    try {
      const res = await fetch("/api/anki/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deckName }),
      })
      const data = await res.json()

      if (!res.ok) {
        setSyncResult({
          success: false,
          message: data.error || "동기화 실패",
        })
      } else {
        setSyncResult({
          success: true,
          message: data.message,
          stats: data.stats,
        })
        // 동기화 후 연결 상태 새로고침
        handleTestConnection()
      }
    } catch (error) {
      setSyncResult({
        success: false,
        message: error instanceof Error ? error.message : "동기화 실패",
      })
    } finally {
      setIsSyncing(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Layers className="h-5 w-5" />
          Anki 연동
        </CardTitle>
        <CardDescription>
          개념을 Anki 플래시카드로 내보내 반복 학습할 수 있습니다
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 연결 상태 */}
        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div className="flex items-center gap-3">
            {connectionStatus === null ? (
              <div className="h-3 w-3 rounded-full bg-gray-400" />
            ) : connectionStatus.connected ? (
              <div className="h-3 w-3 rounded-full bg-green-500" />
            ) : (
              <div className="h-3 w-3 rounded-full bg-red-500" />
            )}
            <div>
              <h3 className="font-medium">연결 상태</h3>
              <p className="text-sm text-muted-foreground">
                {connectionStatus?.message || "확인 중..."}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleTestConnection}
            disabled={isTesting}
          >
            {isTesting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* 덱 정보 */}
        {connectionStatus?.connected && connectionStatus.targetDeck && (
          <div className="p-4 border rounded-lg bg-secondary/30">
            <h4 className="font-medium text-sm mb-2">현재 덱 상태</h4>
            <div className="text-sm text-muted-foreground space-y-1">
              <div>덱 이름: <span className="font-mono">{connectionStatus.targetDeck.name}</span></div>
              {connectionStatus.targetDeck.exists ? (
                connectionStatus.targetDeck.stats && (
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <div>전체 카드: {connectionStatus.targetDeck.stats.total}개</div>
                    <div>새 카드: {connectionStatus.targetDeck.stats.new}개</div>
                    <div>학습 중: {connectionStatus.targetDeck.stats.learning}개</div>
                    <div>복습 대기: {connectionStatus.targetDeck.stats.review}개</div>
                  </div>
                )
              ) : (
                <div className="text-amber-500">덱이 아직 생성되지 않았습니다. 동기화 시 자동 생성됩니다.</div>
              )}
            </div>
          </div>
        )}

        {/* 덱 이름 설정 */}
        <div className="space-y-2">
          <Label htmlFor="deck-name">덱 이름</Label>
          <Input
            id="deck-name"
            value={deckName}
            onChange={(e) => setDeckName(e.target.value)}
            placeholder="복리성장::개념"
          />
          <p className="text-xs text-muted-foreground">
            ::를 사용하여 계층 구조로 덱을 만들 수 있습니다
          </p>
        </div>

        {/* 동기화 버튼 */}
        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div>
            <h3 className="font-medium">전체 개념 동기화</h3>
            <p className="text-sm text-muted-foreground">
              모든 개념을 Anki 카드로 추가 (중복은 스킵)
            </p>
          </div>
          <Button
            onClick={handleSync}
            disabled={isSyncing || !connectionStatus?.connected}
          >
            {isSyncing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                동기화 중...
              </>
            ) : (
              <>
                <Layers className="h-4 w-4 mr-2" />
                동기화
              </>
            )}
          </Button>
        </div>

        {/* 동기화 결과 */}
        {syncResult && (
          <div
            className={`p-4 rounded-lg ${
              syncResult.success
                ? "bg-green-500/10 border border-green-500/20"
                : "bg-red-500/10 border border-red-500/20"
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              {syncResult.success ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-500" />
              )}
              <span className="font-medium">{syncResult.message}</span>
            </div>
            {syncResult.stats && (
              <div className="text-sm text-muted-foreground grid grid-cols-3 gap-2 mt-2">
                <div>추가됨: {syncResult.stats.added}개</div>
                <div>스킵(중복): {syncResult.stats.skipped}개</div>
                <div>실패: {syncResult.stats.failed}개</div>
              </div>
            )}
            {syncResult.stats?.errors && syncResult.stats.errors.length > 0 && (
              <div className="mt-2 text-sm text-red-500">
                <p className="font-medium">오류 목록:</p>
                <ul className="list-disc list-inside">
                  {syncResult.stats.errors.slice(0, 5).map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                  {syncResult.stats.errors.length > 5 && (
                    <li>... 외 {syncResult.stats.errors.length - 5}개</li>
                  )}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* 설치 가이드 */}
        {connectionStatus && !connectionStatus.connected && (
          <div className="p-4 border rounded-lg bg-blue-500/5 border-blue-500/20">
            <h4 className="font-medium text-sm mb-2">AnkiConnect 설치 방법</h4>
            <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
              <li>Anki 데스크탑 앱을 설치하고 실행합니다</li>
              <li>메뉴에서 도구 &gt; 애드온 &gt; 애드온 다운로드</li>
              <li>코드 입력: <code className="bg-secondary px-1 rounded">2055492159</code></li>
              <li>Anki를 재시작합니다</li>
            </ol>
            <p className="text-xs text-muted-foreground mt-2">
              * CORS 오류 발생 시 AnkiConnect 설정에서 webCorsOriginList에 localhost를 추가하세요
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
