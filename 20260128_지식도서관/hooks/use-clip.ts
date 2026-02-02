"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

/**
 * 클리핑된 콘텐츠 타입
 */
export interface ClippedResult {
  title: string
  excerpt: string
  content: string
  siteName: string | null
  byline: string | null
  url: string
}

/**
 * 클리핑 결과 (개념 생성 포함)
 */
export interface ClipWithConceptResult {
  clipped: ClippedResult
  concept: {
    id: string
    title: string
    description: string | null
    definitionL5: string | null
    type: string
    status: string
    domain: string | null
    createdAt: Date
    updatedAt: Date
  }
}

/**
 * 클리핑 요청 파라미터
 */
interface ClipParams {
  url: string
  createConcept?: boolean
  convertToMarkdown?: boolean
}

/**
 * 웹 클리핑 API 호출
 */
async function clipWebPage(params: ClipParams): Promise<ClippedResult | ClipWithConceptResult> {
  const response = await fetch("/api/clip", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || "웹 클리핑에 실패했습니다.")
  }

  return response.json()
}

/**
 * 웹 클리핑 훅 (미리보기만)
 */
export function useClipPreview() {
  return useMutation({
    mutationFn: (url: string) =>
      clipWebPage({ url, createConcept: false }) as Promise<ClippedResult>,
  })
}

/**
 * 웹 클리핑 후 개념 생성 훅
 */
export function useClipAndCreate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (url: string) =>
      clipWebPage({ url, createConcept: true }) as Promise<ClipWithConceptResult>,
    onSuccess: () => {
      // 개념 목록 캐시 무효화
      queryClient.invalidateQueries({ queryKey: ["concepts"] })
    },
  })
}

/**
 * 클리핑된 내용으로 개념 생성 (별도 API 호출)
 */
export function useCreateFromClip() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: {
      title: string
      description: string
      definitionL5?: string
      domain?: string
    }) => {
      const response = await fetch("/api/concepts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          type: "concept",
          status: "seedling",
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "개념 생성에 실패했습니다.")
      }

      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["concepts"] })
    },
  })
}
