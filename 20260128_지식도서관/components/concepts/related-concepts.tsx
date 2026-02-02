"use client"

import Link from "next/link"
import { Network, ChevronRight } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CONCEPT_STATUS } from "@/lib/constants"
import { useRelatedConcepts } from "@/hooks/use-relations"
import type { ConceptStatus } from "@/types"

interface RelatedConceptsProps {
  conceptId: string
  maxDistance?: number
}

const DISTANCE_LABELS: Record<number, string> = {
  1: "1홉 (직접 연결)",
  2: "2홉",
  3: "3홉",
}

export function RelatedConcepts({
  conceptId,
  maxDistance = 3,
}: RelatedConceptsProps) {
  const { data, isLoading, error } = useRelatedConcepts(conceptId, maxDistance)

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Network className="h-5 w-5" />
            관련 개념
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

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Network className="h-5 w-5" />
            관련 개념
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-destructive text-center py-4">
            관련 개념을 불러오는데 실패했습니다.
          </p>
        </CardContent>
      </Card>
    )
  }

  if (!data || data.totalCount === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Network className="h-5 w-5" />
            관련 개념
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            연결된 관련 개념이 없습니다.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Network className="h-5 w-5" />
          관련 개념
          <span className="text-sm font-normal text-muted-foreground">
            ({data.totalCount}개)
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {Object.entries(data.byDistance)
          .sort(([a], [b]) => Number(a) - Number(b))
          .map(([distance, concepts]) => (
            <div key={distance}>
              <h4 className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-1">
                <ChevronRight className="h-4 w-4" />
                {DISTANCE_LABELS[Number(distance)] || `${distance}홉`}
                <span className="text-xs">({concepts.length}개)</span>
              </h4>
              <ul className="space-y-1 ml-5">
                {concepts.map((concept) => {
                  const status = CONCEPT_STATUS[concept.status as ConceptStatus]

                  return (
                    <li key={concept.id}>
                      <Link
                        href={`/concepts/${concept.id}`}
                        className="flex items-center gap-2 p-1.5 -mx-1.5 rounded-lg hover:bg-accent group"
                      >
                        <Badge
                          variant={concept.status as ConceptStatus}
                          className="shrink-0 text-xs"
                        >
                          {status?.label}
                        </Badge>
                        <span className="font-medium truncate text-sm">
                          {concept.title}
                        </span>
                        {concept.domain && (
                          <span className="text-xs text-muted-foreground shrink-0">
                            {concept.domain}
                          </span>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
      </CardContent>
    </Card>
  )
}
