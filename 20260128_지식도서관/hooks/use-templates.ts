"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

export interface Template {
  id: string
  name: string
  description: string | null
  descriptionTpl: string | null
  definitionL5: string | null
  type: string
  domain: string | null
  isDefault: boolean
  createdAt: Date
  updatedAt: Date
}

export interface CreateTemplateInput {
  name: string
  description?: string
  descriptionTpl?: string
  definitionL5?: string
  type?: string
  domain?: string
}

export interface UpdateTemplateInput {
  name?: string
  description?: string
  descriptionTpl?: string
  definitionL5?: string
  type?: string
  domain?: string
}

// 템플릿 목록 조회
export function useTemplates() {
  return useQuery<Template[]>({
    queryKey: ["templates"],
    queryFn: async () => {
      const res = await fetch("/api/templates")
      if (!res.ok) throw new Error("Failed to fetch templates")
      return res.json()
    },
  })
}

// 단일 템플릿 조회
export function useTemplate(id: string) {
  return useQuery<Template>({
    queryKey: ["templates", id],
    queryFn: async () => {
      const res = await fetch(`/api/templates/${id}`)
      if (!res.ok) throw new Error("Failed to fetch template")
      return res.json()
    },
    enabled: !!id,
  })
}

// 템플릿 생성
export function useCreateTemplate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreateTemplateInput) => {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "Failed to create template")
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["templates"] })
    },
  })
}

// 템플릿 수정
export function useUpdateTemplate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      id,
      ...data
    }: UpdateTemplateInput & { id: string }) => {
      const res = await fetch(`/api/templates/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "Failed to update template")
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["templates"] })
    },
  })
}

// 템플릿 삭제
export function useDeleteTemplate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/templates/${id}`, {
        method: "DELETE",
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "Failed to delete template")
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["templates"] })
    },
  })
}
