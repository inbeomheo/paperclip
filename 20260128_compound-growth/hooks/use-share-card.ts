"use client";

import { useQuery } from "@tanstack/react-query";

// 공유 카드 데이터 타입
export interface ShareCardData {
  id: string;
  title: string;
  description: string;
  definitionL5: string;
  domain: string | null;
  status: string;
  statusLabel: string;
  connectionCount: number;
  topConnections: Array<{
    id: string;
    title: string;
    type: string;
  }>;
  tags: string[];
  createdAt: string;
  stats: {
    daysSinceCreated: number;
    connectionCount: number;
    tagCount: number;
  };
}

// 공유 카드 데이터 조회
export function useShareCard(conceptId: string | null) {
  return useQuery<ShareCardData>({
    queryKey: ["share-card", conceptId],
    queryFn: async () => {
      const res = await fetch(`/api/concepts/${conceptId}/share`);
      if (!res.ok) throw new Error("Failed to fetch share card data");
      return res.json();
    },
    enabled: !!conceptId,
  });
}

// 카드 테마 타입
export type CardTheme = "light" | "dark" | "gradient" | "minimal";

// 테마별 스타일
export const CARD_THEMES: Record<
  CardTheme,
  {
    name: string;
    bg: string;
    text: string;
    accent: string;
    border: string;
  }
> = {
  light: {
    name: "라이트",
    bg: "bg-white",
    text: "text-gray-900",
    accent: "text-blue-600",
    border: "border-gray-200",
  },
  dark: {
    name: "다크",
    bg: "bg-gray-900",
    text: "text-white",
    accent: "text-blue-400",
    border: "border-gray-700",
  },
  gradient: {
    name: "그라데이션",
    bg: "bg-gradient-to-br from-purple-600 to-blue-600",
    text: "text-white",
    accent: "text-yellow-300",
    border: "border-transparent",
  },
  minimal: {
    name: "미니멀",
    bg: "bg-gray-50",
    text: "text-gray-800",
    accent: "text-gray-600",
    border: "border-gray-100",
  },
};
