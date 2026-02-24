"use client"

import { useMutation } from "@tanstack/react-query"

interface SummaryResult {
  success: boolean
  summary: string
  definitionL5: string
  keyPoints: string[]
  aiConfigured: boolean
}

interface QuizResult {
  success: boolean
  quiz: {
    question: string
    options: string[]
    correctIndex: number
    explanation: string
  }
  aiConfigured: boolean
}

interface AutoTagResult {
  success: boolean
  suggestedTags: string[]
  existingTags: string[]
  aiConfigured: boolean
}

// AI 요약 생성
export function useAISummarize() {
  return useMutation({
    mutationFn: async ({
      conceptId,
      title,
      description,
    }: {
      conceptId?: string
      title: string
      description: string
    }): Promise<SummaryResult> => {
      const res = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conceptId, title, description }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "요약 생성에 실패했습니다.")
      }

      return res.json()
    },
  })
}

// AI 퀴즈 생성
export function useAIQuiz() {
  return useMutation({
    mutationFn: async ({
      title,
      description,
    }: {
      title: string
      description?: string
    }): Promise<QuizResult> => {
      const res = await fetch("/api/ai/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "퀴즈 생성에 실패했습니다.")
      }

      return res.json()
    },
  })
}

// AI 태그 추천
export function useAutoTag() {
  return useMutation({
    mutationFn: async ({
      conceptId,
    }: {
      conceptId: string
    }): Promise<AutoTagResult> => {
      const res = await fetch("/api/ai/auto-tag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conceptId }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "태그 추천에 실패했습니다.")
      }

      return res.json()
    },
  })
}
