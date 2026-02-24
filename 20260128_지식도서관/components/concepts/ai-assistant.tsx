"use client"

import { useState } from "react"
import { Sparkles, Wand2, HelpCircle, Loader2, Copy, Check, Tag, Plus } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useAISummarize, useAIQuiz, useAutoTag } from "@/hooks/use-ai"

interface AIAssistantProps {
  conceptId: string
  title: string
  description: string | null
  onApplyTags?: (tags: string[]) => void
}

export function AIAssistant({
  conceptId,
  title,
  description,
  onApplyTags,
}: AIAssistantProps) {
  const summarizeMutation = useAISummarize()
  const quizMutation = useAIQuiz()
  const autoTagMutation = useAutoTag()

  const [copied, setCopied] = useState(false)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [showQuiz, setShowQuiz] = useState(false)
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set())

  const handleSummarize = async () => {
    if (!description) return

    try {
      await summarizeMutation.mutateAsync({
        conceptId,
        title,
        description,
      })
    } catch (error) {
      console.error("Summarize failed:", error)
    }
  }

  const handleQuiz = async () => {
    try {
      await quizMutation.mutateAsync({
        title,
        description: description || undefined,
      })
      setShowQuiz(true)
      setSelectedAnswer(null)
    } catch (error) {
      console.error("Quiz failed:", error)
    }
  }

  const handleAutoTag = async () => {
    try {
      await autoTagMutation.mutateAsync({ conceptId })
      setSelectedTags(new Set())
    } catch (error) {
      console.error("Auto tag failed:", error)
    }
  }

  const handleToggleTag = (tag: string) => {
    setSelectedTags((prev) => {
      const next = new Set(prev)
      if (next.has(tag)) {
        next.delete(tag)
      } else {
        next.add(tag)
      }
      return next
    })
  }

  const handleApplySelectedTags = () => {
    if (onApplyTags && selectedTags.size > 0) {
      onApplyTags(Array.from(selectedTags))
      setSelectedTags(new Set())
    }
  }

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      console.error("Copy failed")
    }
  }

  const isPending = summarizeMutation.isPending || quizMutation.isPending || autoTagMutation.isPending
  const summaryData = summarizeMutation.data
  const quizData = quizMutation.data
  const tagData = autoTagMutation.data

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          AI 학습 도우미
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 액션 버튼 */}
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSummarize}
            disabled={isPending || !description}
          >
            {summarizeMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Wand2 className="h-4 w-4 mr-2" />
            )}
            요약 생성
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleQuiz}
            disabled={isPending}
          >
            {quizMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <HelpCircle className="h-4 w-4 mr-2" />
            )}
            퀴즈 생성
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleAutoTag}
            disabled={isPending}
          >
            {autoTagMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Tag className="h-4 w-4 mr-2" />
            )}
            태그 추천
          </Button>
        </div>

        {/* 요약 결과 */}
        {summaryData && (
          <div className="space-y-3 pt-2 border-t">
            <div>
              <div className="flex items-center justify-between mb-1">
                <h4 className="text-sm font-medium">요약</h4>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => handleCopy(summaryData.summary)}
                >
                  {copied ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                {summaryData.summary}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <h4 className="text-sm font-medium">5살에게 설명</h4>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => handleCopy(summaryData.definitionL5)}
                >
                  {copied ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </Button>
              </div>
              <p className="text-sm italic text-muted-foreground">
                &quot;{summaryData.definitionL5}&quot;
              </p>
            </div>

            {summaryData.keyPoints?.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-1">핵심 포인트</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  {summaryData.keyPoints.map((point, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-primary">•</span>
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!summaryData.aiConfigured && (
              <p className="text-xs text-muted-foreground bg-secondary/50 p-2 rounded">
                💡 AI API 키를 설정하면 더 정확한 요약을 받을 수 있습니다.
              </p>
            )}
          </div>
        )}

        {/* 퀴즈 */}
        {quizData && showQuiz && (
          <div className="space-y-3 pt-2 border-t">
            <h4 className="text-sm font-medium">복습 퀴즈</h4>
            <p className="text-sm">{quizData.quiz.question}</p>

            <div className="space-y-2">
              {quizData.quiz.options.map((option, i) => (
                <button
                  key={i}
                  className={`w-full text-left p-2 rounded-lg border text-sm transition-colors ${
                    selectedAnswer === null
                      ? "hover:bg-accent"
                      : i === quizData.quiz.correctIndex
                        ? "bg-green-500/10 border-green-500"
                        : selectedAnswer === i
                          ? "bg-red-500/10 border-red-500"
                          : ""
                  }`}
                  onClick={() => setSelectedAnswer(i)}
                  disabled={selectedAnswer !== null}
                >
                  {option}
                </button>
              ))}
            </div>

            {selectedAnswer !== null && (
              <div className="text-sm bg-secondary/50 p-3 rounded-lg">
                <p className="font-medium mb-1">
                  {selectedAnswer === quizData.quiz.correctIndex
                    ? "✅ 정답입니다!"
                    : "❌ 틀렸습니다."}
                </p>
                <p className="text-muted-foreground">
                  {quizData.quiz.explanation}
                </p>
              </div>
            )}

            {!quizData.aiConfigured && (
              <p className="text-xs text-muted-foreground bg-secondary/50 p-2 rounded">
                AI API 키를 설정하면 맞춤형 퀴즈를 생성할 수 있습니다.
              </p>
            )}
          </div>
        )}

        {/* 태그 추천 */}
        {tagData && (
          <div className="space-y-3 pt-2 border-t">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium">추천 태그</h4>
              {onApplyTags && selectedTags.size > 0 && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleApplySelectedTags}
                  className="h-7"
                >
                  <Plus className="h-3 w-3 mr-1" />
                  선택한 태그 적용 ({selectedTags.size})
                </Button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {tagData.suggestedTags.map((tag) => (
                <Badge
                  key={tag}
                  variant={selectedTags.has(tag) ? "default" : "outline"}
                  className={`cursor-pointer transition-colors ${
                    selectedTags.has(tag)
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-accent"
                  }`}
                  onClick={() => handleToggleTag(tag)}
                >
                  {tag}
                  {selectedTags.has(tag) && (
                    <Check className="h-3 w-3 ml-1" />
                  )}
                </Badge>
              ))}
            </div>

            {tagData.suggestedTags.length === 0 && (
              <p className="text-sm text-muted-foreground">
                추천할 태그가 없습니다.
              </p>
            )}

            {tagData.existingTags.length > 0 && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">기존 태그:</p>
                <div className="flex flex-wrap gap-1">
                  {tagData.existingTags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {!tagData.aiConfigured && (
              <p className="text-xs text-muted-foreground bg-secondary/50 p-2 rounded">
                AI API 키를 설정하면 더 정확한 태그를 추천받을 수 있습니다.
              </p>
            )}
          </div>
        )}

        {/* 안내 메시지 */}
        {!summaryData && !quizData && !tagData && (
          <p className="text-sm text-muted-foreground text-center py-2">
            AI 도우미로 개념 요약을 생성하거나 복습 퀴즈를 만들어보세요.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
