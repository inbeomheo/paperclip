"use client";

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useConcepts, useRelations, useDailyNotes, useStats, useFlashcards } from "@/hooks";
import {
  format,
  subDays,
  eachDayOfInterval,
  eachWeekOfInterval,
  endOfWeek,
  isAfter,
  isBefore,
  getDay,
  differenceInDays,
} from "date-fns";
import { ko } from "date-fns/locale";
import { CONCEPT_STATUS, DOMAINS, RELATION_TYPES } from "@/lib/constants";
import type { ConceptStatus, RelationType } from "@/types";

const STATUS_COLORS = {
  seedling: "#22c55e",
  growing: "#f59e0b",
  evergreen: "#3b82f6",
};

const DOMAIN_COLORS = [
  "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#6b7280",
];

export default function StatsPage() {
  const { data: concepts } = useConcepts();
  const { data: relations } = useRelations();
  const { data: dailyNotes } = useDailyNotes(90);
  const { data: stats } = useStats();
  const { data: flashcards } = useFlashcards();
  const { data: dueFlashcards } = useFlashcards({ due: true });

  // 일별 개념 생성 통계 (최근 30일)
  const dailyConceptStats = useMemo(() => {
    if (!concepts) return [];

    const today = new Date();
    const days = eachDayOfInterval({
      start: subDays(today, 29),
      end: today,
    });

    return days.map((day) => {
      const dayStart = new Date(day.setHours(0, 0, 0, 0));
      const dayEnd = new Date(day.setHours(23, 59, 59, 999));

      const count = concepts.filter((c) => {
        const date = new Date(c.createdAt);
        return isAfter(date, dayStart) && isBefore(date, dayEnd);
      }).length;

      return {
        date: format(day, "M/d", { locale: ko }),
        개념: count,
      };
    });
  }, [concepts]);

  // 주별 활동 통계 (최근 12주)
  const weeklyActivityStats = useMemo(() => {
    if (!concepts || !dailyNotes) return [];

    const today = new Date();
    const weeks = eachWeekOfInterval(
      { start: subDays(today, 83), end: today },
      { weekStartsOn: 1 }
    );

    return weeks.map((weekStart) => {
      const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });

      const conceptCount = concepts.filter((c) => {
        const date = new Date(c.createdAt);
        return isAfter(date, weekStart) && isBefore(date, weekEnd);
      }).length;

      const noteCount = dailyNotes.filter((n) => {
        const date = new Date(n.date);
        return isAfter(date, weekStart) && isBefore(date, weekEnd);
      }).length;

      return {
        week: format(weekStart, "M/d", { locale: ko }),
        개념: conceptCount,
        노트: noteCount,
      };
    });
  }, [concepts, dailyNotes]);

  // 상태별 분포
  const statusDistribution = useMemo(() => {
    if (!concepts) return [];

    const counts: Record<ConceptStatus, number> = {
      seedling: 0,
      growing: 0,
      evergreen: 0,
    };

    concepts.forEach((c) => {
      const status = c.status as ConceptStatus;
      if (status in counts) counts[status]++;
    });

    return Object.entries(counts).map(([key, value]) => ({
      name: CONCEPT_STATUS[key as ConceptStatus].label,
      value,
      status: key as ConceptStatus,
    }));
  }, [concepts]);

  // 도메인별 분포
  const domainDistribution = useMemo(() => {
    if (!concepts) return [];

    const counts = new Map<string, number>();
    concepts.forEach((c) => {
      const domain = c.domain || "other";
      counts.set(domain, (counts.get(domain) || 0) + 1);
    });

    return Array.from(counts.entries())
      .map(([key, value]) => {
        const domainInfo = DOMAINS.find((d) => d.value === key);
        return { name: domainInfo?.label || "기타", value };
      })
      .sort((a, b) => b.value - a.value);
  }, [concepts]);

  // 관계 타입별 분포
  const relationDistribution = useMemo(() => {
    if (!relations) return [];

    const counts = new Map<string, number>();
    relations.forEach((r) => {
      counts.set(r.relationType, (counts.get(r.relationType) || 0) + 1);
    });

    return Array.from(counts.entries()).map(([key, value]) => {
      const typeInfo = RELATION_TYPES[key as RelationType];
      return { name: typeInfo?.label || key, value };
    });
  }, [relations]);

  // 활동 히트맵 데이터 (최근 16주)
  const heatmapData = useMemo(() => {
    if (!concepts) return [];

    const today = new Date();
    const startDate = subDays(today, 112); // 16주 = 112일
    const days = eachDayOfInterval({ start: startDate, end: today });

    const activityMap = new Map<string, number>();
    concepts.forEach((c) => {
      const date = format(new Date(c.createdAt), "yyyy-MM-dd");
      activityMap.set(date, (activityMap.get(date) || 0) + 1);
    });

    return days.map((day) => {
      const dateStr = format(day, "yyyy-MM-dd");
      const count = activityMap.get(dateStr) || 0;
      return {
        date: dateStr,
        count,
        dayOfWeek: getDay(day),
        weekIndex: Math.floor(differenceInDays(day, startDate) / 7),
      };
    });
  }, [concepts]);

  // 플래시카드 난이도 분포
  const flashcardDifficultyDistribution = useMemo(() => {
    if (!flashcards) return [];

    const easy = flashcards.filter((f) => f.easeFactor >= 2.5).length;
    const medium = flashcards.filter((f) => f.easeFactor >= 1.8 && f.easeFactor < 2.5).length;
    const hard = flashcards.filter((f) => f.easeFactor < 1.8).length;

    return [
      { name: "쉬움", value: easy, color: "#22c55e" },
      { name: "보통", value: medium, color: "#f59e0b" },
      { name: "어려움", value: hard, color: "#ef4444" },
    ].filter((d) => d.value > 0);
  }, [flashcards]);

  // 히트맵 색상 계산
  const getHeatmapColor = (count: number) => {
    if (count === 0) return "bg-gray-100 dark:bg-gray-700";
    if (count === 1) return "bg-green-200 dark:bg-green-900";
    if (count <= 3) return "bg-green-400 dark:bg-green-700";
    if (count <= 5) return "bg-green-500 dark:bg-green-600";
    return "bg-green-600 dark:bg-green-500";
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold dark:text-white">통계 분석</h1>
        <p className="text-gray-500 dark:text-gray-400">학습 활동을 분석하세요</p>
      </div>

      {/* 요약 카드 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
              {stats?.totalConcepts || 0}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">총 개념</p>
          </CardContent>
        </Card>
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-green-600 dark:text-green-400">
              {stats?.totalRelations || 0}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">총 연결</p>
          </CardContent>
        </Card>
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-orange-600 dark:text-orange-400">
              {stats?.currentStreak || 0}일
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">현재 스트릭</p>
          </CardContent>
        </Card>
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">
              {stats?.longestStreak || 0}일
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">최장 스트릭</p>
          </CardContent>
        </Card>
      </div>

      {/* 일별 개념 생성 추이 */}
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardHeader>
          <CardTitle className="dark:text-white">일별 개념 생성 (최근 30일)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 min-h-[256px]">
            <ResponsiveContainer width="100%" height="100%" minWidth={300} minHeight={200}>
              <BarChart data={dailyConceptStats}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-50" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "white",
                    borderRadius: "8px",
                    border: "1px solid #e5e7eb",
                  }}
                />
                <Bar dataKey="개념" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* 주별 활동 추이 */}
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardHeader>
          <CardTitle className="dark:text-white">주별 활동 추이 (최근 12주)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 min-h-[256px]">
            <ResponsiveContainer width="100%" height="100%" minWidth={300} minHeight={200}>
              <LineChart data={weeklyActivityStats}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-50" />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "white",
                    borderRadius: "8px",
                    border: "1px solid #e5e7eb",
                  }}
                />
                <Legend />
                <Line type="monotone" dataKey="개념" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="노트" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* 분포 차트 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* 상태별 분포 */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg dark:text-white">성장 단계 분포</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-48 min-h-[192px]">
              <ResponsiveContainer width="100%" height="100%" minWidth={150} minHeight={150}>
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={35}
                    outerRadius={60}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {statusDistribution.map((entry) => (
                      <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* 도메인별 분포 */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg dark:text-white">도메인별 분포</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-48 min-h-[192px]">
              <ResponsiveContainer width="100%" height="100%" minWidth={150} minHeight={150}>
                <PieChart>
                  <Pie
                    data={domainDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={35}
                    outerRadius={60}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {domainDistribution.map((_, index) => (
                      <Cell key={index} fill={DOMAIN_COLORS[index % DOMAIN_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* 관계 타입별 분포 */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg dark:text-white">관계 타입 분포</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-48 min-h-[192px]">
              <ResponsiveContainer width="100%" height="100%" minWidth={150} minHeight={150}>
                <PieChart>
                  <Pie
                    data={relationDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={35}
                    outerRadius={60}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {relationDistribution.map((_, index) => (
                      <Cell key={index} fill={DOMAIN_COLORS[index % DOMAIN_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 활동 히트맵 */}
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardHeader>
          <CardTitle className="dark:text-white">활동 히트맵 (최근 16주)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <div className="flex gap-1 min-w-fit">
              {Array.from({ length: 16 }, (_, weekIndex) => (
                <div key={weekIndex} className="flex flex-col gap-1">
                  {Array.from({ length: 7 }, (_, dayIndex) => {
                    const dayData = heatmapData.find(
                      (d) => d.weekIndex === weekIndex && d.dayOfWeek === dayIndex
                    );
                    return (
                      <div
                        key={dayIndex}
                        className={`w-3 h-3 rounded-sm ${getHeatmapColor(dayData?.count || 0)}`}
                        title={dayData ? `${dayData.date}: ${dayData.count}개` : ""}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 mt-4 text-xs text-gray-500 dark:text-gray-400">
              <span>적음</span>
              <div className="flex gap-1">
                <div className="w-3 h-3 rounded-sm bg-gray-100 dark:bg-gray-700" />
                <div className="w-3 h-3 rounded-sm bg-green-200 dark:bg-green-900" />
                <div className="w-3 h-3 rounded-sm bg-green-400 dark:bg-green-700" />
                <div className="w-3 h-3 rounded-sm bg-green-500 dark:bg-green-600" />
                <div className="w-3 h-3 rounded-sm bg-green-600 dark:bg-green-500" />
              </div>
              <span>많음</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 플래시카드 통계 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="dark:text-white">플래시카드 현황</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 rounded-lg bg-blue-50 dark:bg-blue-900/30">
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {flashcards?.length || 0}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">총 카드</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-orange-50 dark:bg-orange-900/30">
                <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                  {dueFlashcards?.length || 0}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">복습 예정</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-green-50 dark:bg-green-900/30">
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {flashcards?.filter((f) => f.repetitions > 0).length || 0}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">학습 중</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-purple-50 dark:bg-purple-900/30">
                <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {flashcards?.filter((f) => f.easeFactor >= 2.5).length || 0}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">숙달 완료</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg dark:text-white">난이도 분포</CardTitle>
          </CardHeader>
          <CardContent>
            {flashcardDifficultyDistribution.length > 0 ? (
              <div className="h-48 min-h-[192px]">
                <ResponsiveContainer width="100%" height="100%" minWidth={150} minHeight={150}>
                  <PieChart>
                    <Pie
                      data={flashcardDifficultyDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={35}
                      outerRadius={60}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {flashcardDifficultyDistribution.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend iconSize={10} wrapperStyle={{ fontSize: "12px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-gray-500 dark:text-gray-400">
                플래시카드가 없습니다
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
