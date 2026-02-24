"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useConcepts, useDailyNotes } from "@/hooks";
import { format, subDays, eachDayOfInterval, getDay, differenceInDays } from "date-fns";
import { ko } from "date-fns/locale";
import { Flame } from "lucide-react";

export function StreakCalendar() {
  const { data: concepts } = useConcepts();
  const { data: dailyNotes } = useDailyNotes(90);

  // 활동 히트맵 데이터 (최근 12주)
  const { heatmapData, maxActivity, currentStreak, totalActiveDays } = useMemo(() => {
    if (!concepts && !dailyNotes) {
      return { heatmapData: [], maxActivity: 0, currentStreak: 0, totalActiveDays: 0 };
    }

    const today = new Date();
    const startDate = subDays(today, 84); // 12주 = 84일
    const days = eachDayOfInterval({ start: startDate, end: today });

    // 날짜별 활동 계산
    const activityMap = new Map<string, number>();

    concepts?.forEach((c) => {
      const date = format(new Date(c.createdAt), "yyyy-MM-dd");
      activityMap.set(date, (activityMap.get(date) || 0) + 1);
    });

    dailyNotes?.forEach((n) => {
      const date = format(new Date(n.date), "yyyy-MM-dd");
      activityMap.set(date, (activityMap.get(date) || 0) + 1);
    });

    let max = 0;
    const data = days.map((day) => {
      const dateStr = format(day, "yyyy-MM-dd");
      const count = activityMap.get(dateStr) || 0;
      if (count > max) max = count;
      return {
        date: dateStr,
        displayDate: format(day, "M월 d일", { locale: ko }),
        count,
        dayOfWeek: getDay(day),
        weekIndex: Math.floor(differenceInDays(day, startDate) / 7),
      };
    });

    // 현재 스트릭 계산
    let streak = 0;
    for (let i = days.length - 1; i >= 0; i--) {
      const dateStr = format(days[i], "yyyy-MM-dd");
      if (activityMap.get(dateStr) && activityMap.get(dateStr)! > 0) {
        streak++;
      } else if (i === days.length - 1) {
        // 오늘 활동 없어도 어제까지 카운트
        continue;
      } else {
        break;
      }
    }

    // 총 활동일 수
    const activeDays = Array.from(activityMap.values()).filter((v) => v > 0).length;

    return { heatmapData: data, maxActivity: max, currentStreak: streak, totalActiveDays: activeDays };
  }, [concepts, dailyNotes]);

  // 색상 계산
  const getColor = (count: number) => {
    if (count === 0) return "bg-gray-100 dark:bg-gray-700";
    if (maxActivity === 0) return "bg-gray-100 dark:bg-gray-700";

    const intensity = count / maxActivity;
    if (intensity <= 0.25) return "bg-green-200 dark:bg-green-900";
    if (intensity <= 0.5) return "bg-green-400 dark:bg-green-700";
    if (intensity <= 0.75) return "bg-green-500 dark:bg-green-600";
    return "bg-green-600 dark:bg-green-500";
  };

  const weekDays = ["일", "월", "화", "수", "목", "금", "토"];

  return (
    <Card className="dark:bg-gray-800 dark:border-gray-700">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg dark:text-white flex items-center gap-2">
            <Flame className="h-5 w-5 text-orange-500" />
            학습 스트릭
          </CardTitle>
          <div className="flex items-center gap-4 text-sm">
            <div className="text-center">
              <p className="text-xl font-bold text-orange-600 dark:text-orange-400">
                {currentStreak}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">연속</p>
            </div>
            <div className="text-center">
              <p className="text-xl font-bold text-green-600 dark:text-green-400">
                {totalActiveDays}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">총 활동일</p>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex gap-1">
          {/* 요일 라벨 */}
          <div className="flex flex-col gap-1 mr-1">
            {weekDays.map((day, i) => (
              <div
                key={day}
                className="h-3 text-[10px] text-gray-400 dark:text-gray-500 flex items-center justify-end"
                style={{ visibility: i % 2 === 0 ? "visible" : "hidden" }}
              >
                {day}
              </div>
            ))}
          </div>

          {/* 히트맵 */}
          <div className="flex gap-1 overflow-x-auto">
            {Array.from({ length: 12 }, (_, weekIndex) => (
              <div key={weekIndex} className="flex flex-col gap-1">
                {Array.from({ length: 7 }, (_, dayIndex) => {
                  const dayData = heatmapData.find(
                    (d) => d.weekIndex === weekIndex && d.dayOfWeek === dayIndex
                  );
                  return (
                    <div
                      key={dayIndex}
                      className={`w-3 h-3 rounded-sm ${getColor(dayData?.count || 0)} transition-colors cursor-default`}
                      title={dayData ? `${dayData.displayDate}: ${dayData.count}개 활동` : ""}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* 범례 */}
        <div className="flex items-center justify-end gap-1 mt-3 text-xs text-gray-500 dark:text-gray-400">
          <span>적음</span>
          <div className="flex gap-0.5">
            <div className="w-3 h-3 rounded-sm bg-gray-100 dark:bg-gray-700" />
            <div className="w-3 h-3 rounded-sm bg-green-200 dark:bg-green-900" />
            <div className="w-3 h-3 rounded-sm bg-green-400 dark:bg-green-700" />
            <div className="w-3 h-3 rounded-sm bg-green-500 dark:bg-green-600" />
            <div className="w-3 h-3 rounded-sm bg-green-600 dark:bg-green-500" />
          </div>
          <span>많음</span>
        </div>
      </CardContent>
    </Card>
  );
}
