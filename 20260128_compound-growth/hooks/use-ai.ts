"use client";

import { useQuery, useMutation } from "@tanstack/react-query";

// Types
export interface ConceptSummary {
  conceptId: string;
  conceptTitle: string;
  summary: string;
  keyPoints: string[];
  difficulty: "beginner" | "intermediate" | "advanced";
}

export interface ConceptConnection {
  conceptId: string;
  conceptTitle: string;
  relationType: string;
  reason: string;
  confidence: number;
}

export interface ConnectionSuggestion {
  conceptId: string;
  conceptTitle: string;
  connections: ConceptConnection[];
}

export interface LearningInsight {
  type: "strength" | "weakness" | "suggestion" | "pattern";
  title: string;
  description: string;
  actionable?: string;
}

export interface InsightsResponse {
  insights: LearningInsight[];
  stats: {
    conceptCount: number;
    dailyNoteCount: number;
    flashcardCount: number;
    streakDays: number;
    domainDistribution: { domain: string; count: number }[];
  };
  generatedAt: string;
}

// 개념 요약 생성
export function useGenerateSummary() {
  return useMutation({
    mutationFn: async (conceptId: string): Promise<ConceptSummary> => {
      const res = await fetch("/api/ai/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conceptId }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to generate summary");
      }
      return res.json();
    },
  });
}

// 연결 제안
export function useSuggestConnections() {
  return useMutation({
    mutationFn: async (conceptId: string): Promise<ConnectionSuggestion> => {
      const res = await fetch("/api/ai/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conceptId }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to suggest connections");
      }
      return res.json();
    },
  });
}

// 학습 인사이트 조회
export function useLearningInsights(enabled: boolean = true) {
  return useQuery<InsightsResponse>({
    queryKey: ["ai", "insights"],
    queryFn: async () => {
      const res = await fetch("/api/ai/insights");
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to fetch insights");
      }
      return res.json();
    },
    enabled,
    staleTime: 5 * 60 * 1000, // 5분간 캐시
    refetchOnWindowFocus: false,
  });
}
