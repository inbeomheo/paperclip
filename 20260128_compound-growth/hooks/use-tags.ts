"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Tag, CreateTagInput, UpdateTagInput } from "@/types";

const TAGS_KEY = ["tags"];

// 태그 목록 조회
export function useTags(search?: string) {
  const params = new URLSearchParams();
  if (search) params.set("search", search);

  const queryString = params.toString();
  const url = `/api/tags${queryString ? `?${queryString}` : ""}`;

  return useQuery<Tag[]>({
    queryKey: [...TAGS_KEY, search],
    queryFn: async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch tags");
      return res.json();
    },
  });
}

// 태그 상세 조회
export function useTag(id: string | null) {
  return useQuery<Tag & { concepts: { concept: { id: string; title: string; status: string } }[] }>({
    queryKey: [...TAGS_KEY, id],
    queryFn: async () => {
      const res = await fetch(`/api/tags/${id}`);
      if (!res.ok) throw new Error("Failed to fetch tag");
      return res.json();
    },
    enabled: !!id,
  });
}

// 태그 생성
export function useCreateTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateTagInput) => {
      const res = await fetch("/api/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to create tag");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TAGS_KEY });
    },
  });
}

// 태그 수정
export function useUpdateTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateTagInput }) => {
      const res = await fetch(`/api/tags/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update tag");
      }
      return res.json();
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: TAGS_KEY });
      queryClient.invalidateQueries({ queryKey: [...TAGS_KEY, id] });
    },
  });
}

// 태그 삭제
export function useDeleteTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/tags/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to delete tag");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TAGS_KEY });
      queryClient.invalidateQueries({ queryKey: ["concepts"] });
    },
  });
}

// 태그 병합
export function useMergeTags() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ sourceId, targetId }: { sourceId: string; targetId: string }) => {
      const res = await fetch(`/api/tags/${sourceId}/merge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetId }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to merge tags");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TAGS_KEY });
      queryClient.invalidateQueries({ queryKey: ["concepts"] });
    },
  });
}
