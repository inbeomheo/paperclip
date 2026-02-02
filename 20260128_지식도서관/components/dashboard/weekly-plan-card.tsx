"use client"

import Link from 'next/link'
import { Calendar, CheckCircle2, Circle, Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { useWeeklyPlan, useCompleteWeeklyPlan } from '@/hooks/use-weakness'

export function WeeklyPlanCard() {
  const { data: plan, isLoading } = useWeeklyPlan()
  const completeMutation = useCompleteWeeklyPlan()

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Calendar className="h-5 w-5" />
            이번 주 학습 플랜
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-muted rounded w-full" />
            <div className="h-4 bg-muted rounded w-3/4" />
            <div className="h-4 bg-muted rounded w-1/2" />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!plan || plan.concepts.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Calendar className="h-5 w-5" />
            이번 주 학습 플랜
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            취약한 개념이 없어 플랜이 비어있습니다. 훌륭해요!
          </p>
        </CardContent>
      </Card>
    )
  }

  const handleComplete = (conceptId: string) => {
    completeMutation.mutate(conceptId)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Calendar className="h-5 w-5" />
          이번 주 학습 플랜
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 진행률 */}
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span>{plan.progress.completed}/{plan.progress.total} 완료</span>
            <span className="text-muted-foreground">{Math.round(plan.progress.rate * 100)}%</span>
          </div>
          <Progress value={plan.progress.rate * 100} className="h-2" />
        </div>

        {/* 개념 목록 */}
        <ul className="space-y-2">
          {plan.concepts.map((concept) => {
            const isCompleted = plan.completedIds.includes(concept.id)
            const isItemLoading = completeMutation.isPending && completeMutation.variables === concept.id

            return (
              <li key={concept.id} className="flex items-center gap-2">
                <button
                  onClick={() => !isCompleted && !isItemLoading && handleComplete(concept.id)}
                  disabled={isCompleted || isItemLoading}
                  className="flex-shrink-0 disabled:cursor-not-allowed"
                >
                  {isItemLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  ) : isCompleted ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                  ) : (
                    <Circle className="h-5 w-5 text-muted-foreground hover:text-primary transition-colors" />
                  )}
                </button>
                <Link
                  href={`/concepts/${concept.id}`}
                  className={`text-sm hover:underline truncate ${
                    isCompleted ? 'line-through text-muted-foreground' : ''
                  }`}
                >
                  {concept.title}
                </Link>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
