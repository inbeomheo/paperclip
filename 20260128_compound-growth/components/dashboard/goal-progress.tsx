"use client";

import { useMemo } from "react";
import { Target, BookOpen, Brain, FileText, CheckCircle2, Circle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useConcepts, useDueFlashcards, useDailyNotes, useGoals } from "@/hooks";
import { startOfDay, startOfWeek, isAfter } from "date-fns";

export function GoalProgress() {
  const { goals, isLoaded } = useGoals();
  const { data: concepts } = useConcepts();
  const { data: dueFlashcards } = useDueFlashcards();
  const { data: dailyNotes } = useDailyNotes(7);

  const progress = useMemo(() => {
    if (!isLoaded) return null;

    const today = startOfDay(new Date());
    const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });

    // 오늘 생성된 개념 수
    const todayConcepts = concepts?.filter(
      (c) => isAfter(new Date(c.createdAt), today)
    ).length || 0;

    // 복습 완료한 카드 (dueFlashcards는 아직 복습 안 한 카드)
    // 복습 목표 대비 남은 카드 수로 표시
    const flashcardsReviewed = Math.max(0, goals.dailyFlashcards - (dueFlashcards?.length || 0));

    // 이번 주 작성한 일간 노트 수
    const weeklyNotesCount = dailyNotes?.filter(
      (n) => isAfter(new Date(n.date), weekStart)
    ).length || 0;

    return {
      concepts: {
        current: todayConcepts,
        goal: goals.dailyConcepts,
        completed: todayConcepts >= goals.dailyConcepts,
      },
      flashcards: {
        current: flashcardsReviewed,
        goal: goals.dailyFlashcards,
        remaining: dueFlashcards?.length || 0,
        completed: (dueFlashcards?.length || 0) === 0,
      },
      notes: {
        current: weeklyNotesCount,
        goal: goals.weeklyNotes,
        completed: weeklyNotesCount >= goals.weeklyNotes,
      },
    };
  }, [isLoaded, goals, concepts, dueFlashcards, dailyNotes]);

  if (!isLoaded || !progress) {
    return (
      <Card className="dark:bg-gray-800 dark:border-gray-700 animate-pulse">
        <CardContent className="p-6">
          <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded" />
        </CardContent>
      </Card>
    );
  }

  const allCompleted = progress.concepts.completed && progress.flashcards.completed && progress.notes.completed;

  return (
    <Card className="dark:bg-gray-800 dark:border-gray-700">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2 dark:text-white">
          <Target className="h-5 w-5 text-blue-500" />
          오늘의 목표
          {allCompleted && (
            <span className="ml-auto text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
              <CheckCircle2 className="h-4 w-4" />
              완료!
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* 개념 목표 */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              {progress.concepts.completed ? (
                <CheckCircle2 className="h-4 w-4 text-green-500" />
              ) : (
                <Circle className="h-4 w-4 text-gray-300 dark:text-gray-600" />
              )}
              <BookOpen className="h-4 w-4 text-blue-500" />
              <span className="dark:text-gray-200">새 개념</span>
            </div>
            <span className={progress.concepts.completed ? "text-green-600 dark:text-green-400 font-medium" : "text-gray-600 dark:text-gray-400"}>
              {progress.concepts.current} / {progress.concepts.goal}
            </span>
          </div>
          <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${progress.concepts.completed ? "bg-green-500" : "bg-blue-500"}`}
              style={{ width: `${Math.min(100, (progress.concepts.current / progress.concepts.goal) * 100)}%` }}
            />
          </div>
        </div>

        {/* 플래시카드 목표 */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              {progress.flashcards.completed ? (
                <CheckCircle2 className="h-4 w-4 text-green-500" />
              ) : (
                <Circle className="h-4 w-4 text-gray-300 dark:text-gray-600" />
              )}
              <Brain className="h-4 w-4 text-pink-500" />
              <span className="dark:text-gray-200">플래시카드</span>
            </div>
            <span className={progress.flashcards.completed ? "text-green-600 dark:text-green-400 font-medium" : "text-gray-600 dark:text-gray-400"}>
              {progress.flashcards.remaining > 0 ? `${progress.flashcards.remaining}개 남음` : "완료!"}
            </span>
          </div>
          <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${progress.flashcards.completed ? "bg-green-500" : "bg-pink-500"}`}
              style={{ width: `${progress.flashcards.completed ? 100 : Math.max(0, 100 - (progress.flashcards.remaining / progress.flashcards.goal) * 100)}%` }}
            />
          </div>
        </div>

        {/* 주간 노트 목표 */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              {progress.notes.completed ? (
                <CheckCircle2 className="h-4 w-4 text-green-500" />
              ) : (
                <Circle className="h-4 w-4 text-gray-300 dark:text-gray-600" />
              )}
              <FileText className="h-4 w-4 text-purple-500" />
              <span className="dark:text-gray-200">주간 노트</span>
            </div>
            <span className={progress.notes.completed ? "text-green-600 dark:text-green-400 font-medium" : "text-gray-600 dark:text-gray-400"}>
              {progress.notes.current} / {progress.notes.goal}일
            </span>
          </div>
          <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${progress.notes.completed ? "bg-green-500" : "bg-purple-500"}`}
              style={{ width: `${Math.min(100, (progress.notes.current / progress.notes.goal) * 100)}%` }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
