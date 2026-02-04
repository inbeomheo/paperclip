"use client";

import { useQuery } from "@tanstack/react-query";

export interface Milestone {
  days: number;
  label: string;
  projectedConcepts: number;
  projectedConnections: number;
  date: string;
}

export interface GrowthProjection {
  current: {
    totalConcepts: number;
    totalRelations: number;
    daysSinceStart: number;
    avgConceptsPerDay: number;
    avgRelationsPerConcept: number;
  };
  projection: {
    dailyRate: number;
    conceptsIn30Days: number;
    conceptsIn90Days: number;
    conceptsIn180Days: number;
    conceptsIn365Days: number;
    connectionsIn365Days: number;
  };
  milestones: Milestone[];
  chartData: {
    date: string;
    actual: number | null;
    projected: number;
  }[];
}

// 성장 예측 조회
export function useGrowthProjection(dailyRate?: number) {
  return useQuery<GrowthProjection>({
    queryKey: ["growth", "projection", dailyRate],
    queryFn: async () => {
      const url = dailyRate
        ? `/api/growth/projection?rate=${dailyRate}`
        : "/api/growth/projection";
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch growth projection");
      return res.json();
    },
  });
}
