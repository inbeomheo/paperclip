"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { DailyNote, CreateDailyNoteInput, UpdateDailyNoteInput } from "@/types";

const DAILY_KEY = ["daily"];

// 일간 노트 목록 조회
export function useDailyNotes(limit?: number) {
  const params = new URLSearchParams();
  if (limit) params.set("limit", limit.toString());

  const queryString = params.toString();
  const url = `/api/daily${queryString ? `?${queryString}` : ""}`;

  return useQuery<DailyNote[]>({
    queryKey: [...DAILY_KEY, { limit }],
    queryFn: async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch daily notes");
      return res.json();
    },
  });
}

// 특정 날짜 일간 노트 조회
export function useDailyNote(date: string | null) {
  return useQuery<DailyNote>({
    queryKey: [...DAILY_KEY, date],
    queryFn: async () => {
      const res = await fetch(`/api/daily/${date}`);
      if (!res.ok) {
        if (res.status === 404) return null;
        throw new Error("Failed to fetch daily note");
      }
      return res.json();
    },
    enabled: !!date,
  });
}

// 일간 노트 생성
export function useCreateDailyNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateDailyNoteInput) => {
      const res = await fetch("/api/daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to create daily note");
      }
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: DAILY_KEY });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

// 일간 노트 수정
export function useUpdateDailyNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ date, data }: { date: string; data: UpdateDailyNoteInput }) => {
      const res = await fetch(`/api/daily/${date}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update daily note");
      }
      return res.json();
    },
    onSuccess: (_, { date }) => {
      queryClient.invalidateQueries({ queryKey: DAILY_KEY });
      queryClient.invalidateQueries({ queryKey: [...DAILY_KEY, date] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}
