"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import type {
  ConceptWeakness,
  WeaknessSummary,
  DomainWeakness,
  TagWeakness,
  WeaknessResult,
} from "@/types"

// ========================================
// 쿼리 키 상수
// ========================================
const WEAKNESS_KEY = ["weakness-analysis"]
const CONCEPT_WEAKNESS_KEY = ["concept-weakness"]
const WEEKLY_PLAN_KEY = ["weekly-plan"]

// ========================================
// Task 4.1: 전체 취약도 분석 훅
// ========================================

interface WeaknessAnalysisResponse {
  summary: WeaknessSummary
  topWeakConcepts: ConceptWeakness[]
  byDomain: DomainWeakness[]
  byTag: TagWeakness[]
  allConcepts: ConceptWeakness[]
}

async function fetchWeaknessAnalysis(): Promise<WeaknessAnalysisResponse> {
  const res = await fetch("/api/analytics/weakness")
  if (!res.ok) throw new Error("취약도 분석에 실패했습니다.")
  return res.json()
}

export function useWeaknessAnalysis() {
  return useQuery<WeaknessAnalysisResponse>({
    queryKey: WEAKNESS_KEY,
    queryFn: fetchWeaknessAnalysis,
    staleTime: 1000 * 60 * 5, // 5분
  })
}

// ========================================
// Task 4.2: 개별 개념 취약도 훅
// ========================================

interface ConceptWeaknessResponse extends WeaknessResult {
  conceptId: string
}

async function fetchConceptWeakness(
  conceptId: string
): Promise<ConceptWeaknessResponse> {
  const res = await fetch(`/api/concepts/${conceptId}/weakness`)
  if (!res.ok) throw new Error("취약도 조회에 실패했습니다.")
  return res.json()
}

export function useConceptWeakness(conceptId: string) {
  return useQuery<ConceptWeaknessResponse>({
    queryKey: [...CONCEPT_WEAKNESS_KEY, conceptId],
    queryFn: () => fetchConceptWeakness(conceptId),
    enabled: !!conceptId,
    staleTime: 1000 * 60 * 5, // 5분
  })
}

// ========================================
// Task 4.3: 주간 플랜 조회 훅
// ========================================

interface WeeklyPlanResponse {
  id: string
  weekStart: string
  concepts: Array<{
    id: string
    title: string
    domain: string | null
    status: string
  }>
  completedIds: string[]
  progress: {
    total: number
    completed: number
    rate: number
  }
}

async function fetchWeeklyPlan(): Promise<WeeklyPlanResponse> {
  const res = await fetch("/api/analytics/weekly-plan")
  if (!res.ok) throw new Error("주간 플랜 조회에 실패했습니다.")
  return res.json()
}

export function useWeeklyPlan() {
  return useQuery<WeeklyPlanResponse>({
    queryKey: WEEKLY_PLAN_KEY,
    queryFn: fetchWeeklyPlan,
    staleTime: 1000 * 60 * 5, // 5분
  })
}

// ========================================
// Task 4.4: 주간 플랜 완료 처리 훅
// ========================================

interface CompleteResponse {
  success: boolean
  progress: {
    total: number
    completed: number
    rate: number
  }
}

async function completeWeeklyPlanConcept(
  conceptId: string
): Promise<CompleteResponse> {
  const res = await fetch("/api/analytics/weekly-plan/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ conceptId }),
  })
  if (!res.ok) throw new Error("완료 처리에 실패했습니다.")
  return res.json()
}

export function useCompleteWeeklyPlan() {
  const queryClient = useQueryClient()

  return useMutation<CompleteResponse, Error, string>({
    mutationFn: completeWeeklyPlanConcept,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: WEEKLY_PLAN_KEY })
      queryClient.invalidateQueries({ queryKey: WEAKNESS_KEY })
    },
  })
}
