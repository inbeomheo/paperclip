"use client"

import { useState } from "react"
import Link from "next/link"
import { format, parseISO } from "date-fns"
import { ko } from "date-fns/locale"
import {
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Brain,
  Target,
  Calendar,
  TrendingUp,
  Sparkles,
  Link2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useReviewSummary } from "@/hooks/use-review-summary"
import { CONCEPT_STATUS } from "@/lib/constants"
import type { ConceptStatus } from "@/types"

export default function ReviewPage() {
  const [period, setPeriod] = useState<"week" | "month">("week")
  const [offset, setOffset] = useState(0)
  const { data, isLoading } = useReviewSummary(period, offset)

  const formatPeriodLabel = () => {
    if (!data) return ""

    const start = parseISO(data.startDate)
    const end = parseISO(data.endDate)

    if (period === "week") {
      return `${format(start, "M월 d일", { locale: ko })} - ${format(end, "M월 d일", { locale: ko })}`
    } else {
      return format(start, "yyyy년 M월", { locale: ko })
    }
  }

  const getQualityColor = (quality: number) => {
    if (quality >= 4) return "text-green-600"
    if (quality >= 3) return "text-amber-600"
    return "text-red-600"
  }

  const getQualityLabel = (quality: number) => {
    const labels = ["완전히 모름", "거의 모름", "헷갈림", "어렵게 기억", "기억함", "완벽"]
    return labels[quality] || ""
  }

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {period === "week" ? "주간" : "월간"} 리뷰
          </h1>
          <p className="text-muted-foreground">
            학습 진행 상황을 돌아보세요
          </p>
        </div>

        {/* 기간 선택 */}
        <div className="flex gap-2">
          <Button
            variant={period === "week" ? "default" : "outline"}
            onClick={() => {
              setPeriod("week")
              setOffset(0)
            }}
          >
            주간
          </Button>
          <Button
            variant={period === "month" ? "default" : "outline"}
            onClick={() => {
              setPeriod("month")
              setOffset(0)
            }}
          >
            월간
          </Button>
        </div>
      </div>

      {/* 기간 네비게이션 */}
      <div className="flex items-center justify-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setOffset((o) => o + 1)}
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <span className="text-lg font-medium min-w-[200px] text-center">
          {formatPeriodLabel()}
        </span>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setOffset((o) => Math.max(0, o - 1))}
          disabled={offset === 0}
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-10">로딩 중...</div>
      ) : !data ? (
        <div className="text-center py-10 text-muted-foreground">
          데이터를 불러올 수 없습니다.
        </div>
      ) : (
        <>
          {/* 요약 카드 */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  새로운 개념
                </CardTitle>
                <Brain className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {data.summary.newConceptsCount}
                </div>
                <p className="text-xs text-muted-foreground">
                  이번 {period === "week" ? "주" : "달"} 생성
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">복습 횟수</CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {data.summary.reviewsCount}
                </div>
                <p className="text-xs text-muted-foreground">
                  {data.summary.uniqueReviewedConcepts}개 개념 복습
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  평균 복습 품질
                </CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${getQualityColor(data.summary.avgReviewQuality)}`}>
                  {data.summary.avgReviewQuality}/5
                </div>
                <p className="text-xs text-muted-foreground">
                  {getQualityLabel(Math.round(data.summary.avgReviewQuality))}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  새로운 연결
                </CardTitle>
                <Link2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {data.summary.newRelationsCount}
                </div>
                <p className="text-xs text-muted-foreground">
                  개념 간 관계 생성
                </p>
              </CardContent>
            </Card>
          </div>

          {/* 상태별/도메인별 분석 */}
          <div className="grid gap-4 md:grid-cols-2">
            {Object.keys(data.statusCounts).length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5" />
                    상태별 새 개념
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {Object.entries(data.statusCounts).map(([status, count]) => {
                      const statusInfo = CONCEPT_STATUS[status as ConceptStatus]
                      return (
                        <div
                          key={status}
                          className="flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2">
                            <span>{statusInfo?.emoji}</span>
                            <span>{statusInfo?.label}</span>
                          </div>
                          <span className="font-medium">{count}개</span>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {Object.keys(data.domainCounts).length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    도메인별 새 개념
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {Object.entries(data.domainCounts)
                      .sort(([, a], [, b]) => b - a)
                      .slice(0, 5)
                      .map(([domain, count]) => (
                        <div
                          key={domain}
                          className="flex items-center justify-between"
                        >
                          <span>{domain}</span>
                          <span className="font-medium">{count}개</span>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* 새로운 개념 목록 */}
          {data.newConcepts.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5" />
                  새로 추가된 개념
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data.newConcepts.map((concept) => {
                    const status = CONCEPT_STATUS[concept.status as ConceptStatus]
                    return (
                      <Link
                        key={concept.id}
                        href={`/concepts/${concept.id}`}
                        className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-lg">{status?.emoji}</span>
                          <div>
                            <div className="font-medium">{concept.title}</div>
                            {concept.domain && (
                              <div className="text-sm text-muted-foreground">
                                {concept.domain}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {concept.tags?.map((t) => (
                            <Badge
                              key={t.tag.id}
                              variant="secondary"
                              style={{
                                backgroundColor: t.tag.color + "20",
                                color: t.tag.color,
                              }}
                            >
                              {t.tag.name}
                            </Badge>
                          ))}
                          <span className="text-sm text-muted-foreground">
                            {format(new Date(concept.createdAt), "M/d")}
                          </span>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* 일간 노트 요약 */}
          {data.dailyNotes.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  일간 노트 ({data.summary.dailyNotesCount}개)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {data.dailyNotes.slice(0, 5).map((note) => (
                    <Link
                      key={note.id}
                      href={`/daily?date=${format(parseISO(note.date), "yyyy-MM-dd")}`}
                      className="block p-3 rounded-lg border hover:bg-accent transition-colors"
                    >
                      <div className="font-medium mb-1">
                        {format(parseISO(note.date), "M월 d일 (EEEE)", {
                          locale: ko,
                        })}
                      </div>
                      {note.curiosity && (
                        <p className="text-sm text-muted-foreground line-clamp-1">
                          🔍 {note.curiosity}
                        </p>
                      )}
                      {note.insightL5 && (
                        <p className="text-sm text-muted-foreground line-clamp-1">
                          💡 {note.insightL5}
                        </p>
                      )}
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* 데이터 없음 */}
          {data.summary.newConceptsCount === 0 &&
            data.summary.reviewsCount === 0 &&
            data.summary.dailyNotesCount === 0 && (
              <Card>
                <CardContent className="py-10 text-center">
                  <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">
                    이 기간에는 활동이 없습니다.
                  </p>
                </CardContent>
              </Card>
            )}
        </>
      )}
    </div>
  )
}
