"use client";

import { useState } from "react";
import { Calendar, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DailyForm, CalendarView } from "@/components/daily";

export default function DailyPage() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<"form" | "calendar">("form");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">일간 노트</h1>
          <p className="text-gray-500">매일 10분, 복리 성장의 플라이휠을 돌려보세요</p>
        </div>
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
          <Button
            variant={viewMode === "form" ? "default" : "ghost"}
            size="sm"
            onClick={() => setViewMode("form")}
          >
            <List className="h-4 w-4 mr-1" />
            기록
          </Button>
          <Button
            variant={viewMode === "calendar" ? "default" : "ghost"}
            size="sm"
            onClick={() => setViewMode("calendar")}
          >
            <Calendar className="h-4 w-4 mr-1" />
            캘린더
          </Button>
        </div>
      </div>

      {viewMode === "calendar" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CalendarView selectedDate={selectedDate} onSelectDate={setSelectedDate} />
          <DailyForm selectedDate={selectedDate} onDateChange={setSelectedDate} compact />
        </div>
      ) : (
        <DailyForm selectedDate={selectedDate} onDateChange={setSelectedDate} />
      )}
    </div>
  );
}
