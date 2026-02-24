"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Concept, CreateConceptInput, UpdateConceptInput } from "@/types";

const CONCEPTS_KEY = ["concepts"];

// 개념 목록 조회
export function useConcepts(filters?: {
  status?: string;
  domain?: string;
  search?: string;
}) {
  const params = new URLSearchParams();
  if (filters?.status) params.set("status", filters.status);
  if (filters?.domain) params.set("domain", filters.domain);
  if (filters?.search) params.set("search", filters.search);

  const queryString = params.toString();
  const url = `/api/concepts${queryString ? `?${queryString}` : ""}`;

  return useQuery<Concept[]>({
    queryKey: [...CONCEPTS_KEY, filters],
    queryFn: async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch concepts");
      return res.json();
    },
  });
}

// 개념 상세 조회
export function useConcept(id: string | null) {
  return useQuery<Concept>({
    queryKey: [...CONCEPTS_KEY, id],
    queryFn: async () => {
      const res = await fetch(`/api/concepts/${id}`);
      if (!res.ok) throw new Error("Failed to fetch concept");
      return res.json();
    },
    enabled: !!id,
  });
}

// 개념 생성
export function useCreateConcept() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateConceptInput) => {
      const res = await fetch("/api/concepts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to create concept");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CONCEPTS_KEY });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

// 개념 수정
export function useUpdateConcept() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateConceptInput }) => {
      const res = await fetch(`/api/concepts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update concept");
      }
      return res.json();
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: CONCEPTS_KEY });
      queryClient.invalidateQueries({ queryKey: [...CONCEPTS_KEY, id] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

// 개념 삭제
export function useDeleteConcept() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/concepts/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to delete concept");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CONCEPTS_KEY });
      queryClient.invalidateQueries({ queryKey: ["relations"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

// 백링크 조회 (해당 개념을 참조하는 다른 개념들)
export interface BacklinkContext {
  text: string;
  field: "description" | "definitionL5";
  isLinked: boolean; // true: [[link]], false: unlinked mention
}

export interface Backlink {
  id: string;
  title: string;
  status: string;
  domain: string | null;
  createdAt: string;
  updatedAt: string;
  contexts: BacklinkContext[];
  mentionCount: number;
}

export interface BacklinksResponse {
  backlinks: Backlink[];
  stats: {
    total: number;
    linked: number;
    unlinked: number;
  };
}

export interface UseBacklinksOptions {
  includeUnlinked?: boolean;
  sortBy?: "updatedAt" | "title" | "mentionCount";
  sortOrder?: "asc" | "desc";
}

export function useBacklinks(conceptId: string | null, options?: UseBacklinksOptions) {
  const { includeUnlinked = true, sortBy = "updatedAt", sortOrder = "desc" } = options || {};

  return useQuery<BacklinksResponse>({
    queryKey: [...CONCEPTS_KEY, conceptId, "backlinks", { includeUnlinked, sortBy, sortOrder }],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set("includeUnlinked", String(includeUnlinked));
      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);

      const res = await fetch(`/api/concepts/${conceptId}/backlinks?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch backlinks");
      return res.json();
    },
    enabled: !!conceptId,
  });
}

// 개념 복제
export function useDuplicateConcept() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/concepts/${id}/duplicate`, {
        method: "POST",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to duplicate concept");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CONCEPTS_KEY });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}
