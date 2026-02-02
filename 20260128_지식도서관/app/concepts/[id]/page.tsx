"use client"

import { useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Edit, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { PinButton } from "@/components/ui/pin-button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MarkdownPreview } from "@/components/ui/markdown-editor"
import { RelationManager } from "@/components/concepts/relation-manager"
import { Backlinks } from "@/components/concepts/backlinks"
import { RelatedConcepts } from "@/components/concepts/related-concepts"
import { AttachmentList } from "@/components/concepts/attachment-list"
import { AIAssistant } from "@/components/concepts/ai-assistant"
import { ReviewHistoryCard } from "@/components/review/review-history-card"
import { VersionHistory } from "@/components/concepts/version-history"
import { useConcept, useDeleteConcept } from "@/hooks/use-concepts"
import { useConceptWeakness } from "@/hooks/use-weakness"
import { CONCEPT_STATUS } from "@/lib/constants"
import { formatDate } from "@/lib/utils"
import { WeaknessBadge } from "@/components/analytics/weakness-badge"
import type { Concept, ConceptStatus } from "@/types"

// 정적 라우트와 충돌하는 ID 목록
const RESERVED_IDS = ["new", "create"]

export default function ConceptDetailPage() {
  const params = useParams()
  const id = params.id as string
  const router = useRouter()
  const isReservedId = RESERVED_IDS.includes(id)

  // 모든 훅은 조건 분기 전에 호출되어야 함
  const { data: concept, isLoading } = useConcept(isReservedId ? "" : id)
  const { data: weakness } = useConceptWeakness(isReservedId ? "" : id)
  const deleteMutation = useDeleteConcept()

  // 예약된 ID인 경우 해당 정적 페이지로 리다이렉트
  useEffect(() => {
    if (isReservedId) {
      router.replace(`/concepts/${id}`)
    }
  }, [id, router, isReservedId])

  // 예약된 ID인 경우 렌더링 중단
  if (isReservedId) {
    return <div className="text-center py-10">리다이렉트 중...</div>
  }

  const handleDelete = async () => {
    if (!confirm("정말 이 개념을 삭제하시겠습니까?")) return

    try {
      await deleteMutation.mutateAsync(id)
      router.push("/concepts")
    } catch (error) {
      console.error("Failed to delete:", error)
    }
  }

  if (isLoading) {
    return <div className="text-center py-10">로딩 중...</div>
  }

  if (!concept) {
    return (
      <div className="text-center py-10">
        <p className="text-muted-foreground mb-4">개념을 찾을 수 없습니다.</p>
        <Link href="/concepts">
          <Button variant="outline">목록으로</Button>
        </Link>
      </div>
    )
  }

  const status = CONCEPT_STATUS[concept.status as ConceptStatus]
  const relations = [
    ...((concept as any).relationsFrom || []).map((r: any) => ({
      ...r,
      direction: "from" as const,
      target: r.to,
    })),
    ...((concept as any).relationsTo || []).map((r: any) => ({
      ...r,
      direction: "to" as const,
      target: r.from,
    })),
  ]

  // 태그 정보
  const tags = (concept as any).tags?.map((t: any) => t.tag) || []

  return (
    <div className="max-w-3xl space-y-6">
      {/* 헤더 */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-3xl font-bold tracking-tight">
              {concept.title}
            </h1>
            <Badge variant={concept.status as ConceptStatus}>
              {status?.label}
            </Badge>
            {weakness && (
              <WeaknessBadge score={weakness.score} grade={weakness.grade} />
            )}
          </div>
          <div className="flex items-center gap-2 mt-1">
            {concept.domain && (
              <span className="text-muted-foreground">{concept.domain}</span>
            )}
            {tags.length > 0 && (
              <div className="flex gap-1">
                {tags.map((tag: any) => (
                  <span
                    key={tag.id}
                    className="text-xs px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor: tag.color + "20",
                      color: tag.color,
                    }}
                  >
                    {tag.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <PinButton
            conceptId={id}
            isPinned={(concept as any).isPinned ?? false}
          />
          <Link href={`/concepts/${id}/edit`}>
            <Button variant="outline" size="icon">
              <Edit className="h-4 w-4" />
            </Button>
          </Link>
          <Button
            variant="outline"
            size="icon"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* 설명 */}
      {concept.description && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">설명</CardTitle>
          </CardHeader>
          <CardContent>
            <MarkdownPreview content={concept.description} />
          </CardContent>
        </Card>
      )}

      {/* 파인만 정의 */}
      {concept.definitionL5 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">5살에게 설명하기</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="italic">&ldquo;{concept.definitionL5}&rdquo;</p>
          </CardContent>
        </Card>
      )}

      {/* 연결된 개념 (RelationManager) */}
      <RelationManager
        conceptId={id}
        conceptTitle={concept.title}
        relations={relations}
      />

      {/* 백링크 (이 개념을 참조하는 다른 개념) */}
      <Backlinks
        relations={(concept as any).relationsTo || []}
        currentTitle={concept.title}
      />

      {/* 관련 개념 (거리 기반) */}
      <RelatedConcepts conceptId={id} maxDistance={3} />

      {/* 첨부파일 */}
      <AttachmentList
        conceptId={id}
        attachments={(concept as any).attachments || []}
      />

      {/* AI 학습 도우미 */}
      <AIAssistant
        conceptId={id}
        title={concept.title}
        description={concept.description}
      />

      {/* 복습 기록 */}
      <ReviewHistoryCard
        conceptId={id}
        definitionL5={concept.definitionL5}
      />

      {/* 버전 히스토리 */}
      <VersionHistory conceptId={id} />

      {/* 메타 정보 */}
      <div className="text-sm text-muted-foreground">
        <p>생성: {formatDate(concept.createdAt)}</p>
        <p>수정: {formatDate(concept.updatedAt)}</p>
      </div>
    </div>
  )
}
