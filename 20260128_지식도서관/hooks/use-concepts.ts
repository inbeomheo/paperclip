"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import type { Concept, CreateConceptInput, UpdateConceptInput } from "@/types"

const CONCEPTS_KEY = ["concepts"]

// API 함수들
async function fetchConcepts(params?: {
  search?: string
  status?: string
  domain?: string
}): Promise<Concept[]> {
  const searchParams = new URLSearchParams()
  if (params?.search) searchParams.set("search", params.search)
  if (params?.status) searchParams.set("status", params.status)
  if (params?.domain) searchParams.set("domain", params.domain)

  const url = `/api/concepts${searchParams.toString() ? `?${searchParams}` : ""}`
  const res = await fetch(url)
  if (!res.ok) throw new Error("개념 목록을 불러오는데 실패했습니다.")
  return res.json()
}

async function fetchConcept(id: string): Promise<Concept> {
  const res = await fetch(`/api/concepts/${id}`)
  if (!res.ok) throw new Error("개념을 불러오는데 실패했습니다.")
  return res.json()
}

async function createConcept(input: CreateConceptInput): Promise<Concept> {
  const res = await fetch("/api/concepts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  if (!res.ok) {
    const error = await res.json()
    throw new Error(error.error || "개념 생성에 실패했습니다.")
  }
  return res.json()
}

async function updateConcept({
  id,
  ...input
}: UpdateConceptInput & { id: string }): Promise<Concept> {
  const res = await fetch(`/api/concepts/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  if (!res.ok) {
    const error = await res.json()
    throw new Error(error.error || "개념 수정에 실패했습니다.")
  }
  return res.json()
}

async function deleteConcept(id: string): Promise<void> {
  const res = await fetch(`/api/concepts/${id}`, { method: "DELETE" })
  if (!res.ok) throw new Error("개념 삭제에 실패했습니다.")
}

// 훅들
export function useConcepts(params?: {
  search?: string
  status?: string
  domain?: string
}) {
  return useQuery({
    queryKey: [...CONCEPTS_KEY, params],
    queryFn: () => fetchConcepts(params),
  })
}

export function useConcept(id: string) {
  return useQuery({
    queryKey: [...CONCEPTS_KEY, id],
    queryFn: () => fetchConcept(id),
    enabled: !!id,
  })
}

export function useCreateConcept() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createConcept,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CONCEPTS_KEY })
    },
  })
}

export function useUpdateConcept() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateConcept,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: CONCEPTS_KEY })
      queryClient.setQueryData([...CONCEPTS_KEY, data.id], data)
    },
  })
}

export function useDeleteConcept() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteConcept,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CONCEPTS_KEY })
    },
  })
}
