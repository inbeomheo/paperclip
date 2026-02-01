"use client";

import { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDailyNotes, useConcepts } from "@/hooks";
import { format, subDays, eachDayOfInterval } from "date-fns";
import { ko } from "date-fns/locale";
import { toDateString, calculateFlywheelCompletion } from "@/lib/utils";
import type { FlywheelProgress } from "@/types";

export function GrowthChart() {
  const { data: dailyNotes } = useDailyNotes(30);
  const { data: concepts } = useConcepts();

  const chartData = useMemo(() => {
    const today = new Date();
    const thirtyDaysAgo = subDays(today, 29);
    const days = eachDayOfInterval({ start: thirtyDaysAgo, end: today });

    // 날짜별 노트 매핑
    const notesByDate = new Map<string, number>();
    dailyNotes?.forEach((note) => {
      const dateStr = toDateString(new Date(note.date));
      const completion = calculateFlywheelCompletion(
        note.flywheelProgress as FlywheelProgress | null
      );
      notesByDate.set(dateStr, completion);
    });

    // 날짜별 개념 수 계산 (누적)
    const conceptsByDate = new Map<string, number>();
    let cumulativeConcepts = 0;

    const sortedConcepts = [...(concepts || [])].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    days.forEach((day) => {
      const dateStr = toDateString(day);
      const newConcepts = sortedConcepts.filter(
        (c) => toDateString(new Date(c.createdAt)) === dateStr
      ).length;
      cumulativeConcepts += newConcepts;
      conceptsByDate.set(dateStr, cumulativeConcepts);
    });

    return days.map((day) => {
      const dateStr = toDateString(day);
      return {
        date: format(day, "M/d", { locale: ko }),
        fullDate: dateStr,
        플라이휠: notesByDate.get(dateStr) || 0,
        개념수: conceptsByDate.get(dateStr) || 0,
      };
    });
  }, [dailyNotes, concepts]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">30일 성장 추이</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64 min-h-[256px]">
          <ResponsiveContainer width="100%" height="100%" minWidth={300} minHeight={200}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-50" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
                interval="preserveStartEnd"
              />
              <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "white",
                  borderRadius: "8px",
                  border: "1px solid #e5e7eb",
                }}
              />
              <Legend />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="플라이휠"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={false}
                name="플라이휠 완료율 (%)"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="개념수"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
                name="누적 개념 수"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
