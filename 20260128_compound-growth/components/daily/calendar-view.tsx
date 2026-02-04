"use client";

import { useState, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Circle,
  Flame,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useDailyNotes } from "@/hooks";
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
} from "date-fns";
import { ko } from "date-fns/locale";
import { toDateString, calculateFlywheelCompletion } from "@/lib/utils";
import type { FlywheelProgress } from "@/types";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

interface CalendarViewProps {
  onSelectDate: (date: Date) => void;
  selectedDate: Date;
}

export function CalendarView({ onSelectDate, selectedDate }: CalendarViewProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const { data: dailyNotes } = useDailyNotes(100);

  // 날짜별 노트 매핑
  const notesByDate = useMemo(() => {
    const map = new Map<string, { hasNote: boolean; completion: number }>();
    dailyNotes?.forEach((note) => {
      const dateStr = toDateString(new Date(note.date));
      const completion = calculateFlywheelCompletion(
        note.flywheelProgress as FlywheelProgress | null
      );
      map.set(dateStr, { hasNote: true, completion });
    });
    return map;
  }, [dailyNotes]);

  // 캘린더 날짜 계산
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 });
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });

    return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  }, [currentMonth]);

  const goToPreviousMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const goToNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const goToToday = () => {
    setCurrentMonth(new Date());
    onSelectDate(new Date());
  };

  const handleDateClick = (date: Date) => {
    if (date > new Date()) return; // 미래 날짜 클릭 방지
    onSelectDate(date);
  };

  // 스트릭 계산
  const currentStreak = useMemo(() => {
    if (!dailyNotes || dailyNotes.length === 0) return 0;

    const today = new Date();
    let streak = 0;
    let checkDate = today;

    while (true) {
      const dateStr = toDateString(checkDate);
      if (notesByDate.has(dateStr)) {
        streak++;
        checkDate = new Date(checkDate);
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return streak;
  }, [dailyNotes, notesByDate]);

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={goToPreviousMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="text-lg min-w-[120px] text-center">
              {format(currentMonth, "yyyy년 M월", { locale: ko })}
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={goToNextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Badge className="bg-orange-100 text-orange-800">
              <Flame className="h-3 w-3 mr-1" />
              {currentStreak}일 연속
            </Badge>
            <Button variant="outline" size="sm" onClick={goToToday}>
              오늘
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* 요일 헤더 */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {WEEKDAYS.map((day, index) => (
            <div
              key={day}
              className={`text-center text-sm font-medium py-2 ${
                index === 0 ? "text-red-500" : index === 6 ? "text-blue-500" : "text-gray-500"
              }`}
            >
              {day}
            </div>
          ))}
        </div>

        {/* 날짜 그리드 */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day) => {
            const dateStr = toDateString(day);
            const noteInfo = notesByDate.get(dateStr);
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const isSelected = isSameDay(day, selectedDate);
            const isToday = isSameDay(day, new Date());
            const isFuture = day > new Date();
            const dayOfWeek = day.getDay();

            return (
              <button
                key={dateStr}
                onClick={() => handleDateClick(day)}
                disabled={isFuture}
                className={`
                  relative aspect-square p-1 rounded-lg text-sm transition-colors
                  ${!isCurrentMonth ? "text-gray-300" : ""}
                  ${isSelected ? "bg-blue-500 text-white" : ""}
                  ${isToday && !isSelected ? "ring-2 ring-blue-500" : ""}
                  ${isFuture ? "cursor-not-allowed opacity-50" : "hover:bg-gray-100"}
                  ${!isSelected && dayOfWeek === 0 && isCurrentMonth ? "text-red-500" : ""}
                  ${!isSelected && dayOfWeek === 6 && isCurrentMonth ? "text-blue-500" : ""}
                `}
              >
                <span className="block">{format(day, "d")}</span>
                {noteInfo && isCurrentMonth && (
                  <div className="absolute bottom-1 left-1/2 -translate-x-1/2">
                    {noteInfo.completion === 100 ? (
                      <Check className={`h-3 w-3 ${isSelected ? "text-white" : "text-green-500"}`} />
                    ) : noteInfo.completion > 0 ? (
                      <div
                        className={`h-2 w-2 rounded-full ${
                          isSelected ? "bg-white/70" : "bg-amber-400"
                        }`}
                      />
                    ) : (
                      <Circle
                        className={`h-2 w-2 ${isSelected ? "text-white/70" : "text-gray-300"}`}
                      />
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* 범례 */}
        <div className="flex items-center justify-center gap-4 mt-4 text-xs text-gray-500">
          <div className="flex items-center gap-1">
            <Check className="h-3 w-3 text-green-500" />
            <span>완료</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="h-2 w-2 rounded-full bg-amber-400" />
            <span>진행 중</span>
          </div>
          <div className="flex items-center gap-1">
            <Circle className="h-2 w-2 text-gray-300" />
            <span>기록만</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
