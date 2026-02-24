"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Brain,
  Flame,
  List,
  Grid,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CalendarEventItem } from "./calendar-event";
import { useCalendarEvents, CalendarEvent } from "@/hooks/use-calendar-events";
import { useStreaks } from "@/hooks";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
  addWeeks,
  subWeeks,
} from "date-fns";
import { ko } from "date-fns/locale";
import { toDateString } from "@/lib/utils";
import { cn } from "@/lib/utils";

type ViewMode = "month" | "week";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export function IntegratedCalendar() {
  const router = useRouter();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>("month");

  const { events, getEventsForDate, isLoading } = useCalendarEvents();
  const { data: streaks } = useStreaks();

  // 캘린더 날짜 계산
  const calendarDays = useMemo(() => {
    if (viewMode === "month") {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(currentDate);
      const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 });
      const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
      return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
    } else {
      const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 });
      const weekEnd = endOfWeek(currentDate, { weekStartsOn: 0 });
      return eachDayOfInterval({ start: weekStart, end: weekEnd });
    }
  }, [currentDate, viewMode]);

  const goToPrevious = () => {
    if (viewMode === "month") {
      setCurrentDate(subMonths(currentDate, 1));
    } else {
      setCurrentDate(subWeeks(currentDate, 1));
    }
  };

  const goToNext = () => {
    if (viewMode === "month") {
      setCurrentDate(addMonths(currentDate, 1));
    } else {
      setCurrentDate(addWeeks(currentDate, 1));
    }
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(new Date());
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
  };

  const handleEventClick = (event: CalendarEvent) => {
    if (event.type === "daily") {
      router.push(`/daily?date=${event.date}`);
    } else {
      router.push("/flashcards");
    }
  };

  const selectedDateEvents = getEventsForDate(selectedDate);

  // 통계 계산
  const stats = useMemo(() => {
    let dailyCount = 0;
    let flashcardCount = 0;

    events.forEach((evts) => {
      evts.forEach((e) => {
        if (e.type === "daily") dailyCount++;
        if (e.type === "flashcard") flashcardCount += e.metadata?.dueCount || 1;
      });
    });

    return { dailyCount, flashcardCount };
  }, [events]);

  const headerText = useMemo(() => {
    if (viewMode === "month") {
      return format(currentDate, "yyyy년 M월", { locale: ko });
    } else {
      const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 });
      const weekEnd = endOfWeek(currentDate, { weekStartsOn: 0 });
      return `${format(weekStart, "M/d")} - ${format(weekEnd, "M/d")}`;
    }
  }, [currentDate, viewMode]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* 캘린더 */}
      <div className="lg:col-span-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={goToPrevious}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <CardTitle className="text-lg min-w-[140px] text-center">
                  {headerText}
                </CardTitle>
                <Button variant="ghost" size="sm" onClick={goToNext}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex items-center gap-2">
                {streaks && (
                  <Badge className="bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400">
                    <Flame className="h-3 w-3 mr-1" />
                    {streaks.currentStreak}일 연속
                  </Badge>
                )}
                <div className="flex border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                  <button
                    onClick={() => setViewMode("month")}
                    className={cn(
                      "p-1.5 transition-colors",
                      viewMode === "month"
                        ? "bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400"
                        : "hover:bg-gray-100 dark:hover:bg-gray-800"
                    )}
                    title="월간 보기"
                  >
                    <Grid className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setViewMode("week")}
                    className={cn(
                      "p-1.5 transition-colors",
                      viewMode === "week"
                        ? "bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400"
                        : "hover:bg-gray-100 dark:hover:bg-gray-800"
                    )}
                    title="주간 보기"
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
                <Button variant="outline" size="sm" onClick={goToToday}>
                  오늘
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            {isLoading ? (
              <div className="h-64 flex items-center justify-center">
                <div className="animate-spin h-8 w-8 border-2 border-blue-500 border-t-transparent rounded-full" />
              </div>
            ) : (
              <>
                {/* 요일 헤더 */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {WEEKDAYS.map((day, index) => (
                    <div
                      key={day}
                      className={cn(
                        "text-center text-sm font-medium py-2",
                        index === 0
                          ? "text-red-500"
                          : index === 6
                          ? "text-blue-500"
                          : "text-gray-500 dark:text-gray-400"
                      )}
                    >
                      {day}
                    </div>
                  ))}
                </div>

                {/* 날짜 그리드 */}
                <div className={cn(
                  "grid grid-cols-7 gap-1",
                  viewMode === "week" && "min-h-[200px]"
                )}>
                  {calendarDays.map((day) => {
                    const dateStr = toDateString(day);
                    const dayEvents = getEventsForDate(day);
                    const isCurrentMonth = isSameMonth(day, currentDate);
                    const isSelected = isSameDay(day, selectedDate);
                    const isToday = isSameDay(day, new Date());
                    const dayOfWeek = day.getDay();

                    const hasDailyNote = dayEvents.some((e) => e.type === "daily");
                    const hasFlashcard = dayEvents.some((e) => e.type === "flashcard");

                    return (
                      <button
                        key={dateStr}
                        onClick={() => handleDateClick(day)}
                        className={cn(
                          "relative p-2 rounded-lg text-sm transition-colors",
                          viewMode === "week" ? "min-h-[150px] flex flex-col" : "aspect-square",
                          !isCurrentMonth && viewMode === "month" && "text-gray-300 dark:text-gray-600",
                          isSelected && "bg-blue-500 text-white",
                          isToday && !isSelected && "ring-2 ring-blue-500",
                          !isSelected && "hover:bg-gray-100 dark:hover:bg-gray-800",
                          !isSelected && dayOfWeek === 0 && isCurrentMonth && "text-red-500",
                          !isSelected && dayOfWeek === 6 && isCurrentMonth && "text-blue-500"
                        )}
                      >
                        <span className="block mb-1">{format(day, "d")}</span>

                        {/* 이벤트 표시 (월간 뷰) */}
                        {viewMode === "month" && (hasDailyNote || hasFlashcard) && (
                          <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5">
                            {hasDailyNote && (
                              <div
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  isSelected ? "bg-white/80" : "bg-blue-500"
                                )}
                              />
                            )}
                            {hasFlashcard && (
                              <div
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  isSelected ? "bg-white/80" : "bg-purple-500"
                                )}
                              />
                            )}
                          </div>
                        )}

                        {/* 이벤트 표시 (주간 뷰) */}
                        {viewMode === "week" && dayEvents.length > 0 && (
                          <div className="flex-1 space-y-1 mt-1">
                            {dayEvents.map((event) => (
                              <CalendarEventItem
                                key={event.id}
                                event={event}
                                compact
                                onClick={() => handleEventClick(event)}
                              />
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* 범례 */}
                <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <div className="h-2 w-2 rounded-full bg-blue-500" />
                    <span>일간 노트</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <div className="h-2 w-2 rounded-full bg-purple-500" />
                    <span>플래시카드 복습</span>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 사이드바: 선택된 날짜의 이벤트 */}
      <div className="space-y-4">
        {/* 통계 */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {stats.dailyCount}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">일간 노트</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                <Brain className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {stats.flashcardCount}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">복습 예정</p>
              </div>
            </div>
          </Card>
        </div>

        {/* 선택된 날짜 이벤트 */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              {format(selectedDate, "M월 d일 (EEE)", { locale: ko })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedDateEvents.length === 0 ? (
              <div className="py-8 text-center text-gray-500 dark:text-gray-400">
                <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">일정이 없습니다</p>
              </div>
            ) : (
              <div className="space-y-2">
                {selectedDateEvents.map((event) => (
                  <CalendarEventItem
                    key={event.id}
                    event={event}
                    onClick={() => handleEventClick(event)}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
