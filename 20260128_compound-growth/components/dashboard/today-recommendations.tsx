"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles, Lightbulb, Brain, Clock, MessageCircle, ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useConcepts, useDueFlashcards } from "@/hooks";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";

export function TodayRecommendations() {
  const router = useRouter();
  const { data: concepts } = useConcepts();
  const { data: dueFlashcards } = useDueFlashcards();

  // 오래된 개념 (30일 이상 업데이트 안 된 개념)
  const staleConcepts = useMemo(() => {
    if (!concepts) return [];

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    return concepts
      .filter((c) => new Date(c.updatedAt) < thirtyDaysAgo)
      .sort((a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime())
      .slice(0, 3);
  }, [concepts]);

  // 씨앗 상태인 개념 (성장시킬 개념)
  const seedlingConcepts = useMemo(() => {
    if (!concepts) return [];
    return concepts
      .filter((c) => c.status === "seedling")
      .slice(0, 3);
  }, [concepts]);

  // 소크라테스 질문이 필요한 개념
  const needsSocratesConcepts = useMemo(() => {
    if (!concepts) return [];
    // 개념 중 소크라테스 로그가 없는 것
    return concepts
      .filter((c) => c.status !== "evergreen")
      .slice(0, 3);
  }, [concepts]);

  const hasRecommendations =
    staleConcepts.length > 0 ||
    seedlingConcepts.length > 0 ||
    (dueFlashcards && dueFlashcards.length > 0);

  if (!hasRecommendations) {
    return null;
  }

  return (
    <Card className="dark:bg-gray-800 dark:border-gray-700">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2 dark:text-white">
          <Sparkles className="h-5 w-5 text-amber-500" />
          오늘의 추천
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 복습 알림 */}
        {dueFlashcards && dueFlashcards.length > 0 && (
          <div className="p-3 bg-pink-50 dark:bg-pink-900/20 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Brain className="h-4 w-4 text-pink-600 dark:text-pink-400" />
                <span className="text-sm font-medium text-pink-700 dark:text-pink-300">
                  복습할 플래시카드 {dueFlashcards.length}개
                </span>
              </div>
              <Link href="/flashcards">
                <Button size="sm" variant="ghost" className="text-pink-600 dark:text-pink-400">
                  복습하기
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* 오래된 개념 복습 */}
        {staleConcepts.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <Clock className="h-4 w-4" />
              <span>오래 전에 본 개념</span>
            </div>
            <div className="space-y-1">
              {staleConcepts.map((concept) => (
                <Link
                  key={concept.id}
                  href={`/concepts/${concept.id}`}
                  className="flex items-center justify-between p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Lightbulb className="h-4 w-4 text-gray-400" />
                    <span className="text-sm dark:text-gray-200">{concept.title}</span>
                  </div>
                  <span className="text-xs text-gray-400">
                    {formatDistanceToNow(new Date(concept.updatedAt), {
                      addSuffix: true,
                      locale: ko,
                    })}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* 성장시킬 개념 */}
        {seedlingConcepts.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <span>🌱</span>
              <span>성장시킬 씨앗 개념</span>
            </div>
            <div className="space-y-1">
              {seedlingConcepts.map((concept) => (
                <div
                  key={concept.id}
                  className="flex items-center justify-between p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors group"
                >
                  <Link
                    href={`/concepts/${concept.id}`}
                    className="flex items-center gap-2 flex-1"
                  >
                    <span className="text-sm dark:text-gray-200">{concept.title}</span>
                  </Link>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs text-teal-600 hover:text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-900/30 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => {
                        e.preventDefault();
                        router.push(`/socrates?conceptId=${concept.id}`);
                      }}
                    >
                      <MessageCircle className="h-3 w-3 mr-1" />
                      소크라테스
                      <ArrowRight className="h-3 w-3 ml-1" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
