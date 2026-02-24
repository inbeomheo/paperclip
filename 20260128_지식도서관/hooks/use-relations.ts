"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import type { RelationWithConcepts, CreateRelationInput, Concept, ConceptStatus, ConceptType } from "@/types"

const RELATIONS_KEY = ["relations"]
const RELATED_CONCEPTS_KEY = "relatedConcepts"

async function fetchRelations(): Promise<RelationWithConcepts[]> {
  const res = await fetch("/api/relations")
  if (!res.ok) throw new Error("관계 목록을 불러오는데 실패했습니다.")
  return res.json()
}

async function createRelation(
  input: CreateRelationInput
): Promise<RelationWithConcepts> {
  const res = await fetch("/api/relations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  if (!res.ok) {
    const error = await res.json()
    throw new Error(error.error || "관계 생성에 실패했습니다.")
  }
  return res.json()
}

async function deleteRelation(id: string): Promise<void> {
  const res = await fetch(`/api/relations/${id}`, { method: "DELETE" })
  if (!res.ok) throw new Error("관계 삭제에 실패했습니다.")
}

export function useRelations() {
  return useQuery({
    queryKey: RELATIONS_KEY,
    queryFn: fetchRelations,
  })
}

export function useCreateRelation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createRelation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RELATIONS_KEY })
      queryClient.invalidateQueries({ queryKey: ["concepts"] })
    },
  })
}

export function useDeleteRelation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteRelation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RELATIONS_KEY })
      queryClient.invalidateQueries({ queryKey: ["concepts"] })
      queryClient.invalidateQueries({ queryKey: [RELATED_CONCEPTS_KEY] })
    },
  })
}

// 관련 개념 타입
export interface RelatedConceptItem {
  id: string
  title: string
  status: ConceptStatus
  type: ConceptType
  domain: string | null
  definitionL5: string | null
  distance: number
}

export interface RelatedConceptsResponse {
  conceptId: string
  maxDistance: number
  totalCount: number
  byDistance: Record<number, Array<{
    id: string
    title: string
    status: ConceptStatus
    type: ConceptType
    domain: string | null
    definitionL5: string | null
  }>>
  concepts: RelatedConceptItem[]
}

async function fetchRelatedConcepts(
  conceptId: string,
  maxDistance: number
): Promise<RelatedConceptsResponse> {
  const res = await fetch(
    `/api/concepts/${conceptId}/related?maxDistance=${maxDistance}`
  )
  if (!res.ok) throw new Error("관련 개념을 불러오는데 실패했습니다.")
  return res.json()
}

export function useRelatedConcepts(conceptId: string, maxDistance: number = 3) {
  return useQuery({
    queryKey: [RELATED_CONCEPTS_KEY, conceptId, maxDistance],
    queryFn: () => fetchRelatedConcepts(conceptId, maxDistance),
    enabled: !!conceptId,
  })
}
