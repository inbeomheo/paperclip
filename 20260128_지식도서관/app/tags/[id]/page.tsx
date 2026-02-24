"use client"

import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Tag as TagIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useTag } from "@/hooks/use-tags"
import { CONCEPT_STATUS } from "@/lib/constants"
import { formatRelativeDate } from "@/lib/utils"
import type { ConceptStatus } from "@/types"

export default function TagDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const { data: tag, isLoading } = useTag(id)

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">로딩 중...</h1>
          </div>
        </div>
      </div>
    )
  }

  if (!tag) {
    return (
      <div className="space-y-6">
        <div className="text-center py-10">
          <p className="text-muted-foreground mb-4">태그를 찾을 수 없습니다.</p>
          <Link href="/tags">
            <Button variant="outline">태그 목록으로</Button>
          </Link>
        </div>
      </div>
    )
  }

  const concepts = tag.concepts || []

  // 상태별 개념 수
  const statusCounts = {
    seedling: concepts.filter((c) => c.status === "seedling").length,
    growing: concepts.filter((c) => c.status === "growing").length,
    evergreen: concepts.filter((c) => c.status === "evergreen").length,
  }

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-xl"
            style={{ backgroundColor: tag.color }}
          >
            {tag.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{tag.name}</h1>
            <p className="text-muted-foreground">
              {concepts.length}개 개념
            </p>
          </div>
        </div>
      </div>

      {/* 상태별 분포 */}
      {concepts.length > 0 && (
        <div className="flex gap-4">
          {Object.entries(CONCEPT_STATUS).map(([key, { label, color, emoji }]) => {
            const count = statusCounts[key as keyof typeof statusCounts]
            return (
              <div
                key={key}
                className="flex items-center gap-2 px-3 py-2 rounded-lg"
                style={{ backgroundColor: color + "20" }}
              >
                <span>{emoji}</span>
                <span className="font-medium">{label}</span>
                <span className="text-muted-foreground">({count})</span>
              </div>
            )
          })}
        </div>
      )}

      {/* 개념 목록 */}
      {concepts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <TagIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">
              이 태그에 연결된 개념이 없습니다.
            </p>
            <Link href="/concepts/new">
              <Button variant="outline">개념 추가하기</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">연결된 개념</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {concepts.map((concept) => (
                <li key={concept.id}>
                  <Link
                    href={`/concepts/${concept.id}`}
                    className="flex items-center justify-between hover:bg-accent rounded-lg p-3 -mx-3"
                  >
                    <div className="flex items-center gap-3">
                      <Badge variant={concept.status as ConceptStatus}>
                        {CONCEPT_STATUS[concept.status as ConceptStatus]?.label}
                      </Badge>
                      <span className="font-medium">{concept.title}</span>
                      {concept.domain && (
                        <span className="text-sm text-muted-foreground">
                          {concept.domain}
                        </span>
                      )}
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {formatRelativeDate(concept.updatedAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
