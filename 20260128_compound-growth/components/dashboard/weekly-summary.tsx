"use client";

import { useMemo } from "react";
import { TrendingUp, TrendingDown, Minus, Target, BookOpen, GitBranch, Brain, Flame } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useConcepts, useRelations, useDailyNotes, useDueFlashcards } from "@/hooks";
import { subDays, isAfter, startOfWeek, endOfWeek, format } from "date-fns";
import { ko } from "date-fns/locale";

interface WeeklyMetric {
  label: string;
  current: number;
  previous: number;
  icon: typeof BookOpen;
  color: string;
}

export function WeeklySummary() {
  const { data: concepts } = useConcepts();
  const { data: relations } = useRelations();
  const { data: dailyNotes } = useDailyNotes(14); // 2주치
  const { data: dueFlashcards } = useDueFlashcards();

  const weeklyStats = useMemo(() => {
    const now = new Date();
    const thisWeekStart = startOfWeek(now, { weekStartsOn: 1 }); // 월요일 시작
    const lastWeekStart = subDays(thisWeekStart, 7);
    const lastWeekEnd = subDays(thisWeekStart, 1);

    // 이번 주 개념 수
    const thisWeekConcepts = concepts?.filter(
      (c) => isAfter(new Date(c.createdAt), thisWeekStart)
    ).length || 0;

    // 지난 주 개념 수
    const lastWeekConcepts = concepts?.filter(
      (c) => {
        const date = new Date(c.createdAt);
        return isAfter(date, lastWeekStart) && !isAfter(date, lastWeekEnd);
      }
    ).length || 0;

    // 이번 주 관계 수
    const thisWeekRelations = relations?.filter(
      (r) => isAfter(new Date(r.createdAt), thisWeekStart)
    ).length || 0;

    // 지난 주 관계 수
    const lastWeekRelations = relations?.filter(
      (r) => {
        const date = new Date(r.createdAt);
        return isAfter(date, lastWeekStart) && !isAfter(date, lastWeekEnd);
      }
    ).length || 0;

    // 이번 주 일간 노트 수
    const thisWeekNotes = dailyNotes?.filter(
      (n) => isAfter(new Date(n.date), thisWeekStart)
    ).length || 0;

    // 지난 주 일간 노트 수
    const lastWeekNotes = dailyNotes?.filter(
      (n) => {
        const date = new Date(n.date);
        return isAfter(date, lastWeekStart) && !isAfter(date, lastWeekEnd);
      }
    ).length || 0;

    return {
      concepts: { current: thisWeekConcepts, previous: lastWeekConcepts },
      relations: { current: thisWeekRelations, previous: lastWeekRelations },
      notes: { current: thisWeekNotes, previous: lastWeekNotes },
    };
  }, [concepts, relations, dailyNotes]);

  const metrics: WeeklyMetric[] = [
    {
      label: "새 개념",
      current: weeklyStats.concepts.current,
      previous: weeklyStats.concepts.previous,
      icon: BookOpen,
      color: "text-blue-600 dark:text-blue-400",
    },
    {
      label: "새 연결",
      current: weeklyStats.relations.current,
      previous: weeklyStats.relations.previous,
      icon: GitBranch,
      color: "text-green-600 dark:text-green-400",
    },
    {
      label: "일간 노트",
      current: weeklyStats.notes.current,
      previous: weeklyStats.notes.previous,
      icon: Target,
      color: "text-purple-600 dark:text-purple-400",
    },
  ];

  const getTrendIcon = (current: number, previous: number) => {
    if (current > previous) return <TrendingUp className="h-3 w-3 text-green-500" />;
    if (current < previous) return <TrendingDown className="h-3 w-3 text-red-500" />;
    return <Minus className="h-3 w-3 text-gray-400" />;
  };

  const getTrendText = (current: number, previous: number) => {
    const diff = current - previous;
    if (diff > 0) return `+${diff}`;
    if (diff < 0) return `${diff}`;
    return "±0";
  };

  const getTrendColor = (current: number, previous: number) => {
    if (current > previous) return "text-green-600 dark:text-green-400";
    if (current < previous) return "text-red-600 dark:text-red-400";
    return "text-gray-500 dark:text-gray-400";
  };

  const weekLabel = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "M월 d일", { locale: ko }) + " 주";

  return (
    <Card className="dark:bg-gray-800 dark:border-gray-700">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2 dark:text-white">
            <Flame className="h-5 w-5 text-orange-500" />
            주간 요약
          </CardTitle>
          <span className="text-xs text-gray-500 dark:text-gray-400">{weekLabel}</span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className="flex items-center justify-between p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50"
            >
              <div className="flex items-center gap-2">
                <metric.icon className={`h-4 w-4 ${metric.color}`} />
                <span className="text-sm font-medium dark:text-gray-200">{metric.label}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold dark:text-white">{metric.current}</span>
                <div className={`flex items-center gap-1 text-xs ${getTrendColor(metric.current, metric.previous)}`}>
                  {getTrendIcon(metric.current, metric.previous)}
                  <span>{getTrendText(metric.current, metric.previous)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 복습 알림 */}
        {dueFlashcards && dueFlashcards.length > 0 && (
          <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span className="text-sm text-amber-700 dark:text-amber-300">
                오늘 복습할 카드 {dueFlashcards.length}개
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
