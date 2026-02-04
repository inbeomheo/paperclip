"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReviewQuality } from "@/types";

const QUIZ_KEY = ["quiz"];

// 퀴즈 문제 타입
export interface QuizQuestion {
  id: string;
  index: number;
  question: string;
  answer: string;
  conceptId: string | null;
  conceptTitle: string | null;
  domain: string | null;
  difficulty: "easy" | "medium" | "hard";
  streak: number;
}

// 퀴즈 세션 타입
export interface QuizSession {
  totalQuestions: number;
  estimatedMinutes: number;
  questions: QuizQuestion[];
  bonusXp: {
    completion: number;
    perfectScore: number;
    speedBonus: number;
  };
}

// 퀴즈 결과 타입
export interface QuizResult {
  success: boolean;
  isCorrect: boolean;
  xpEarned: number;
  newCombo: number;
  nextReviewDays: number;
  feedback: string;
}

// 퀴즈 세션 조회
export function useQuizSession() {
  return useQuery<QuizSession>({
    queryKey: QUIZ_KEY,
    queryFn: async () => {
      const res = await fetch("/api/quiz");
      if (!res.ok) throw new Error("Failed to fetch quiz session");
      return res.json();
    },
    staleTime: 1000 * 60 * 5, // 5분간 캐시
  });
}

// 퀴즈 답변 제출
export function useSubmitQuizAnswer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      flashcardId,
      quality,
      responseTimeMs,
      combo,
    }: {
      flashcardId: string;
      quality: ReviewQuality;
      responseTimeMs: number;
      combo: number;
    }): Promise<QuizResult> => {
      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flashcardId, quality, responseTimeMs, combo }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to submit answer");
      }
      return res.json();
    },
    onSuccess: () => {
      // 플래시카드 관련 캐시 무효화
      queryClient.invalidateQueries({ queryKey: ["flashcards"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

// 퀴즈 세션 리셋 (다시 시작)
export function useResetQuizSession() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: QUIZ_KEY });
  };
}
