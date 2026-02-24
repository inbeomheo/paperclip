"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface Template {
  id: string;
  name: string;
  type: "concept" | "daily" | "socrates";
  isDefault: boolean;
  content: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTemplateInput {
  name: string;
  type: "concept" | "daily" | "socrates";
  content: Record<string, string>;
  isDefault?: boolean;
}

// 템플릿 목록 조회
export function useTemplates(type?: string) {
  return useQuery<Template[]>({
    queryKey: ["templates", type],
    queryFn: async () => {
      const url = type ? `/api/templates?type=${type}` : "/api/templates";
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch templates");
      return res.json();
    },
  });
}

// 기본 템플릿 조회
export function useDefaultTemplate(type: string) {
  return useQuery<Template | null>({
    queryKey: ["templates", type, "default"],
    queryFn: async () => {
      const res = await fetch(`/api/templates?type=${type}`);
      if (!res.ok) throw new Error("Failed to fetch templates");
      const templates: Template[] = await res.json();
      return templates.find((t) => t.isDefault) || null;
    },
  });
}

// 템플릿 생성
export function useCreateTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateTemplateInput) => {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error("Failed to create template");
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["templates"] });
      queryClient.invalidateQueries({ queryKey: ["templates", variables.type] });
    },
  });
}

// 템플릿 수정
export function useUpdateTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...data
    }: Partial<CreateTemplateInput> & { id: string }) => {
      const res = await fetch(`/api/templates/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update template");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["templates"] });
    },
  });
}

// 템플릿 삭제
export function useDeleteTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/templates/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete template");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["templates"] });
    },
  });
}

// 기본 템플릿 콘텐츠
export const DEFAULT_TEMPLATES = {
  concept: {
    description: "## 정의\n\n## 핵심 포인트\n- \n\n## 예시\n\n## 관련 개념\n",
    definitionL5: "",
  },
  daily: {
    curiosity: "오늘 궁금했던 것:\n- ",
    execution: "오늘 실행한 것:\n- ",
    feedback: "피드백/회고:\n- ",
    insightL5: "",
  },
  socrates: {
    whatAnswer: "",
    howAnswer: "",
    whyAnswer: "",
    whatIfAnswer: "",
    soWhatAnswer: "",
  },
};
