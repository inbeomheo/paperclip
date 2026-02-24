"use client"

import { useState, useEffect } from "react"
import { X, Brain, Clock, TrendingUp, CheckCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useRecordReview } from "@/hooks/use-review"
import { SIMPLE_QUALITY, formatNextReview } from "@/lib/sm2"
import { CONCEPT_STATUS } from "@/lib/constants"
import type { ConceptStatus } from "@/types"

interface ReviewConcept {
  id: string
  title: string
  status: string
  definitionL5: string | null
  interval: number
  repetition: number
  isNew?: boolean
}

interface ReviewModalProps {
  concept: ReviewConcept | null
  onClose: () => void
  onComplete: () => void
}

export function ReviewModal({ concept, onClose, onComplete }: ReviewModalProps) {
  const [showAnswer, setShowAnswer] = useState(false)
  const [reviewResult, setReviewResult] = useState<{
    interval: number
    nextDate: string
  } | null>(null)

  const recordReview = useRecordReview()

  // 모달이 열릴 때마다 상태 초기화
  useEffect(() => {
    setShowAnswer(false)
    setReviewResult(null)
  }, [concept?.id])

  if (!concept) return null

  const handleQualitySelect = async (quality: number) => {
    try {
      const result = await recordReview.mutateAsync({
        conceptId: concept.id,
        quality,
      })

      setReviewResult({
        interval: result.nextReview.interval,
        nextDate: formatNextReview(result.nextReview.date),
      })

      // 잠시 결과를 보여준 후 완료
      setTimeout(() => {
        onComplete()
      }, 1500)
    } catch (error) {
      console.error("Review failed:", error)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <Card className="relative z-10 w-full max-w-lg mx-4 p-6 shadow-lg">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-muted-foreground hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>

        {/* 결과 표시 */}
        {reviewResult ? (
          <div className="text-center py-8">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">복습 완료!</h3>
            <p className="text-muted-foreground">
              다음 복습: <span className="font-medium text-foreground">{reviewResult.nextDate}</span>
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              ({reviewResult.interval}일 간격)
            </p>
          </div>
        ) : (
          <>
            {/* 헤더 */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant={concept.status as ConceptStatus}>
                  {CONCEPT_STATUS[concept.status as ConceptStatus]?.label}
                </Badge>
                {concept.isNew && (
                  <Badge variant="outline">첫 복습</Badge>
                )}
                {concept.repetition > 0 && (
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    {concept.repetition}회 연속 성공
                  </span>
                )}
              </div>
              <h2 className="text-2xl font-bold">{concept.title}</h2>
            </div>

            {/* 질문 */}
            <div className="mb-6">
              <p className="text-muted-foreground mb-4">
                이 개념을 5살에게 설명한다면?
              </p>

              {showAnswer ? (
                <div className="bg-secondary/50 rounded-lg p-4">
                  <p className="font-medium">
                    {concept.definitionL5 || "아직 정의가 없습니다."}
                  </p>
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setShowAnswer(true)}
                >
                  <Brain className="h-4 w-4 mr-2" />
                  답 확인하기
                </Button>
              )}
            </div>

            {/* 평가 버튼 */}
            {showAnswer && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground text-center">
                  얼마나 쉽게 기억났나요?
                </p>
                <div className="flex gap-3">
                  {SIMPLE_QUALITY.map(({ quality, label, emoji }) => (
                    <Button
                      key={quality}
                      variant="outline"
                      className="flex-1 h-auto py-3 flex flex-col gap-1"
                      onClick={() => handleQualitySelect(quality)}
                      disabled={recordReview.isPending}
                    >
                      <span className="text-2xl">{emoji}</span>
                      <span className="text-sm">{label}</span>
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground text-center flex items-center justify-center gap-1">
                  <Clock className="h-3 w-3" />
                  평가에 따라 다음 복습 간격이 조정됩니다
                </p>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  )
}
