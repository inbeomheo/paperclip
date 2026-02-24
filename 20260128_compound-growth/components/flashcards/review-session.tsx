"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  RotateCcw,
  ChevronRight,
  Check,
  X,
  Brain,
  Trophy,
  Lightbulb,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useDueFlashcards, useReviewFlashcard } from "@/hooks";
import type { ReviewQuality, Flashcard } from "@/types";

// SM-2 응답 버튼
const QUALITY_OPTIONS: Array<{
  value: ReviewQuality;
  label: string;
  description: string;
  color: string;
  icon: typeof Check;
}> = [
  {
    value: 0,
    label: "완전 까먹음",
    description: "전혀 기억 안남",
    color: "bg-red-500 hover:bg-red-600",
    icon: X,
  },
  {
    value: 1,
    label: "틀림",
    description: "보고 나서 기억남",
    color: "bg-orange-500 hover:bg-orange-600",
    icon: X,
  },
  {
    value: 2,
    label: "어려움",
    description: "많이 고민함",
    color: "bg-amber-500 hover:bg-amber-600",
    icon: X,
  },
  {
    value: 3,
    label: "어렵게 맞음",
    description: "힘들게 떠올림",
    color: "bg-yellow-500 hover:bg-yellow-600",
    icon: Check,
  },
  {
    value: 4,
    label: "맞음",
    description: "잠깐 고민함",
    color: "bg-lime-500 hover:bg-lime-600",
    icon: Check,
  },
  {
    value: 5,
    label: "쉬움",
    description: "바로 떠올림",
    color: "bg-green-500 hover:bg-green-600",
    icon: Check,
  },
];

export function ReviewSession() {
  const router = useRouter();
  const { data: flashcards, isLoading } = useDueFlashcards();
  const reviewMutation = useReviewFlashcard();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [sessionStats, setSessionStats] = useState({
    reviewed: 0,
    correct: 0,
    incorrect: 0,
  });

  const currentCard = useMemo(() => {
    if (!flashcards || flashcards.length === 0) return null;
    return flashcards[currentIndex] as Flashcard | undefined;
  }, [flashcards, currentIndex]);

  const isSessionComplete = !currentCard && sessionStats.reviewed > 0;

  const handleReview = async (quality: ReviewQuality) => {
    if (!currentCard) return;

    try {
      const result = await reviewMutation.mutateAsync({
        id: currentCard.id,
        quality,
      });

      setSessionStats((prev) => ({
        reviewed: prev.reviewed + 1,
        correct: prev.correct + (result.result.isCorrect ? 1 : 0),
        incorrect: prev.incorrect + (result.result.isCorrect ? 0 : 1),
      }));

      // 다음 카드로
      setCurrentIndex((prev) => prev + 1);
      setShowAnswer(false);
    } catch (error) {
      console.error("Failed to review:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-gray-400">로딩 중...</div>
      </div>
    );
  }

  // 복습할 카드가 없음
  if (!flashcards || flashcards.length === 0) {
    return (
      <div className="text-center py-20">
        <Trophy className="h-16 w-16 mx-auto text-amber-400 mb-4" />
        <h2 className="text-xl font-bold mb-2 dark:text-white">오늘 복습 완료!</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">
          복습할 플래시카드가 없습니다.
        </p>
        <Button onClick={() => router.push("/flashcards/manage")}>
          플래시카드 관리
        </Button>
      </div>
    );
  }

  // 세션 완료
  if (isSessionComplete) {
    const accuracy =
      sessionStats.reviewed > 0
        ? Math.round((sessionStats.correct / sessionStats.reviewed) * 100)
        : 0;

    return (
      <div className="text-center py-20 max-w-md mx-auto">
        <Trophy className="h-16 w-16 mx-auto text-amber-400 mb-4" />
        <h2 className="text-2xl font-bold mb-2 dark:text-white">세션 완료!</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">
          오늘의 복습을 마쳤습니다.
        </p>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-2xl font-bold text-blue-600">{sessionStats.reviewed}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">복습</p>
          </div>
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-2xl font-bold text-green-600">{sessionStats.correct}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">정답</p>
          </div>
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-2xl font-bold text-amber-600">{accuracy}%</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">정확도</p>
          </div>
        </div>

        <div className="flex gap-2 justify-center">
          <Button variant="outline" onClick={() => window.location.reload()}>
            <RotateCcw className="h-4 w-4 mr-2" />
            다시 복습
          </Button>
          <Button onClick={() => router.push("/")}>대시보드로</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* 진행 상황 */}
      <div className="flex items-center justify-between mb-6">
        <Badge variant="secondary" className="flex items-center gap-1">
          <Brain className="h-3 w-3" />
          {currentIndex + 1} / {flashcards.length}
        </Badge>
        <div className="flex gap-2 text-sm">
          <span className="text-green-600">
            <Check className="h-4 w-4 inline" /> {sessionStats.correct}
          </span>
          <span className="text-red-600">
            <X className="h-4 w-4 inline" /> {sessionStats.incorrect}
          </span>
        </div>
      </div>

      {/* 플래시카드 */}
      <Card className="mb-6">
        <CardContent className="p-8">
          {/* 연결된 개념 */}
          {currentCard?.concept && (
            <div className="mb-4">
              <Badge variant="outline" className="text-xs">
                <Lightbulb className="h-3 w-3 mr-1" />
                {currentCard.concept.title}
              </Badge>
            </div>
          )}

          {/* 앞면 (질문) */}
          <div className="text-center mb-8">
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-2">질문</p>
            <p className="text-xl font-medium dark:text-white whitespace-pre-wrap">
              {currentCard?.front}
            </p>
          </div>

          {/* 뒷면 (답변) - 클릭해서 공개 */}
          {!showAnswer ? (
            <Button
              onClick={() => setShowAnswer(true)}
              variant="outline"
              className="w-full h-auto py-8"
            >
              <span className="text-gray-400">답 보기</span>
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          ) : (
            <div className="text-center p-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <p className="text-xs text-blue-400 dark:text-blue-300 mb-2">답변</p>
              <p className="text-lg text-blue-800 dark:text-blue-200 whitespace-pre-wrap">
                {currentCard?.back}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 응답 버튼 */}
      {showAnswer && (
        <div className="space-y-3">
          <p className="text-sm text-center text-gray-500 dark:text-gray-400 mb-2">
            얼마나 잘 기억했나요?
          </p>
          <div className="grid grid-cols-3 gap-2">
            {QUALITY_OPTIONS.map((option) => (
              <Button
                key={option.value}
                onClick={() => handleReview(option.value)}
                disabled={reviewMutation.isPending}
                className={`${option.color} text-white flex flex-col h-auto py-3`}
              >
                <option.icon className="h-4 w-4 mb-1" />
                <span className="text-sm font-medium">{option.label}</span>
                <span className="text-xs opacity-80">{option.description}</span>
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
