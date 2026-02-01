"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Search, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useSearch, type ConceptSearchResult } from "@/hooks/use-search";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";

interface InlineConceptSearchProps {
  onSelect: (concept: { id: string; title: string }) => void;
  excludeIds?: string[];
  placeholder?: string;
  autoFocus?: boolean;
}

export function InlineConceptSearch({
  onSelect,
  excludeIds = [],
  placeholder = "개념 검색...",
  autoFocus = false,
}: InlineConceptSearchProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const debouncedQuery = useDebounce(query, 300);

  const { data, isLoading } = useSearch(debouncedQuery, {
    types: ["concept"],
    limit: 10,
  });

  // 제외 ID 필터링
  const filteredResults = (data?.results || [])
    .filter((r): r is ConceptSearchResult => r.type === "concept")
    .filter((r) => !excludeIds.includes(r.id))
    .slice(0, 5);

  // 결과가 있으면 드롭다운 열기
  useEffect(() => {
    if (debouncedQuery.length >= 2 && filteredResults.length > 0) {
      setIsOpen(true);
      setSelectedIndex(0);
    } else if (debouncedQuery.length < 2) {
      setIsOpen(false);
    }
  }, [debouncedQuery, filteredResults.length]);

  // 키보드 네비게이션
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!isOpen) return;

      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev < filteredResults.length - 1 ? prev + 1 : prev
          );
          break;
        case "ArrowUp":
          e.preventDefault();
          setSelectedIndex((prev) => (prev > 0 ? prev - 1 : prev));
          break;
        case "Enter":
          e.preventDefault();
          if (filteredResults[selectedIndex]) {
            handleSelect(filteredResults[selectedIndex]);
          }
          break;
        case "Escape":
          e.preventDefault();
          setIsOpen(false);
          setQuery("");
          break;
      }
    },
    [isOpen, filteredResults, selectedIndex]
  );

  const handleSelect = (concept: ConceptSearchResult) => {
    onSelect({ id: concept.id, title: concept.title });
    setQuery("");
    setIsOpen(false);
  };

  // 스크롤 위치 조정
  useEffect(() => {
    if (listRef.current && isOpen) {
      const selectedEl = listRef.current.children[selectedIndex] as HTMLElement;
      selectedEl?.scrollIntoView({ block: "nearest" });
    }
  }, [selectedIndex, isOpen]);

  return (
    <div className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => query.length >= 2 && filteredResults.length > 0 && setIsOpen(true)}
          onBlur={() => setTimeout(() => setIsOpen(false), 150)}
          placeholder={placeholder}
          autoFocus={autoFocus}
          className="pl-9 pr-9"
        />
        {isLoading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-gray-400" />
        )}
      </div>

      {/* 드롭다운 결과 */}
      {isOpen && filteredResults.length > 0 && (
        <ul
          ref={listRef}
          className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-60 overflow-auto"
        >
          {filteredResults.map((result, index) => (
            <li
              key={result.id}
              onClick={() => handleSelect(result)}
              className={cn(
                "px-3 py-2 cursor-pointer transition-colors",
                index === selectedIndex
                  ? "bg-blue-50 dark:bg-blue-900/30"
                  : "hover:bg-gray-50 dark:hover:bg-gray-700"
              )}
            >
              <p className="font-medium text-sm dark:text-white truncate">
                {result.title}
              </p>
              {result.description && (
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {result.description}
                </p>
              )}
              {result.domain && (
                <span className="text-xs text-blue-500">{result.domain}</span>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* 검색 중 & 결과 없음 */}
      {isOpen && debouncedQuery.length >= 2 && !isLoading && filteredResults.length === 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-3 text-center text-sm text-gray-500">
          검색 결과가 없습니다
        </div>
      )}
    </div>
  );
}
