"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  Retrospective,
  RetrospectiveType,
  CreateRetrospectiveInput,
  UpdateRetrospectiveInput,
} from "@/types";

const RETROSPECTIVES_KEY = ["retrospectives"];

// 회고 목록 조회
export function useRetrospectives(options?: { type?: RetrospectiveType; limit?: number }) {
  const params = new URLSearchParams();
  if (options?.type) params.set("type", options.type);
  if (options?.limit) params.set("limit", String(options.limit));

  const queryString = params.toString();

  return useQuery<Retrospective[]>({
    queryKey: [...RETROSPECTIVES_KEY, options],
    queryFn: async () => {
      const res = await fetch(`/api/retrospectives${queryString ? `?${queryString}` : ""}`);
      if (!res.ok) throw new Error("Failed to fetch retrospectives");
      return res.json();
    },
  });
}

// 단일 회고 조회
export function useRetrospective(id: string | null) {
  return useQuery<Retrospective>({
    queryKey: [...RETROSPECTIVES_KEY, id],
    queryFn: async () => {
      const res = await fetch(`/api/retrospectives/${id}`);
      if (!res.ok) throw new Error("Failed to fetch retrospective");
      return res.json();
    },
    enabled: !!id,
  });
}

// 회고 생성
export function useCreateRetrospective() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateRetrospectiveInput) => {
      const res = await fetch("/api/retrospectives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to create retrospective");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RETROSPECTIVES_KEY });
    },
  });
}

// 회고 수정
export function useUpdateRetrospective() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateRetrospectiveInput }) => {
      const res = await fetch(`/api/retrospectives/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update retrospective");
      }
      return res.json();
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: RETROSPECTIVES_KEY });
      queryClient.invalidateQueries({ queryKey: [...RETROSPECTIVES_KEY, id] });
    },
  });
}

// 회고 삭제
export function useDeleteRetrospective() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/retrospectives/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to delete retrospective");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RETROSPECTIVES_KEY });
    },
  });
}

// 주간/월간 기간 계산 유틸리티
export function getWeekRange(date: Date = new Date()): { start: Date; end: Date } {
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1); // 월요일 시작
  const start = new Date(date);
  start.setDate(diff);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

export function getMonthRange(date: Date = new Date()): { start: Date; end: Date } {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}
