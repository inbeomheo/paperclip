import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DailyLog,
  CreateDailyLogInput,
  UpdateDailyLogInput,
  DailyLogField,
} from "@/types";

// 날짜로 조회
export function useDailyLog(date: string) {
  return useQuery<DailyLog | null>({
    queryKey: ["daily-log", date],
    queryFn: async () => {
      const res = await fetch(`/api/daily-logs/${date}`);
      if (res.status === 404) {
        return null;
      }
      if (!res.ok) {
        throw new Error("일간 로그 조회 실패");
      }
      return res.json();
    },
  });
}

// 기간으로 조회
export function useDailyLogs(startDate: string, endDate: string) {
  return useQuery<DailyLog[]>({
    queryKey: ["daily-logs", startDate, endDate],
    queryFn: async () => {
      const res = await fetch(
        `/api/daily-logs?startDate=${startDate}&endDate=${endDate}`
      );
      if (!res.ok) {
        throw new Error("일간 로그 목록 조회 실패");
      }
      return res.json();
    },
  });
}

// 생성/업데이트 (upsert)
export function useUpsertDailyLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateDailyLogInput) => {
      const res = await fetch("/api/daily-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        throw new Error("일간 로그 저장 실패");
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["daily-log", data.logDate] });
      queryClient.invalidateQueries({ queryKey: ["daily-logs"] });
    },
  });
}

// 업데이트
export function useUpdateDailyLog(date: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateDailyLogInput) => {
      const res = await fetch(`/api/daily-logs/${date}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        throw new Error("일간 로그 업데이트 실패");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["daily-log", date] });
      queryClient.invalidateQueries({ queryKey: ["daily-logs"] });
    },
  });
}

// 삭제
export function useDeleteDailyLog(date: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/daily-logs/${date}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error("일간 로그 삭제 실패");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["daily-log", date] });
      queryClient.invalidateQueries({ queryKey: ["daily-logs"] });
    },
  });
}

// 필드 증가
export function useIncrementDailyLogField(date: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (field: DailyLogField) => {
      const res = await fetch(`/api/daily-logs/${date}/increment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ field }),
      });
      if (!res.ok) {
        throw new Error("필드 증가 실패");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["daily-log", date] });
      queryClient.invalidateQueries({ queryKey: ["daily-logs"] });
    },
  });
}
