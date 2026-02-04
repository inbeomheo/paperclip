"use client";

import { useQuery } from "@tanstack/react-query";
import type { Stats } from "@/types";

// 통계 조회
export function useStats() {
  return useQuery<Stats>({
    queryKey: ["stats"],
    queryFn: async () => {
      const res = await fetch("/api/stats");
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
  });
}
