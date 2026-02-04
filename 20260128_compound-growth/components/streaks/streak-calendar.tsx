"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, subDays, startOfDay, eachDayOfInterval } from "date-fns";
import { ko } from "date-fns/locale";

// 지난 N일간의 활동 데이터 (DailyLog 기반)
export function StreakCalendar({ days = 84 }: { days?: number }) {
  // 활동 데이터 조회
  const { data: activityData } = useQuery<Record<string, boolean>>({
    queryKey: ["activity-calendar", days],
    queryFn: async () => {
      const res = await fetch(`/api/stats/activity?days=${days}`);
      if (!res.ok) return {};
      return res.json();
    },
  });

  // 날짜 배열 생성 (오늘부터 N일 전까지)
  const dateRange = useMemo(() => {
    const today = startOfDay(new Date());
    const start = subDays(today, days - 1);
    return eachDayOfInterval({ start, end: today });
  }, [days]);

  // 주 단위로 그룹화 (GitHub 스타일)
  const weeks = useMemo(() => {
    const result: Date[][] = [];
    let currentWeek: Date[] = [];

    dateRange.forEach((date, index) => {
      currentWeek.push(date);
      if (currentWeek.length === 7 || index === dateRange.length - 1) {
        result.push(currentWeek);
        currentWeek = [];
      }
    });

    return result;
  }, [dateRange]);

  // 활동 레벨 계산 (0-4)
  const getActivityLevel = (date: Date): number => {
    if (!activityData) return 0;
    const key = format(date, "yyyy-MM-dd");
    return activityData[key] ? 1 : 0;
  };

  const levelColors = [
    "bg-gray-100 dark:bg-gray-800",
    "bg-green-300 dark:bg-green-700",
    "bg-green-400 dark:bg-green-600",
    "bg-green-500 dark:bg-green-500",
    "bg-green-600 dark:bg-green-400",
  ];

  const monthLabels = useMemo(() => {
    const labels: { month: string; index: number }[] = [];
    let lastMonth = -1;

    weeks.forEach((week, weekIndex) => {
      const firstDayOfWeek = week[0];
      const month = firstDayOfWeek.getMonth();
      if (month !== lastMonth) {
        labels.push({
          month: format(firstDayOfWeek, "M월", { locale: ko }),
          index: weekIndex,
        });
        lastMonth = month;
      }
    });

    return labels;
  }, [weeks]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
        <span>학습 활동</span>
        <div className="flex items-center gap-1 text-xs">
          <span>적음</span>
          {levelColors.map((color, i) => (
            <div key={i} className={`w-3 h-3 rounded-sm ${color}`} />
          ))}
          <span>많음</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="inline-flex flex-col gap-1">
          {/* 월 라벨 */}
          <div className="flex gap-1 ml-8 text-xs text-gray-400 dark:text-gray-500 mb-1">
            {monthLabels.map((label, i) => (
              <div
                key={i}
                style={{ marginLeft: i === 0 ? 0 : `${(label.index - (monthLabels[i - 1]?.index || 0)) * 14 - 14}px` }}
              >
                {label.month}
              </div>
            ))}
          </div>

          {/* 요일 라벨 + 그리드 */}
          <div className="flex gap-1">
            <div className="flex flex-col gap-1 text-xs text-gray-400 dark:text-gray-500 w-6">
              <span className="h-3"></span>
              <span className="h-3">월</span>
              <span className="h-3"></span>
              <span className="h-3">수</span>
              <span className="h-3"></span>
              <span className="h-3">금</span>
              <span className="h-3"></span>
            </div>

            <div className="flex gap-1">
              {weeks.map((week, weekIndex) => (
                <div key={weekIndex} className="flex flex-col gap-1">
                  {week.map((date, dayIndex) => {
                    const level = getActivityLevel(date);
                    const isToday = format(date, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");

                    return (
                      <div
                        key={dayIndex}
                        className={`w-3 h-3 rounded-sm ${levelColors[level]} ${
                          isToday ? "ring-2 ring-blue-500 ring-offset-1" : ""
                        }`}
                        title={`${format(date, "yyyy년 M월 d일", { locale: ko })}${level > 0 ? " - 활동함" : ""}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
