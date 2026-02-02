"use client"

import { CalendarView } from "@/components/calendar/calendar-view"

export default function CalendarPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">학습 캘린더</h1>
        <p className="text-muted-foreground">
          학습 일정을 관리하고 계획하세요
        </p>
      </div>
      <CalendarView />
    </div>
  )
}
