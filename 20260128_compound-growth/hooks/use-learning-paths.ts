"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { LearningPath, CreateLearningPathInput, UpdateLearningPathInput, Concept } from "@/types";

const PATHS_KEY = ["learning-paths"];

export interface LearningPathWithConcepts extends LearningPath {
  concepts: Concept[];
  progress: number;
}

// 학습 경로 목록 조회
export function useLearningPaths(options?: { domain?: string; includeCompleted?: boolean }) {
  const params = new URLSearchParams();
  if (options?.domain) params.set("domain", options.domain);
  if (options?.includeCompleted) params.set("includeCompleted", "true");

  const queryString = params.toString();

  return useQuery<LearningPathWithConcepts[]>({
    queryKey: [...PATHS_KEY, options],
    queryFn: async () => {
      const res = await fetch(`/api/learning-paths${queryString ? `?${queryString}` : ""}`);
      if (!res.ok) throw new Error("Failed to fetch learning paths");
      return res.json();
    },
  });
}

// 단일 학습 경로 조회
export function useLearningPath(id: string | null) {
  return useQuery<LearningPathWithConcepts>({
    queryKey: [...PATHS_KEY, id],
    queryFn: async () => {
      const res = await fetch(`/api/learning-paths/${id}`);
      if (!res.ok) throw new Error("Failed to fetch learning path");
      return res.json();
    },
    enabled: !!id,
  });
}

// 학습 경로 생성
export function useCreateLearningPath() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateLearningPathInput) => {
      const res = await fetch("/api/learning-paths", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to create learning path");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PATHS_KEY });
    },
  });
}

// 학습 경로 수정
export function useUpdateLearningPath() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateLearningPathInput }) => {
      const res = await fetch(`/api/learning-paths/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update learning path");
      }
      return res.json();
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: PATHS_KEY });
      queryClient.invalidateQueries({ queryKey: [...PATHS_KEY, id] });
    },
  });
}

// 학습 경로 삭제
export function useDeleteLearningPath() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/learning-paths/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to delete learning path");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PATHS_KEY });
    },
  });
}

// 학습 경로 자동 생성
export function useGenerateLearningPath() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (options?: {
      domain?: string;
      targetConceptId?: string;
      maxConcepts?: number;
    }) => {
      const res = await fetch("/api/learning-paths/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(options || {}),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to generate learning path");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PATHS_KEY });
    },
  });
}

// 진행 상태 업데이트 (다음 개념으로)
export function useAdvanceLearningPath() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      // 먼저 현재 경로 조회
      const pathRes = await fetch(`/api/learning-paths/${id}`);
      if (!pathRes.ok) throw new Error("Failed to fetch learning path");
      const path = await pathRes.json();

      const conceptIds = path.conceptIds as string[];
      const newIdx = path.currentIdx + 1;
      const completed = newIdx >= conceptIds.length;

      const res = await fetch(`/api/learning-paths/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentIdx: completed ? conceptIds.length : newIdx,
          completed,
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to advance learning path");
      }
      return res.json();
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: PATHS_KEY });
      queryClient.invalidateQueries({ queryKey: [...PATHS_KEY, id] });
    },
  });
}
