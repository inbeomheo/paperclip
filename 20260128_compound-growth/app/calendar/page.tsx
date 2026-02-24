"use client";

import { IntegratedCalendar } from "@/components/calendar";

export default function CalendarPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">캘린더</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          일간 노트와 플래시카드 복습 일정을 한눈에 확인하세요
        </p>
      </div>

      <IntegratedCalendar />
    </div>
  );
}
