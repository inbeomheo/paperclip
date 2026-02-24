"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { BadgeDefinition } from "@/lib/badges";

export interface EarnedBadge {
  id: string;
  type: string;
  earnedAt: string;
  name: string;
  description: string;
  emoji: string;
  category: string;
}

export interface BadgesResponse {
  earned: EarnedBadge[];
  total: number;
  earnedCount: number;
}

export interface AllBadge extends BadgeDefinition {
  earned: boolean;
  earnedAt: string | null;
}

export interface BadgeCategory {
  category: string;
  label: string;
  badges: AllBadge[];
  earnedCount: number;
  totalCount: number;
}

export interface AllBadgesResponse {
  badges: AllBadge[];
  byCategory: BadgeCategory[];
  summary: {
    earned: number;
    total: number;
    percentage: number;
  };
}

export interface CheckBadgesResult {
  newBadges: (BadgeDefinition & { earnedAt: string })[];
  message: string;
}

const BADGES_KEY = ["badges"];

// 획득한 배지 조회
export function useBadges() {
  return useQuery<BadgesResponse>({
    queryKey: BADGES_KEY,
    queryFn: async () => {
      const res = await fetch("/api/badges");
      if (!res.ok) throw new Error("Failed to fetch badges");
      return res.json();
    },
  });
}

// 전체 배지 조회 (획득/미획득 포함)
export function useAllBadges() {
  return useQuery<AllBadgesResponse>({
    queryKey: [...BADGES_KEY, "all"],
    queryFn: async () => {
      const res = await fetch("/api/badges/all");
      if (!res.ok) throw new Error("Failed to fetch all badges");
      return res.json();
    },
  });
}

// 배지 체크 (새 배지 확인 및 부여)
export function useCheckBadges() {
  const queryClient = useQueryClient();

  return useMutation<CheckBadgesResult>({
    mutationFn: async () => {
      const res = await fetch("/api/badges/check", {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed to check badges");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BADGES_KEY });
    },
  });
}
