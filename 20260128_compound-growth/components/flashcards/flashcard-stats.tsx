"use client";

import { Brain, Calendar, TrendingUp, Layers, Target, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useFlashcardStats } from "@/hooks/use-flashcards";
import { format, parseISO } from "date-fns";
import { ko } from "date-fns/locale";

export function FlashcardStats() {
  const { data: stats, isLoading } = useFlashcardStats();

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const { summary, upcomingReviews, intervalDistribution } = stats;

  // 간격 분포 차트 데이터
  const intervalLabels = [
    { key: "day0", label: "신규" },
    { key: "day1", label: "1일" },
    { key: "day2to6", label: "2-6일" },
    { key: "day7to13", label: "1-2주" },
    { key: "day14to30", label: "2-4주" },
    { key: "day31plus", label: "1개월+" },
  ];

  const maxInterval = Math.max(
    ...Object.values(intervalDistribution)
  );

  return (
    <div className="space-y-6">
      {/* 요약 카드 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <Layers className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">전체 카드</p>
                <p className="text-2xl font-bold dark:text-white">{summary.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                <Clock className="h-5 w-5 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">오늘 복습</p>
                <p className="text-2xl font-bold dark:text-white">{summary.dueToday}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <Target className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">마스터</p>
                <p className="text-2xl font-bold dark:text-white">{summary.masteredCards}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <TrendingUp className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">기억률</p>
                <p className="text-2xl font-bold dark:text-white">{summary.retentionRate}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 상세 통계 */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* 향후 7일 복습 일정 */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              향후 7일 복습 일정
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {upcomingReviews.map((day, index) => {
                const date = parseISO(day.date);
                const isToday = index === 0;
                const barWidth = summary.total > 0 ? (day.count / summary.total) * 100 : 0;

                return (
                  <div key={day.date} className="flex items-center gap-3">
                    <span className={`text-xs w-16 ${isToday ? "font-bold text-blue-600 dark:text-blue-400" : "text-gray-500 dark:text-gray-400"}`}>
                      {isToday ? "오늘" : format(date, "M/d (EEE)", { locale: ko })}
                    </span>
                    <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-4 overflow-hidden">
                      <div
                        className={`h-full ${isToday ? "bg-blue-500" : "bg-gray-400 dark:bg-gray-500"}`}
                        style={{ width: `${Math.max(barWidth, 2)}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium w-8 text-right dark:text-white">
                      {day.count}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* 간격 분포 */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Brain className="h-4 w-4" />
              간격 분포
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {intervalLabels.map(({ key, label }) => {
                const count = intervalDistribution[key as keyof typeof intervalDistribution];
                const barWidth = maxInterval > 0 ? (count / maxInterval) * 100 : 0;

                return (
                  <div key={key} className="flex items-center gap-3">
                    <span className="text-xs text-gray-500 dark:text-gray-400 w-16">
                      {label}
                    </span>
                    <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-4 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-400 to-blue-600"
                        style={{ width: `${Math.max(barWidth, 2)}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium w-8 text-right dark:text-white">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 카드 상태 요약 */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">카드 상태 분포</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-8 rounded-lg overflow-hidden">
            {summary.newCards > 0 && (
              <div
                className="bg-blue-500 flex items-center justify-center"
                style={{ width: `${(summary.newCards / summary.total) * 100}%` }}
              >
                {summary.newCards > 5 && (
                  <span className="text-xs text-white font-medium">
                    신규 {summary.newCards}
                  </span>
                )}
              </div>
            )}
            {summary.learningCards > 0 && (
              <div
                className="bg-orange-500 flex items-center justify-center"
                style={{ width: `${(summary.learningCards / summary.total) * 100}%` }}
              >
                {summary.learningCards > 5 && (
                  <span className="text-xs text-white font-medium">
                    학습 중 {summary.learningCards}
                  </span>
                )}
              </div>
            )}
            {summary.masteredCards > 0 && (
              <div
                className="bg-green-500 flex items-center justify-center"
                style={{ width: `${(summary.masteredCards / summary.total) * 100}%` }}
              >
                {summary.masteredCards > 5 && (
                  <span className="text-xs text-white font-medium">
                    마스터 {summary.masteredCards}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="flex justify-center gap-6 mt-3 text-xs">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-blue-500 rounded" />
              <span className="text-gray-600 dark:text-gray-400">신규</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-orange-500 rounded" />
              <span className="text-gray-600 dark:text-gray-400">학습 중</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-green-500 rounded" />
              <span className="text-gray-600 dark:text-gray-400">마스터</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
