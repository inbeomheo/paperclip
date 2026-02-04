"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface UserStats {
  id: string;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  totalActiveDays: number;
  createdAt: string;
  updatedAt: string;
}

export interface StreakUpdateResult extends UserStats {
  streakIncreased?: boolean;
  wasReset?: boolean;
}

const STREAKS_KEY = ["streaks"];

// 스트릭 조회
export function useStreaks() {
  return useQuery<UserStats>({
    queryKey: STREAKS_KEY,
    queryFn: async () => {
      const res = await fetch("/api/streaks");
      if (!res.ok) throw new Error("Failed to fetch streaks");
      return res.json();
    },
  });
}

// 오늘 활동 기록 (스트릭 업데이트)
export function useRecordActivity() {
  const queryClient = useQueryClient();

  return useMutation<StreakUpdateResult>({
    mutationFn: async () => {
      const res = await fetch("/api/streaks", {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed to record activity");
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.setQueryData(STREAKS_KEY, data);
      // 배지 체크도 트리거
      queryClient.invalidateQueries({ queryKey: ["badges"] });
    },
  });
}

// 활동 기록 + 배지 체크 (통합 함수)
export function useRecordActivityWithBadgeCheck() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      // 1. 스트릭 업데이트
      const streakRes = await fetch("/api/streaks", { method: "POST" });
      if (!streakRes.ok) throw new Error("Failed to record activity");
      const streakData = await streakRes.json();

      // 2. 배지 체크
      const badgeRes = await fetch("/api/badges/check", { method: "POST" });
      const badgeData = await badgeRes.json();

      return {
        streak: streakData as StreakUpdateResult,
        newBadges: badgeData.newBadges || [],
      };
    },
    onSuccess: (data) => {
      queryClient.setQueryData(STREAKS_KEY, data.streak);
      queryClient.invalidateQueries({ queryKey: ["badges"] });
    },
  });
}
