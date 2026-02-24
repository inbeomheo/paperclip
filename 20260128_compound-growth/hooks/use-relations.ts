"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Relation, CreateRelationInput } from "@/types";

const RELATIONS_KEY = ["relations"];

// 관계 목록 조회
export function useRelations() {
  return useQuery<Relation[]>({
    queryKey: RELATIONS_KEY,
    queryFn: async () => {
      const res = await fetch("/api/relations");
      if (!res.ok) throw new Error("Failed to fetch relations");
      return res.json();
    },
  });
}

// 관계 생성
export function useCreateRelation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateRelationInput) => {
      const res = await fetch("/api/relations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to create relation");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RELATIONS_KEY });
      queryClient.invalidateQueries({ queryKey: ["concepts"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

// 관계 삭제
export function useDeleteRelation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/relations/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to delete relation");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RELATIONS_KEY });
      queryClient.invalidateQueries({ queryKey: ["concepts"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}
