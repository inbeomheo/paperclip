"use client"

import { useState } from "react"
import { History, RotateCcw, ChevronDown, ChevronUp, Plus, Pencil } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useConceptHistory, useRestoreVersion } from "@/hooks/use-history"
import { formatDate } from "@/lib/utils"
import type { ConceptHistory } from "@/types"

interface VersionHistoryProps {
  conceptId: string
}

export function VersionHistory({ conceptId }: VersionHistoryProps) {
  const { data: history, isLoading } = useConceptHistory(conceptId)
  const restoreMutation = useRestoreVersion()
  const [expandedVersion, setExpandedVersion] = useState<number | null>(null)
  const [isExpanded, setIsExpanded] = useState(false)

  const handleRestore = async (version: number) => {
    if (!confirm(`버전 ${version}으로 복원하시겠습니까? 현재 상태는 새 버전으로 기록됩니다.`)) {
      return
    }

    try {
      await restoreMutation.mutateAsync({ conceptId, version })
      alert("버전이 복원되었습니다.")
    } catch (error) {
      console.error("Failed to restore:", error)
      alert("복원에 실패했습니다.")
    }
  }

  const toggleVersionDetails = (version: number) => {
    setExpandedVersion(expandedVersion === version ? null : version)
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <History className="h-5 w-5" />
            버전 히스토리
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            로딩 중...
          </p>
        </CardContent>
      </Card>
    )
  }

  if (!history || history.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <History className="h-5 w-5" />
            버전 히스토리
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            아직 변경 내역이 없습니다.
          </p>
        </CardContent>
      </Card>
    )
  }

  // 최신 3개만 기본 표시
  const displayHistory = isExpanded ? history : history.slice(0, 3)
  const hasMore = history.length > 3

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <History className="h-5 w-5" />
          버전 히스토리
          <span className="text-sm font-normal text-muted-foreground">
            ({history.length}개)
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {displayHistory.map((item: ConceptHistory, index: number) => (
            <VersionItem
              key={item.id}
              item={item}
              isLatest={index === 0}
              isExpanded={expandedVersion === item.version}
              onToggle={() => toggleVersionDetails(item.version)}
              onRestore={() => handleRestore(item.version)}
              isRestoring={restoreMutation.isPending}
            />
          ))}
        </div>

        {hasMore && (
          <Button
            variant="ghost"
            className="w-full mt-3"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? (
              <>
                <ChevronUp className="h-4 w-4 mr-1" />
                접기
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4 mr-1" />
                전체 보기 ({history.length - 3}개 더)
              </>
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

interface VersionItemProps {
  item: ConceptHistory
  isLatest: boolean
  isExpanded: boolean
  onToggle: () => void
  onRestore: () => void
  isRestoring: boolean
}

function VersionItem({
  item,
  isLatest,
  isExpanded,
  onToggle,
  onRestore,
  isRestoring,
}: VersionItemProps) {
  return (
    <div className="border rounded-lg overflow-hidden">
      <div
        className="flex items-center justify-between p-3 cursor-pointer hover:bg-accent/50"
        onClick={onToggle}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {item.changeType === "create" ? (
              <Plus className="h-4 w-4 text-green-500" />
            ) : (
              <Pencil className="h-4 w-4 text-blue-500" />
            )}
            <span className="font-medium">v{item.version}</span>
          </div>
          <span className="text-sm text-muted-foreground">
            {formatDate(item.changedAt)}
          </span>
          {isLatest && (
            <Badge variant="outline" className="text-xs">
              현재
            </Badge>
          )}
          <Badge
            variant="secondary"
            className="text-xs"
          >
            {item.changeType === "create" ? "생성" : "수정"}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          {!isLatest && (
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                onRestore()
              }}
              disabled={isRestoring}
            >
              <RotateCcw className="h-4 w-4 mr-1" />
              복원
            </Button>
          )}
          {isExpanded ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="border-t bg-muted/30 p-3 space-y-2 text-sm">
          <div className="grid grid-cols-[80px_1fr] gap-2">
            <span className="text-muted-foreground">제목:</span>
            <span className="font-medium">{item.title}</span>
          </div>
          {item.status && (
            <div className="grid grid-cols-[80px_1fr] gap-2">
              <span className="text-muted-foreground">상태:</span>
              <span>{item.status}</span>
            </div>
          )}
          {item.type && (
            <div className="grid grid-cols-[80px_1fr] gap-2">
              <span className="text-muted-foreground">유형:</span>
              <span>{item.type}</span>
            </div>
          )}
          {item.domain && (
            <div className="grid grid-cols-[80px_1fr] gap-2">
              <span className="text-muted-foreground">도메인:</span>
              <span>{item.domain}</span>
            </div>
          )}
          {item.definitionL5 && (
            <div className="grid grid-cols-[80px_1fr] gap-2">
              <span className="text-muted-foreground">5살 설명:</span>
              <span className="italic">&ldquo;{item.definitionL5}&rdquo;</span>
            </div>
          )}
          {item.description && (
            <div className="space-y-1">
              <span className="text-muted-foreground">설명:</span>
              <p className="whitespace-pre-wrap text-xs bg-background rounded p-2 max-h-32 overflow-y-auto">
                {item.description.length > 200
                  ? item.description.substring(0, 200) + "..."
                  : item.description}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
