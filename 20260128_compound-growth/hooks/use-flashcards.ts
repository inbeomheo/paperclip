"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  Flashcard,
  CreateFlashcardInput,
  UpdateFlashcardInput,
  ReviewQuality,
} from "@/types";

const FLASHCARDS_KEY = ["flashcards"];

// 플래시카드 목록 조회
export function useFlashcards(options?: { due?: boolean; conceptId?: string }) {
  const params = new URLSearchParams();
  if (options?.due) params.set("due", "true");
  if (options?.conceptId) params.set("conceptId", options.conceptId);

  const queryString = params.toString();
  const url = `/api/flashcards${queryString ? `?${queryString}` : ""}`;

  return useQuery<Flashcard[]>({
    queryKey: [...FLASHCARDS_KEY, options],
    queryFn: async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch flashcards");
      return res.json();
    },
  });
}

// 복습 예정 플래시카드 조회
export function useDueFlashcards() {
  return useFlashcards({ due: true });
}

// 플래시카드 상세 조회
export function useFlashcard(id: string | null) {
  return useQuery<Flashcard>({
    queryKey: [...FLASHCARDS_KEY, id],
    queryFn: async () => {
      const res = await fetch(`/api/flashcards/${id}`);
      if (!res.ok) throw new Error("Failed to fetch flashcard");
      return res.json();
    },
    enabled: !!id,
  });
}

// 플래시카드 생성
export function useCreateFlashcard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateFlashcardInput) => {
      const res = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to create flashcard");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FLASHCARDS_KEY });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

// 플래시카드 수정
export function useUpdateFlashcard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateFlashcardInput }) => {
      const res = await fetch(`/api/flashcards/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update flashcard");
      }
      return res.json();
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: FLASHCARDS_KEY });
      queryClient.invalidateQueries({ queryKey: [...FLASHCARDS_KEY, id] });
    },
  });
}

// 플래시카드 삭제
export function useDeleteFlashcard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/flashcards/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to delete flashcard");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FLASHCARDS_KEY });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

// 플래시카드 복습 (SM-2)
interface ReviewResult {
  flashcard: Flashcard;
  result: {
    quality: ReviewQuality;
    newInterval: number;
    nextReview: Date;
    isCorrect: boolean;
  };
}

export function useReviewFlashcard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, quality }: { id: string; quality: ReviewQuality }): Promise<ReviewResult> => {
      const res = await fetch(`/api/flashcards/${id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quality }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to review flashcard");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FLASHCARDS_KEY });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

// AI 플래시카드 생성 결과 타입
export interface GeneratedCard {
  front: string;
  back: string;
}

export interface GenerateFlashcardsResult {
  conceptId: string;
  conceptTitle: string;
  cards: GeneratedCard[];
}

// AI로 플래시카드 생성
export function useGenerateFlashcards() {
  return useMutation({
    mutationFn: async ({ conceptId, count = 5 }: { conceptId: string; count?: number }): Promise<GenerateFlashcardsResult> => {
      const res = await fetch("/api/flashcards/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conceptId, count }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to generate flashcards");
      }
      return res.json();
    },
  });
}

// 여러 플래시카드 한번에 생성
export function useBulkCreateFlashcards() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (cards: CreateFlashcardInput[]) => {
      const results = await Promise.all(
        cards.map(async (card) => {
          const res = await fetch("/api/flashcards", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(card),
          });
          if (!res.ok) {
            throw new Error("Failed to create flashcard");
          }
          return res.json();
        })
      );
      return results;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FLASHCARDS_KEY });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

// 플래시카드 학습 통계
export interface FlashcardStats {
  summary: {
    total: number;
    dueToday: number;
    newCards: number;
    learningCards: number;
    masteredCards: number;
    avgEaseFactor: string;
    retentionRate: number;
  };
  upcomingReviews: Array<{ date: string; count: number }>;
  reviewHistory: Array<{ date: string; count: number }>;
  intervalDistribution: {
    day0: number;
    day1: number;
    day2to6: number;
    day7to13: number;
    day14to30: number;
    day31plus: number;
  };
}

export function useFlashcardStats() {
  return useQuery<FlashcardStats>({
    queryKey: ["flashcards", "stats"],
    queryFn: async () => {
      const res = await fetch("/api/flashcards/stats");
      if (!res.ok) throw new Error("Failed to fetch flashcard stats");
      return res.json();
    },
  });
}
