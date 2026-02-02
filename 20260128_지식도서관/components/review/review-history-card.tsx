"use client"

import { useState } from "react"
import { History, Brain, TrendingUp, Calendar, Play, Sparkles, ArrowUp } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useConceptReviewHistory, useRecordReview } from "@/hooks/use-review"
import { formatNextReview, QUALITY_LABELS, SIMPLE_QUALITY } from "@/lib/sm2"
import { formatDate, cn } from "@/lib/utils"
import { CONCEPT_STATUS } from "@/lib/constants"
import type { ConceptStatus } from "@/types"

interface ReviewHistoryCardProps {
  conceptId: string
  definitionL5: string | null
}

export function ReviewHistoryCard({ conceptId, definitionL5 }: ReviewHistoryCardProps) {
  const { data, isLoading, refetch } = useConceptReviewHistory(conceptId)
  const recordReview = useRecordReview()
  const [isReviewing, setIsReviewing] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [upgradeNotification, setUpgradeNotification] = useState<{
    newStatus: ConceptStatus
    reason: string
  } | null>(null)

  const handleReview = async (quality: number) => {
    try {
      const result = await recordReview.mutateAsync({ conceptId, quality })
      setIsReviewing(false)
      refetch()

      // 성숙도 승급 알림
      if (result.maturity?.upgraded) {
        setUpgradeNotification({
          newStatus: result.maturity.newStatus as ConceptStatus,
          reason: result.maturity.reason,
        })
        // 5초 후 알림 자동 숨김
        setTimeout(() => setUpgradeNotification(null), 5000)
      }
    } catch (error) {
      console.error("Review failed:", error)
    }
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Brain className="h-5 w-5" />
            복습 기록
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">로딩 중...</p>
        </CardContent>
      </Card>
    )
  }

  const { latest, reviews = [], totalReviews = 0, maturityProgress } = data || {}

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Brain className="h-5 w-5" />
            복습 기록
          </CardTitle>
          {!isReviewing && (
            <Button size="sm" variant="outline" onClick={() => setIsReviewing(true)}>
              <Play className="h-4 w-4 mr-1" />
              복습하기
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 성숙도 승급 알림 */}
        {upgradeNotification && (
          <div className="bg-primary/10 border border-primary/30 rounded-lg p-4 flex items-center gap-3 animate-in slide-in-from-top">
            <div className="flex-shrink-0 text-2xl">
              {CONCEPT_STATUS[upgradeNotification.newStatus]?.emoji}
            </div>
            <div>
              <p className="font-medium flex items-center gap-1">
                <ArrowUp className="h-4 w-4 text-primary" />
                성숙도 승급!
              </p>
              <p className="text-sm text-muted-foreground">
                {CONCEPT_STATUS[upgradeNotification.newStatus]?.label}로 승급했습니다.
                ({upgradeNotification.reason})
              </p>
            </div>
          </div>
        )}

        {/* 성숙도 진행도 */}
        {maturityProgress && maturityProgress.progress < 100 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">성숙도 진행</span>
              </div>
              <span className="font-medium">{maturityProgress.progress}%</span>
            </div>
            <div className="h-2 bg-secondary rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full transition-all duration-500",
                  maturityProgress.progress >= 70 ? "bg-green-500" :
                  maturityProgress.progress >= 40 ? "bg-amber-500" : "bg-blue-500"
                )}
                style={{ width: `${maturityProgress.progress}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {maturityProgress.nextMilestone}
            </p>
          </div>
        )}
        {/* 복습 모드 */}
        {isReviewing ? (
          <div className="space-y-4 py-2">
            <div className="bg-secondary/50 rounded-lg p-4">
              <p className="text-sm text-muted-foreground mb-2">
                5살에게 설명한다면?
              </p>
              <p className="font-medium">
                {definitionL5 || "정의가 없습니다."}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground text-center">
                얼마나 쉽게 기억났나요?
              </p>
              <div className="flex gap-2">
                {SIMPLE_QUALITY.map(({ quality, label, emoji }) => (
                  <Button
                    key={quality}
                    variant="outline"
                    className="flex-1 h-auto py-3 flex flex-col gap-1"
                    onClick={() => handleReview(quality)}
                    disabled={recordReview.isPending}
                  >
                    <span className="text-xl">{emoji}</span>
                    <span className="text-xs">{label}</span>
                  </Button>
                ))}
              </div>
              <Button
                variant="ghost"
                className="w-full mt-2"
                onClick={() => setIsReviewing(false)}
              >
                취소
              </Button>
            </div>
          </div>
        ) : latest ? (
          <>
            {/* 현재 상태 */}
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold">{totalReviews}</p>
                <p className="text-xs text-muted-foreground">총 복습</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{latest.repetition}</p>
                <p className="text-xs text-muted-foreground">연속 성공</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{latest.interval}일</p>
                <p className="text-xs text-muted-foreground">현재 간격</p>
              </div>
            </div>

            {/* 다음 복습 */}
            <div className="flex items-center justify-between bg-secondary/50 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">다음 복습</span>
              </div>
              <span className="font-medium">
                {formatNextReview(latest.nextReviewAt)}
              </span>
            </div>

            {/* 난이도 계수 */}
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">난이도 계수</span>
              </div>
              <span className="font-mono">{latest.easeFactor.toFixed(2)}</span>
            </div>

            {/* 기록 보기 토글 */}
            {reviews.length > 0 && (
              <div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  onClick={() => setShowHistory(!showHistory)}
                >
                  <History className="h-4 w-4 mr-1" />
                  {showHistory ? "기록 숨기기" : `최근 기록 보기 (${reviews.length}개)`}
                </Button>

                {showHistory && (
                  <ul className="mt-3 space-y-2">
                    {reviews.map((review: any) => (
                      <li
                        key={review.id}
                        className="flex items-center justify-between text-sm py-2 border-b last:border-0"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{
                              backgroundColor: QUALITY_LABELS[review.quality]?.color || "#888",
                            }}
                          />
                          <span>{QUALITY_LABELS[review.quality]?.label}</span>
                        </div>
                        <span className="text-muted-foreground">
                          {formatDate(review.reviewedAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-4">
            <p className="text-muted-foreground mb-2">아직 복습 기록이 없습니다.</p>
            <p className="text-xs text-muted-foreground">
              첫 복습을 시작해보세요!
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
