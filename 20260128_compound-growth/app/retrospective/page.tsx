"use client";

import { useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  useRetrospectives,
  useCreateRetrospective,
  getWeekRange,
  getMonthRange,
} from "@/hooks";
import { RetrospectiveForm } from "@/components/retrospective/retrospective-form";
import { RetrospectiveCard } from "@/components/retrospective/retrospective-card";
import type { RetrospectiveType } from "@/types";

export default function RetrospectivePage() {
  const [activeTab, setActiveTab] = useState<RetrospectiveType>("weekly");
  const [showForm, setShowForm] = useState(false);

  const { data: retrospectives, isLoading } = useRetrospectives({
    type: activeTab,
    limit: 12,
  });

  const createRetro = useCreateRetrospective();

  // 현재 기간 계산
  const getCurrentPeriod = () => {
    if (activeTab === "weekly") {
      return getWeekRange();
    } else {
      return getMonthRange();
    }
  };

  const { start, end } = getCurrentPeriod();

  // 현재 기간 회고가 이미 있는지 확인
  const hasCurrentPeriod = retrospectives?.some((r) => {
    const retroStart = new Date(r.periodStart);
    return (
      retroStart.getFullYear() === start.getFullYear() &&
      retroStart.getMonth() === start.getMonth() &&
      retroStart.getDate() === start.getDate()
    );
  });

  const handleCreateNew = async () => {
    if (hasCurrentPeriod) {
      setShowForm(true);
      return;
    }

    try {
      await createRetro.mutateAsync({
        type: activeTab,
        periodStart: start.toISOString(),
        periodEnd: end.toISOString(),
      });
    } catch (error) {
      console.error("Failed to create retrospective:", error);
    }
  };

  const formatPeriod = (start: Date, end: Date, type: RetrospectiveType) => {
    const startDate = new Date(start);
    const endDate = new Date(end);

    if (type === "weekly") {
      return `${startDate.getMonth() + 1}/${startDate.getDate()} - ${endDate.getMonth() + 1}/${endDate.getDate()}`;
    } else {
      return `${startDate.getFullYear()}년 ${startDate.getMonth() + 1}월`;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold dark:text-white">회고</h1>
          <p className="text-gray-500 dark:text-gray-400">
            주간/월간 학습을 돌아보고 성장을 기록하세요
          </p>
        </div>
        <Button onClick={handleCreateNew} disabled={createRetro.isPending}>
          <Plus className="h-4 w-4 mr-1" />
          {hasCurrentPeriod ? "새 회고 작성" : `이번 ${activeTab === "weekly" ? "주" : "달"} 회고`}
        </Button>
      </div>

      {/* 탭 */}
      <div className="flex gap-2">
        <Button
          variant={activeTab === "weekly" ? "default" : "outline"}
          onClick={() => setActiveTab("weekly")}
        >
          <Calendar className="h-4 w-4 mr-1" />
          주간 회고
        </Button>
        <Button
          variant={activeTab === "monthly" ? "default" : "outline"}
          onClick={() => setActiveTab("monthly")}
        >
          <Calendar className="h-4 w-4 mr-1" />
          월간 회고
        </Button>
      </div>

      {/* 현재 기간 표시 */}
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="sm">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="text-center">
              <p className="font-medium dark:text-white">
                {formatPeriod(start, end, activeTab)}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {activeTab === "weekly" ? "이번 주" : "이번 달"}
              </p>
            </div>
            <Button variant="ghost" size="sm">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 회고 목록 */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="h-48 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse"
            />
          ))}
        </div>
      ) : retrospectives && retrospectives.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {retrospectives.map((retro) => (
            <RetrospectiveCard key={retro.id} retrospective={retro} />
          ))}
        </div>
      ) : (
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="py-12 text-center">
            <Calendar className="h-12 w-12 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              아직 {activeTab === "weekly" ? "주간" : "월간"} 회고가 없습니다
            </p>
            <Button onClick={handleCreateNew}>
              <Plus className="h-4 w-4 mr-1" />
              첫 번째 회고 작성하기
            </Button>
          </CardContent>
        </Card>
      )}

      {/* 회고 작성 폼 모달 */}
      {showForm && (
        <RetrospectiveForm
          type={activeTab}
          periodStart={start}
          periodEnd={end}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  );
}
