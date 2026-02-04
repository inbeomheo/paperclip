"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  Lightbulb,
  Calendar,
  Loader2,
  Plus,
  FileText,
  Network,
  Brain,
  MessageCircle,
  Hash,
  Filter,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSearch, type SearchResult, type SearchOptions } from "@/hooks";
import { formatDate } from "@/lib/utils";
import { CONCEPT_STATUS } from "@/lib/constants";
import type { ConceptStatus } from "@/types";

interface SearchDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

type SearchType = "concept" | "dailyNote" | "flashcard" | "socrates" | "tag";

const TYPE_CONFIG = {
  concept: { icon: Lightbulb, label: "개념", color: "text-amber-500" },
  dailyNote: { icon: Calendar, label: "일간 노트", color: "text-blue-500" },
  flashcard: { icon: Brain, label: "플래시카드", color: "text-pink-500" },
  socrates: { icon: MessageCircle, label: "소크라테스", color: "text-green-500" },
  tag: { icon: Hash, label: "태그", color: "text-purple-500" },
};

// 하이라이트된 텍스트 렌더링
function HighlightedText({ text }: { text: string }) {
  const parts = text.split(/<<|>>/);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="bg-yellow-200 dark:bg-yellow-700 px-0.5 rounded">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

export function SearchDialog({ isOpen, onClose }: SearchDialogProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<SearchType[]>([
    "concept",
    "dailyNote",
    "flashcard",
    "socrates",
    "tag",
  ]);

  const searchOptions: SearchOptions = {
    types: selectedTypes.length === 5 ? undefined : selectedTypes,
  };

  const { data: searchData, isLoading } = useSearch(query, searchOptions);

  // ESC 키로 닫기
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }
  }, [isOpen, onClose]);

  // 다이얼로그가 닫힐 때 쿼리 초기화
  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setShowFilters(false);
    }
  }, [isOpen]);

  const handleSelect = useCallback(
    (result: SearchResult) => {
      onClose();
      switch (result.type) {
        case "concept":
          router.push(`/concepts/${result.id}`);
          break;
        case "dailyNote":
          router.push(`/daily?date=${result.date.split("T")[0]}`);
          break;
        case "flashcard":
          if (result.conceptId) {
            router.push(`/concepts/${result.conceptId}`);
          } else {
            router.push("/flashcards/manage");
          }
          break;
        case "socrates":
          if (result.conceptId) {
            router.push(`/socrates?conceptId=${result.conceptId}`);
          } else {
            router.push("/socrates");
          }
          break;
        case "tag":
          router.push(`/concepts?tag=${encodeURIComponent(result.name)}`);
          break;
      }
    },
    [router, onClose]
  );

  const toggleType = (type: SearchType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]">
      {/* 배경 오버레이 */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* 검색 다이얼로그 */}
      <div className="relative w-full max-w-xl bg-white dark:bg-gray-800 rounded-xl shadow-2xl overflow-hidden z-10">
        {/* 검색 입력 */}
        <div className="flex items-center border-b border-gray-200 dark:border-gray-700 px-4">
          <Search className="h-5 w-5 text-gray-400" />
          <Input
            type="text"
            placeholder="전체 검색... (2자 이상)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 border-0 focus:ring-0 text-lg h-14"
            autoFocus
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className={`h-8 w-8 ${showFilters ? "text-blue-500" : ""}`}
          >
            <Filter className="h-4 w-4" />
          </Button>
          {query && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setQuery("")}
              className="h-8 w-8"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* 필터 옵션 */}
        {showFilters && (
          <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-700 flex flex-wrap gap-2">
            {(Object.keys(TYPE_CONFIG) as SearchType[]).map((type) => {
              const config = TYPE_CONFIG[type];
              const isSelected = selectedTypes.includes(type);
              return (
                <Button
                  key={type}
                  variant={isSelected ? "default" : "outline"}
                  size="sm"
                  onClick={() => toggleType(type)}
                  className="text-xs h-7 gap-1"
                >
                  <config.icon className={`h-3 w-3 ${isSelected ? "" : config.color}`} />
                  {config.label}
                  {searchData?.counts && (
                    <span className="opacity-70">({searchData.counts[type]})</span>
                  )}
                </Button>
              );
            })}
          </div>
        )}

        {/* 검색 결과 */}
        <div className="max-h-[60vh] overflow-y-auto">
          {isLoading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            </div>
          )}

          {!isLoading && query.length >= 2 && searchData?.total === 0 && (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              검색 결과가 없습니다.
            </div>
          )}

          {!isLoading && searchData && searchData.total > 0 && (
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {searchData.results.map((result) => {
                const config = TYPE_CONFIG[result.type];
                const Icon = config.icon;

                return (
                  <button
                    key={`${result.type}-${result.id}`}
                    onClick={() => handleSelect(result)}
                    className="w-full flex items-start gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700 text-left transition-colors"
                  >
                    <Icon className={`h-5 w-5 ${config.color} shrink-0 mt-0.5`} />
                    <div className="flex-1 min-w-0">
                      {/* 결과 제목/헤더 */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium dark:text-gray-100">
                          {result.type === "concept" && result.title}
                          {result.type === "dailyNote" && formatDate(result.date)}
                          {result.type === "flashcard" && (
                            <HighlightedText text={result.front} />
                          )}
                          {result.type === "socrates" && (
                            <HighlightedText text={result.question} />
                          )}
                          {result.type === "tag" && `#${result.name}`}
                        </span>

                        {/* 상태 뱃지 (개념) */}
                        {result.type === "concept" && (
                          <Badge
                            className={`${CONCEPT_STATUS[result.status as ConceptStatus].bgColor} ${CONCEPT_STATUS[result.status as ConceptStatus].textColor} shrink-0 text-xs`}
                          >
                            {CONCEPT_STATUS[result.status as ConceptStatus].label}
                          </Badge>
                        )}

                        {/* 태그 카운트 */}
                        {result.type === "tag" && (
                          <Badge variant="outline" className="text-xs">
                            {result.conceptCount}개 개념
                          </Badge>
                        )}

                        {/* 소크라테스 스테이지 */}
                        {result.type === "socrates" && (
                          <Badge variant="outline" className="text-xs">
                            {result.stage}
                          </Badge>
                        )}
                      </div>

                      {/* 연결된 개념 */}
                      {(result.type === "flashcard" || result.type === "socrates") &&
                        result.conceptTitle && (
                          <p className="text-xs text-gray-400 mt-0.5">
                            → {result.conceptTitle}
                          </p>
                        )}

                      {/* 매칭 컨텍스트 */}
                      {"matches" in result && result.matches.length > 0 && (
                        <div className="mt-1 space-y-0.5">
                          {result.matches.slice(0, 2).map((match, idx) => (
                            <p
                              key={idx}
                              className="text-sm text-gray-500 dark:text-gray-400 line-clamp-1"
                            >
                              <span className="text-xs text-gray-400 mr-1">
                                [{match.field}]
                              </span>
                              <HighlightedText text={match.text} />
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* 초기 상태 - 빠른 액션 */}
          {!isLoading && query.length < 2 && (
            <div className="p-4">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-3">
                빠른 액션
              </p>
              <div className="space-y-1">
                <button
                  onClick={() => {
                    onClose();
                    router.push("/concepts");
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-left transition-colors"
                >
                  <div className="p-1.5 bg-amber-100 dark:bg-amber-900/30 rounded">
                    <Plus className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm dark:text-gray-100">새 개념 만들기</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Ctrl + N</p>
                  </div>
                </button>
                <button
                  onClick={() => {
                    onClose();
                    router.push("/daily");
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-left transition-colors"
                >
                  <div className="p-1.5 bg-blue-100 dark:bg-blue-900/30 rounded">
                    <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm dark:text-gray-100">오늘의 일간 노트</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">G → N</p>
                  </div>
                </button>
                <button
                  onClick={() => {
                    onClose();
                    router.push("/graph");
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-left transition-colors"
                >
                  <div className="p-1.5 bg-purple-100 dark:bg-purple-900/30 rounded">
                    <Network className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm dark:text-gray-100">지식 그래프</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">G → G</p>
                  </div>
                </button>
                <button
                  onClick={() => {
                    onClose();
                    router.push("/flashcards");
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-left transition-colors"
                >
                  <div className="p-1.5 bg-pink-100 dark:bg-pink-900/30 rounded">
                    <Brain className="h-4 w-4 text-pink-600 dark:text-pink-400" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm dark:text-gray-100">플래시카드 복습</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">G → F</p>
                  </div>
                </button>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 text-center text-gray-500 dark:text-gray-400">
                <p className="text-sm">
                  <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                    Ctrl
                  </kbd>{" "}
                  +{" "}
                  <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                    K
                  </kbd>{" "}
                  로 언제든 검색
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
