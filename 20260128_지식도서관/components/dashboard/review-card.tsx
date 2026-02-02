"use client"

import { useState } from "react"
import Link from "next/link"
import { RefreshCw, Clock, AlertTriangle, AlertCircle, Sparkles, Play } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useReviewConcepts } from "@/hooks/use-review"
import { CONCEPT_STATUS } from "@/lib/constants"
import { formatNextReview } from "@/lib/sm2"
import { ReviewModal } from "@/components/review/review-modal"
import type { ConceptStatus } from "@/types"

export function ReviewCard() {
  const { data, isLoading, refetch } = useReviewConcepts()
  const [selectedConcept, setSelectedConcept] = useState<any>(null)

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            복습 권장
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4 text-muted-foreground">
            로딩 중...
          </div>
        </CardContent>
      </Card>
    )
  }

  const dueConcepts = data?.due || []
  const newConcepts = data?.new || []
  const allConcepts = [...dueConcepts, ...newConcepts]
  const stats = data?.stats

  const handleReviewComplete = () => {
    setSelectedConcept(null)
    refetch()
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <RefreshCw className="h-5 w-5" />
              복습 권장
              {data?.total ? (
                <span className="text-sm font-normal text-muted-foreground">
                  ({data.total}개)
                </span>
              ) : null}
            </CardTitle>

            {allConcepts.length > 0 && (
              <Button
                size="sm"
                onClick={() => setSelectedConcept(allConcepts[0])}
              >
                <Play className="h-4 w-4 mr-1" />
                복습 시작
              </Button>
            )}
          </div>

          {/* 통계 */}
          {stats && (stats.dueCount > 0 || stats.newCount > 0) && (
            <div className="flex gap-4 mt-2 text-sm">
              {stats.highPriority > 0 && (
                <span className="flex items-center gap-1 text-red-500">
                  <AlertTriangle className="h-3 w-3" />
                  긴급 {stats.highPriority}개
                </span>
              )}
              {stats.mediumPriority > 0 && (
                <span className="flex items-center gap-1 text-amber-500">
                  <AlertCircle className="h-3 w-3" />
                  보통 {stats.mediumPriority}개
                </span>
              )}
              {stats.newCount > 0 && (
                <span className="flex items-center gap-1 text-blue-500">
                  <Sparkles className="h-3 w-3" />
                  새 개념 {stats.newCount}개
                </span>
              )}
            </div>
          )}
        </CardHeader>
        <CardContent>
          {allConcepts.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-sm text-muted-foreground mb-2">
                오늘 복습할 개념이 없습니다!
              </p>
              <p className="text-xs text-muted-foreground">
                SM2 알고리즘으로 최적의 복습 시점에 알려드립니다
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {allConcepts.slice(0, 5).map((concept) => (
                <li key={concept.id}>
                  <div className="flex items-center justify-between hover:bg-accent rounded-lg p-2 -mx-2 group">
                    <Link
                      href={`/concepts/${concept.id}`}
                      className="flex items-center gap-2 min-w-0 flex-1"
                    >
                      <PriorityIcon priority={concept.priority} />
                      <Badge variant={concept.status as ConceptStatus} className="shrink-0">
                        {CONCEPT_STATUS[concept.status as ConceptStatus]?.label}
                      </Badge>
                      <span className="font-medium truncate">{concept.title}</span>
                    </Link>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-muted-foreground">
                        {concept.isNew ? (
                          "첫 복습"
                        ) : concept.nextReviewAt ? (
                          formatNextReview(concept.nextReviewAt)
                        ) : (
                          `${concept.daysOverdue}일 지남`
                        )}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.preventDefault()
                          setSelectedConcept(concept)
                        }}
                      >
                        복습
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* 복습 모달 */}
      <ReviewModal
        concept={selectedConcept}
        onClose={() => setSelectedConcept(null)}
        onComplete={handleReviewComplete}
      />
    </>
  )
}

function PriorityIcon({ priority }: { priority: "high" | "medium" | "low" | "new" }) {
  if (priority === "high") {
    return <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
  }
  if (priority === "medium") {
    return <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
  }
  if (priority === "new") {
    return <Sparkles className="h-4 w-4 text-blue-500 shrink-0" />
  }
  return <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
}
