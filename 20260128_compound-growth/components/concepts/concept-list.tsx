"use client";

import { useState, useMemo } from "react";
import { Plus, Search, Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ConceptCard } from "./concept-card";
import { ConceptForm } from "./concept-form";
import { useConcepts, useBookmarks } from "@/hooks";
import { CONCEPT_STATUS, DOMAINS } from "@/lib/constants";

export function ConceptList() {
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [domainFilter, setDomainFilter] = useState("");
  const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);

  const { data: concepts, isLoading } = useConcepts({
    search: search || undefined,
    status: statusFilter || undefined,
    domain: domainFilter || undefined,
  });

  const { bookmarks, isLoaded: bookmarksLoaded } = useBookmarks();

  // 북마크 필터 적용
  const filteredConcepts = useMemo(() => {
    if (!showBookmarksOnly || !bookmarksLoaded) return concepts;
    return concepts?.filter((c) => bookmarks.includes(c.id));
  }, [concepts, showBookmarksOnly, bookmarks, bookmarksLoaded]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="개념 검색..."
            className="pl-10"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={showBookmarksOnly ? "default" : "outline"}
            size="sm"
            onClick={() => setShowBookmarksOnly(!showBookmarksOnly)}
            className="flex items-center gap-1"
          >
            <Bookmark className={`h-4 w-4 ${showBookmarksOnly ? "fill-current" : ""}`} />
            북마크
            {bookmarksLoaded && bookmarks.length > 0 && (
              <span className="ml-1 text-xs">({bookmarks.length})</span>
            )}
          </Button>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-32"
          >
            <option value="">모든 상태</option>
            {Object.entries(CONCEPT_STATUS).map(([key, value]) => (
              <option key={key} value={key}>
                {value.label}
              </option>
            ))}
          </Select>
          <Select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="w-32"
          >
            <option value="">모든 도메인</option>
            {DOMAINS.map((domain) => (
              <option key={domain.value} value={domain.value}>
                {domain.label}
              </option>
            ))}
          </Select>
          <Button onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4 mr-1" />
            새 개념
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : filteredConcepts?.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            {showBookmarksOnly
              ? "북마크한 개념이 없습니다."
              : search || statusFilter || domainFilter
              ? "검색 결과가 없습니다."
              : "아직 개념이 없습니다."}
          </p>
          {!search && !statusFilter && !domainFilter && !showBookmarksOnly && (
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-1" />
              첫 개념 만들기
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredConcepts?.map((concept) => (
            <ConceptCard key={concept.id} concept={concept} />
          ))}
        </div>
      )}

      {showForm && <ConceptForm onClose={() => setShowForm(false)} />}
    </div>
  );
}
