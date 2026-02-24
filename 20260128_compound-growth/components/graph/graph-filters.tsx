"use client";

import { useState } from "react";
import { Filter, X, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CONCEPT_STATUS, RELATION_TYPES, DOMAINS } from "@/lib/constants";
import type { ConceptStatus, RelationType } from "@/types";

export interface GraphFilters {
  statuses: ConceptStatus[];
  domains: string[];
  relationTypes: RelationType[];
  layout: "grid" | "force" | "radial";
  showOrphans: boolean;
}

interface GraphFiltersProps {
  filters: GraphFilters;
  onChange: (filters: GraphFilters) => void;
}

export const DEFAULT_FILTERS: GraphFilters = {
  statuses: [],
  domains: [],
  relationTypes: [],
  layout: "grid",
  showOrphans: true,
};

export function GraphFiltersPanel({ filters, onChange }: GraphFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const activeFilterCount =
    filters.statuses.length +
    filters.domains.length +
    filters.relationTypes.length +
    (filters.showOrphans ? 0 : 1);

  const toggleStatus = (status: ConceptStatus) => {
    const statuses = filters.statuses.includes(status)
      ? filters.statuses.filter((s) => s !== status)
      : [...filters.statuses, status];
    onChange({ ...filters, statuses });
  };

  const toggleDomain = (domain: string) => {
    const domains = filters.domains.includes(domain)
      ? filters.domains.filter((d) => d !== domain)
      : [...filters.domains, domain];
    onChange({ ...filters, domains });
  };

  const toggleRelationType = (type: RelationType) => {
    const relationTypes = filters.relationTypes.includes(type)
      ? filters.relationTypes.filter((t) => t !== type)
      : [...filters.relationTypes, type];
    onChange({ ...filters, relationTypes });
  };

  const resetFilters = () => {
    onChange(DEFAULT_FILTERS);
  };

  return (
    <Card className="w-72 dark:bg-gray-800 dark:border-gray-700">
      <div
        className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-500" />
          <span className="font-medium text-sm dark:text-white">필터</span>
          {activeFilterCount > 0 && (
            <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs rounded-full">
              {activeFilterCount}
            </span>
          )}
        </div>
        {isExpanded ? (
          <ChevronUp className="h-4 w-4 text-gray-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-gray-400" />
        )}
      </div>

      {isExpanded && (
        <CardContent className="pt-0 pb-4 space-y-4">
          {/* 상태 필터 */}
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
              상태
            </p>
            <div className="flex flex-wrap gap-1">
              {Object.entries(CONCEPT_STATUS).map(([key, value]) => (
                <button
                  key={key}
                  onClick={() => toggleStatus(key as ConceptStatus)}
                  className={`px-2 py-1 text-xs rounded-full transition-colors ${
                    filters.statuses.includes(key as ConceptStatus)
                      ? "bg-blue-500 text-white"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                  }`}
                >
                  {value.label}
                </button>
              ))}
            </div>
          </div>

          {/* 도메인 필터 */}
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
              도메인
            </p>
            <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
              {DOMAINS.map((domain) => (
                <button
                  key={domain.value}
                  onClick={() => toggleDomain(domain.value)}
                  className={`px-2 py-1 text-xs rounded-full transition-colors ${
                    filters.domains.includes(domain.value)
                      ? "bg-blue-500 text-white"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                  }`}
                >
                  {domain.label}
                </button>
              ))}
            </div>
          </div>

          {/* 관계 타입 필터 */}
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
              관계 타입
            </p>
            <div className="flex flex-wrap gap-1">
              {Object.entries(RELATION_TYPES).map(([key, value]) => (
                <button
                  key={key}
                  onClick={() => toggleRelationType(key as RelationType)}
                  className={`px-2 py-1 text-xs rounded-full transition-colors ${
                    filters.relationTypes.includes(key as RelationType)
                      ? "text-white"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                  }`}
                  style={
                    filters.relationTypes.includes(key as RelationType)
                      ? { backgroundColor: value.color }
                      : undefined
                  }
                >
                  {value.label}
                </button>
              ))}
            </div>
          </div>

          {/* 레이아웃 선택 */}
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
              레이아웃
            </p>
            <div className="flex gap-1">
              {[
                { key: "grid", label: "그리드" },
                { key: "force", label: "포스" },
                { key: "radial", label: "방사형" },
              ].map((layout) => (
                <button
                  key={layout.key}
                  onClick={() =>
                    onChange({
                      ...filters,
                      layout: layout.key as "grid" | "force" | "radial",
                    })
                  }
                  className={`flex-1 px-2 py-1 text-xs rounded transition-colors ${
                    filters.layout === layout.key
                      ? "bg-blue-500 text-white"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                  }`}
                >
                  {layout.label}
                </button>
              ))}
            </div>
          </div>

          {/* 고아 노드 표시 */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-600 dark:text-gray-300">
              연결 없는 노드 표시
            </span>
            <button
              onClick={() =>
                onChange({ ...filters, showOrphans: !filters.showOrphans })
              }
              className={`w-10 h-5 rounded-full transition-colors ${
                filters.showOrphans
                  ? "bg-blue-500"
                  : "bg-gray-300 dark:bg-gray-600"
              }`}
            >
              <div
                className={`w-4 h-4 bg-white rounded-full transition-transform ${
                  filters.showOrphans ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>

          {/* 필터 초기화 */}
          {activeFilterCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="w-full text-gray-500"
            >
              <X className="h-3 w-3 mr-1" />
              필터 초기화
            </Button>
          )}
        </CardContent>
      )}
    </Card>
  );
}
