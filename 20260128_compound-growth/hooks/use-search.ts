import { useQuery } from "@tanstack/react-query";

export interface SearchMatch {
  field: string;
  text: string;
  isTitle: boolean;
}

export interface ConceptSearchResult {
  type: "concept";
  id: string;
  title: string;
  description: string | null;
  domain: string | null;
  conceptType: string;
  status: string;
  createdAt: string;
  matches: SearchMatch[];
  relevanceScore: number;
}

export interface DailyNoteSearchResult {
  type: "dailyNote";
  id: string;
  date: string;
  preview: string | null;
  createdAt: string;
  matches: SearchMatch[];
  relevanceScore: number;
}

export interface FlashcardSearchResult {
  type: "flashcard";
  id: string;
  front: string;
  back: string;
  conceptTitle: string | null;
  conceptId: string | null;
  createdAt: string;
  matches: SearchMatch[];
  relevanceScore: number;
}

export interface SocratesSearchResult {
  type: "socrates";
  id: string;
  stage: string;
  question: string;
  answer: string | null;
  conceptTitle: string | null;
  conceptId: string | null;
  createdAt: string;
  matches: SearchMatch[];
  relevanceScore: number;
}

export interface TagSearchResult {
  type: "tag";
  id: string;
  name: string;
  conceptCount: number;
  relevanceScore: number;
}

export type SearchResult =
  | ConceptSearchResult
  | DailyNoteSearchResult
  | FlashcardSearchResult
  | SocratesSearchResult
  | TagSearchResult;

export interface SearchResponse {
  results: SearchResult[];
  counts: {
    concept: number;
    dailyNote: number;
    flashcard: number;
    socrates: number;
    tag: number;
  };
  total: number;
}

export interface SearchOptions {
  types?: ("concept" | "dailyNote" | "flashcard" | "socrates" | "tag")[];
  status?: string;
  domain?: string;
  limit?: number;
}

async function fetchSearch(query: string, options?: SearchOptions): Promise<SearchResponse> {
  const params = new URLSearchParams();
  params.set("q", query);

  if (options?.types?.length) {
    params.set("type", options.types.join(","));
  }
  if (options?.status) {
    params.set("status", options.status);
  }
  if (options?.domain) {
    params.set("domain", options.domain);
  }
  if (options?.limit) {
    params.set("limit", String(options.limit));
  }

  const response = await fetch(`/api/search?${params.toString()}`);
  if (!response.ok) {
    throw new Error("Failed to search");
  }
  return response.json();
}

export function useSearch(query: string, options?: SearchOptions) {
  return useQuery({
    queryKey: ["search", query, options],
    queryFn: () => fetchSearch(query, options),
    enabled: query.trim().length >= 2,
    staleTime: 30 * 1000, // 30초
  });
}
