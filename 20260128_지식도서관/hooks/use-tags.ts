"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

// 태그 타입
export interface Tag {
  id: string
  name: string
  color: string
  createdAt: string
  _count?: {
    concepts: number
  }
}

// 태그 상세 (개념 포함)
export interface TagWithConcepts extends Tag {
  concepts: Array<{
    id: string
    title: string
    status: string
    domain: string | null
    updatedAt: string
  }>
}

// 태그 생성/수정 입력
export interface TagInput {
  name: string
  color?: string
}

// 태그 목록 조회
async function fetchTags(): Promise<Tag[]> {
  const res = await fetch("/api/tags")
  if (!res.ok) throw new Error("태그 목록을 불러오는데 실패했습니다.")
  return res.json()
}

export function useTags() {
  return useQuery({
    queryKey: ["tags"],
    queryFn: fetchTags,
  })
}

// 특정 태그 조회 (개념 포함)
async function fetchTag(id: string): Promise<TagWithConcepts> {
  const res = await fetch(`/api/tags/${id}`)
  if (!res.ok) throw new Error("태그를 불러오는데 실패했습니다.")
  return res.json()
}

export function useTag(id: string) {
  return useQuery({
    queryKey: ["tags", id],
    queryFn: () => fetchTag(id),
    enabled: !!id,
  })
}

// 태그 생성
async function createTag(input: TagInput): Promise<Tag> {
  const res = await fetch("/api/tags", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  if (!res.ok) {
    const error = await res.json()
    throw new Error(error.error || "태그 생성에 실패했습니다.")
  }
  return res.json()
}

export function useCreateTag() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createTag,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tags"] })
    },
  })
}

// 태그 수정
async function updateTag({ id, ...input }: TagInput & { id: string }): Promise<Tag> {
  const res = await fetch(`/api/tags/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  if (!res.ok) {
    const error = await res.json()
    throw new Error(error.error || "태그 수정에 실패했습니다.")
  }
  return res.json()
}

export function useUpdateTag() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateTag,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["tags"] })
      queryClient.invalidateQueries({ queryKey: ["tags", variables.id] })
    },
  })
}

// 태그 삭제
async function deleteTag(id: string): Promise<void> {
  const res = await fetch(`/api/tags/${id}`, {
    method: "DELETE",
  })
  if (!res.ok) {
    const error = await res.json()
    throw new Error(error.error || "태그 삭제에 실패했습니다.")
  }
}

export function useDeleteTag() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteTag,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tags"] })
      queryClient.invalidateQueries({ queryKey: ["concepts"] })
    },
  })
}
