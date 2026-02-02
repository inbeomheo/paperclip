"use client"

import { useQuery } from "@tanstack/react-query"
import { useState, useEffect, useCallback, useRef } from "react"

interface SearchResultConcept {
  id: string
  title: string
  description: string | null
  status: string
  domain: string | null
  snippet?: string
  matchedField?: string
}

interface SearchResultTag {
  id: string
  name: string
  color: string
  conceptCount: number
}

interface SearchResultDailyNote {
  id: string
  date: string
  matchedField?: string
  snippet: string
}

export interface SearchResults {
  concepts: SearchResultConcept[]
  tags: SearchResultTag[]
  dailyNotes: SearchResultDailyNote[]
  usedFTS?: boolean
}

// Debounce 훅
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(timer)
    }
  }, [value, delay])

  return debouncedValue
}

// Debounce 유틸리티 함수
export function debounce<T extends (...args: Parameters<T>) => ReturnType<T>>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null

  return (...args: Parameters<T>) => {
    if (timeout) {
      clearTimeout(timeout)
    }
    timeout = setTimeout(() => {
      func(...args)
    }, wait)
  }
}

// 검색 API 호출
async function searchAll(query: string): Promise<SearchResults> {
  if (!query || query.trim().length < 1) {
    return { concepts: [], tags: [], dailyNotes: [], usedFTS: false }
  }

  const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
  if (!res.ok) {
    throw new Error("검색에 실패했습니다.")
  }
  return res.json()
}

// 검색 훅
export function useSearch(query: string, enabled: boolean = true) {
  const debouncedQuery = useDebounce(query, 300)

  return useQuery({
    queryKey: ["search", debouncedQuery],
    queryFn: () => searchAll(debouncedQuery),
    enabled: enabled && debouncedQuery.length >= 1,
    staleTime: 1000 * 60, // 1분간 캐시
  })
}

// 디바운스 적용 검색 훅 (콜백 방식)
export function useDebouncedSearch(delay: number = 300) {
  const [query, setQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const updateQuery = useCallback(
    (newQuery: string) => {
      setQuery(newQuery)

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }

      timeoutRef.current = setTimeout(() => {
        setDebouncedQuery(newQuery)
      }, delay)
    },
    [delay]
  )

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  const searchResult = useQuery({
    queryKey: ["search", debouncedQuery],
    queryFn: () => searchAll(debouncedQuery),
    enabled: debouncedQuery.length >= 1,
    staleTime: 1000 * 60,
  })

  return {
    query,
    setQuery: updateQuery,
    ...searchResult,
  }
}

// 최근 검색어 관리
const RECENT_SEARCHES_KEY = "recent-searches"
const MAX_RECENT_SEARCHES = 5

export function getRecentSearches(): string[] {
  if (typeof window === "undefined") return []
  try {
    const stored = localStorage.getItem(RECENT_SEARCHES_KEY)
    return stored ? JSON.parse(stored) : []
  } catch {
    return []
  }
}

export function addRecentSearch(query: string): void {
  if (typeof window === "undefined" || !query.trim()) return
  try {
    const recent = getRecentSearches()
    const filtered = recent.filter((s) => s !== query)
    const updated = [query, ...filtered].slice(0, MAX_RECENT_SEARCHES)
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated))
  } catch {
    // localStorage 오류 무시
  }
}

export function clearRecentSearches(): void {
  if (typeof window === "undefined") return
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY)
  } catch {
    // localStorage 오류 무시
  }
}
