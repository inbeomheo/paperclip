"use client";

import { useState } from "react";
import { TrendingUp, Target, Sparkles, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGrowthProjection } from "@/hooks/use-growth";
import { GrowthChart } from "./growth-chart";
import { format, parseISO } from "date-fns";
import { ko } from "date-fns/locale";

interface GrowthSimulatorProps {
  embedded?: boolean;
}

export function GrowthSimulator({ embedded = false }: GrowthSimulatorProps) {
  const [dailyRate, setDailyRate] = useState<number>(0); // 0 = 현재 페이스 사용
  const { data, isLoading } = useGrowthProjection(dailyRate || undefined);

  if (isLoading) {
    if (embedded) {
      return (
        <div className="animate-pulse space-y-4">
          <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded" />
        </div>
      );
    }
    return (
      <Card>
        <CardContent className="pt-4">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
            <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data) return null;

  const { current, projection, milestones, chartData } = data;

  const content = (
    <div className="space-y-6">
        {/* 현재 상태 요약 */}
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {current.totalConcepts}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">현재 개념</p>
          </div>
          <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
              {current.avgConceptsPerDay}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">일평균</p>
          </div>
          <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
            <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {current.avgRelationsPerConcept}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">연결/개념</p>
          </div>
        </div>

        {/* What-if 슬라이더 */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium dark:text-white flex items-center gap-1">
              <Sparkles className="h-4 w-4 text-amber-500" />
              만약 매일 이만큼 한다면?
            </label>
            <span className="text-sm font-bold text-purple-600 dark:text-purple-400">
              {dailyRate || projection.dailyRate}개/일
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="10"
            step="0.5"
            value={dailyRate || projection.dailyRate}
            onChange={(e) => setDailyRate(parseFloat(e.target.value))}
            className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
          />
          <div className="flex justify-between text-xs text-gray-400">
            <span>현재 페이스</span>
            <span>10개/일</span>
          </div>
        </div>

        {/* 성장 차트 */}
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
            과거 30일 + 미래 90일 예측
          </p>
          <GrowthChart data={chartData} />
        </div>

        {/* 마일스톤 */}
        <div>
          <p className="text-sm font-medium dark:text-white mb-3 flex items-center gap-1">
            <Target className="h-4 w-4" />
            예상 마일스톤
          </p>
          <div className="grid grid-cols-2 gap-3">
            {milestones.map((milestone) => (
              <div
                key={milestone.days}
                className="p-3 border border-gray-200 dark:border-gray-700 rounded-lg"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium dark:text-white">
                    {milestone.label}
                  </span>
                  <span className="text-xs text-gray-400 flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {format(parseISO(milestone.date), "M/d", { locale: ko })}
                  </span>
                </div>
                <p className="text-xl font-bold text-purple-600 dark:text-purple-400">
                  {milestone.projectedConcepts}
                  <span className="text-xs font-normal text-gray-400 ml-1">개념</span>
                </p>
                <p className="text-xs text-gray-500">
                  ~{milestone.projectedConnections} 연결
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 복리 효과 설명 */}
        <div className="p-3 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            <strong>복리 효과:</strong> 개념당 평균 {current.avgRelationsPerConcept}개의 연결이
            새 개념 학습을 가속화합니다. 연결이 많을수록 새 지식이 더 쉽게 정착됩니다.
          </p>
        </div>
      </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-purple-500" />
          복리 성장 시뮬레이터
        </CardTitle>
      </CardHeader>

      <CardContent>{content}</CardContent>
    </Card>
  );
}
