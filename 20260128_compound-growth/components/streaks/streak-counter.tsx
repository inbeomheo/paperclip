"use client";

import { Flame, Trophy, Calendar } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useStreaks } from "@/hooks/use-streaks";

export function StreakCounter() {
  const { data: stats, isLoading } = useStreaks();

  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-4">
          <div className="animate-pulse flex items-center gap-4">
            <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-full" />
            <div className="space-y-2">
              <div className="w-20 h-4 bg-gray-200 dark:bg-gray-700 rounded" />
              <div className="w-16 h-3 bg-gray-200 dark:bg-gray-700 rounded" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const currentStreak = stats?.currentStreak || 0;
  const longestStreak = stats?.longestStreak || 0;
  const totalDays = stats?.totalActiveDays || 0;

  // 스트릭에 따른 불꽃 색상
  const getFlameColor = (streak: number) => {
    if (streak >= 100) return "text-purple-500";
    if (streak >= 30) return "text-orange-500";
    if (streak >= 7) return "text-yellow-500";
    return "text-gray-400";
  };

  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`p-3 rounded-full bg-orange-100 dark:bg-orange-900/30 ${getFlameColor(currentStreak)}`}>
              <Flame className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold dark:text-white">
                  {currentStreak}
                </span>
                <span className="text-sm text-gray-500 dark:text-gray-400">일</span>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                연속 학습
              </p>
            </div>
          </div>

          <div className="flex gap-4 text-center">
            <div>
              <div className="flex items-center gap-1 text-amber-500">
                <Trophy className="h-4 w-4" />
                <span className="font-bold">{longestStreak}</span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">최고 기록</p>
            </div>
            <div>
              <div className="flex items-center gap-1 text-blue-500">
                <Calendar className="h-4 w-4" />
                <span className="font-bold">{totalDays}</span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">총 학습일</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
