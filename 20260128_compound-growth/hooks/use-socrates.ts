"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { SocratesLog, CreateSocratesLogInput, UpdateSocratesLogInput } from "@/types";

const SOCRATES_KEY = ["socrates"];

// 소크라테스 로그 목록 조회
export function useSocratesLogs(conceptId?: string) {
  const params = new URLSearchParams();
  if (conceptId) params.set("conceptId", conceptId);

  const queryString = params.toString();
  const url = `/api/socrates${queryString ? `?${queryString}` : ""}`;

  return useQuery<SocratesLog[]>({
    queryKey: [...SOCRATES_KEY, { conceptId }],
    queryFn: async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch socrates logs");
      return res.json();
    },
  });
}

// 소크라테스 로그 상세 조회
export function useSocratesLog(id: string | null) {
  return useQuery<SocratesLog>({
    queryKey: [...SOCRATES_KEY, id],
    queryFn: async () => {
      const res = await fetch(`/api/socrates/${id}`);
      if (!res.ok) throw new Error("Failed to fetch socrates log");
      return res.json();
    },
    enabled: !!id,
  });
}

// 소크라테스 로그 생성
export function useCreateSocratesLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateSocratesLogInput) => {
      const res = await fetch("/api/socrates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to create socrates log");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SOCRATES_KEY });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

// 소크라테스 로그 수정
export function useUpdateSocratesLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateSocratesLogInput }) => {
      const res = await fetch(`/api/socrates/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update socrates log");
      }
      return res.json();
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: SOCRATES_KEY });
      queryClient.invalidateQueries({ queryKey: [...SOCRATES_KEY, id] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}
