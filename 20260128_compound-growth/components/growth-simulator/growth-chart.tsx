"use client";

import { useMemo } from "react";
import type { GrowthProjection } from "@/hooks/use-growth";

interface GrowthChartProps {
  data: GrowthProjection["chartData"];
}

export function GrowthChart({ data }: GrowthChartProps) {
  // 차트 계산
  const chartConfig = useMemo(() => {
    if (!data.length) return null;

    const maxValue = Math.max(...data.map((d) => d.projected));
    const minValue = Math.min(...data.filter((d) => d.actual !== null).map((d) => d.actual!));

    // Y축 스케일
    const yMax = Math.ceil(maxValue * 1.1);
    const yMin = Math.max(0, Math.floor(minValue * 0.9));
    const yRange = yMax - yMin;

    // 포인트 계산
    const width = 100; // percentage
    const height = 200; // px
    const padding = 40;

    const getX = (index: number) => (index / (data.length - 1)) * (width - 10) + 5;
    const getY = (value: number) => height - padding - ((value - yMin) / yRange) * (height - padding * 2);

    // 실제 데이터 경로
    const actualPoints = data
      .filter((d) => d.actual !== null)
      .map((d, i) => `${getX(i)},${getY(d.actual!)}`)
      .join(" ");

    // 예측 데이터 경로
    const projectedPoints = data
      .map((d, i) => `${getX(i)},${getY(d.projected)}`)
      .join(" ");

    // 오늘 위치 (실제 데이터 마지막)
    const todayIndex = data.filter((d) => d.actual !== null).length - 1;

    return {
      height,
      yMax,
      yMin,
      actualPoints,
      projectedPoints,
      todayIndex,
      getX,
      getY,
    };
  }, [data]);

  if (!chartConfig || !data.length) {
    return <div className="h-48 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />;
  }

  const { height, yMax, yMin, actualPoints, projectedPoints, todayIndex, getX, getY } = chartConfig;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 100 ${height}`}
        className="w-full"
        preserveAspectRatio="none"
      >
        {/* 배경 그리드 */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = getY(yMin + (yMax - yMin) * (1 - ratio));
          return (
            <line
              key={ratio}
              x1="5"
              y1={y}
              x2="95"
              y2={y}
              stroke="currentColor"
              className="text-gray-200 dark:text-gray-700"
              strokeWidth="0.2"
            />
          );
        })}

        {/* 오늘 수직선 */}
        <line
          x1={getX(todayIndex)}
          y1="20"
          x2={getX(todayIndex)}
          y2={height - 20}
          stroke="currentColor"
          className="text-blue-400"
          strokeWidth="0.3"
          strokeDasharray="2,2"
        />

        {/* 예측 영역 (그라데이션) */}
        <defs>
          <linearGradient id="projectedGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgb(147, 51, 234)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="rgb(147, 51, 234)" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        <polygon
          points={`${projectedPoints} ${getX(data.length - 1)},${height - 40} ${getX(0)},${height - 40}`}
          fill="url(#projectedGradient)"
        />

        {/* 예측 라인 */}
        <polyline
          points={projectedPoints}
          fill="none"
          stroke="rgb(147, 51, 234)"
          strokeWidth="0.5"
          strokeDasharray="2,1"
        />

        {/* 실제 라인 */}
        <polyline
          points={actualPoints}
          fill="none"
          stroke="rgb(59, 130, 246)"
          strokeWidth="0.8"
        />

        {/* 현재 위치 점 */}
        <circle
          cx={getX(todayIndex)}
          cy={getY(data[todayIndex].actual!)}
          r="1.5"
          fill="rgb(59, 130, 246)"
        />
      </svg>

      {/* Y축 라벨 */}
      <div className="absolute left-0 top-0 bottom-0 flex flex-col justify-between py-5 text-xs text-gray-500">
        <span>{yMax}</span>
        <span>{Math.round((yMax + yMin) / 2)}</span>
        <span>{yMin}</span>
      </div>

      {/* 범례 */}
      <div className="flex justify-center gap-4 mt-2 text-xs">
        <div className="flex items-center gap-1">
          <div className="w-4 h-0.5 bg-blue-500" />
          <span className="text-gray-500 dark:text-gray-400">실제</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-0.5 bg-purple-500 border-dashed" style={{ borderTopWidth: 1 }} />
          <span className="text-gray-500 dark:text-gray-400">예측</span>
        </div>
      </div>
    </div>
  );
}
