"use client"

import Link from "next/link"
import { Compass, ArrowRight, AlertCircle, Sparkles, BookOpen } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useTodayRecommendations } from "@/hooks/use-learning-path"
import { CONCEPT_STATUS } from "@/lib/constants"
import type { ConceptStatus } from "@/types"

export function LearningPathCard() {
  const { data, isLoading } = useTodayRecommendations(5)

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Compass className="h-5 w-5" />
            오늘의 학습 추천
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">로딩 중...</p>
        </CardContent>
      </Card>
    )
  }

  if (!data?.path?.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Compass className="h-5 w-5" />
            오늘의 학습 추천
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-6">
          <Sparkles className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-2">
            아직 학습할 개념이 없습니다.
          </p>
          <Link href="/concepts/new">
            <Button variant="outline" size="sm">
              첫 개념 만들기
            </Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Compass className="h-5 w-5" />
            오늘의 학습 추천
          </CardTitle>
          <span className="text-sm text-muted-foreground">
            {data.path.length}개 추천
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {data.path.map((item, index) => {
          const status = CONCEPT_STATUS[item.status as ConceptStatus]
          return (
            <Link
              key={item.id}
              href={`/concepts/${item.id}`}
              className="flex items-center gap-3 p-3 rounded-lg border hover:bg-accent transition-colors group"
            >
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-secondary text-sm font-medium">
                {index + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{status?.emoji}</span>
                  <span className="font-medium truncate">{item.title}</span>
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  {item.needsReview && (
                    <AlertCircle className="h-3 w-3 text-amber-500" />
                  )}
                  {item.isPrerequisite && (
                    <BookOpen className="h-3 w-3 text-blue-500" />
                  )}
                  {item.reason}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
            </Link>
          )
        })}

        {data.total > 5 && (
          <p className="text-center text-sm text-muted-foreground pt-2">
            +{data.total - 5}개 더
          </p>
        )}
      </CardContent>
    </Card>
  )
}
