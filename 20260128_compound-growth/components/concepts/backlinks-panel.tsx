"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpLeft, Loader2, Link2, Unlink, ArrowDownAZ, Clock, Hash, Filter } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useBacklinks, type UseBacklinksOptions } from "@/hooks";
import { CONCEPT_STATUS } from "@/lib/constants";
import type { ConceptStatus } from "@/types";

interface BacklinksPanelProps {
  conceptId: string;
}

type SortOption = UseBacklinksOptions["sortBy"];
type FilterOption = "all" | "linked" | "unlinked";

export function BacklinksPanel({ conceptId }: BacklinksPanelProps) {
  const router = useRouter();
  const [sortBy, setSortBy] = useState<SortOption>("updatedAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [filter, setFilter] = useState<FilterOption>("all");
  const [showOptions, setShowOptions] = useState(false);

  const { data, isLoading } = useBacklinks(conceptId, {
    includeUnlinked: true,
    sortBy,
    sortOrder,
  });

  // 필터 적용
  const filteredBacklinks = data?.backlinks.filter((bl) => {
    if (filter === "linked") return bl.contexts.some((c) => c.isLinked);
    if (filter === "unlinked") return bl.contexts.every((c) => !c.isLinked);
    return true;
  }) || [];

  const toggleSort = (newSortBy: SortOption) => {
    if (sortBy === newSortBy) {
      setSortOrder(sortOrder === "desc" ? "asc" : "desc");
    } else {
      setSortBy(newSortBy);
      setSortOrder("desc");
    }
  };

  return (
    <Card className="dark:bg-gray-800 dark:border-gray-700">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2 dark:text-white">
            <ArrowUpLeft className="h-5 w-5" />
            백링크
            {data?.stats && (
              <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                ({data.stats.total})
              </span>
            )}
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowOptions(!showOptions)}
            className="text-gray-500"
          >
            <Filter className="h-4 w-4" />
          </Button>
        </div>

        {/* 통계 뱃지 */}
        {data?.stats && data.stats.total > 0 && (
          <div className="flex gap-2 mt-2">
            <Badge variant="outline" className="text-xs gap-1">
              <Link2 className="h-3 w-3" />
              링크됨 {data.stats.linked}
            </Badge>
            {data.stats.unlinked > 0 && (
              <Badge variant="outline" className="text-xs gap-1 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800">
                <Unlink className="h-3 w-3" />
                언링크드 {data.stats.unlinked}
              </Badge>
            )}
          </div>
        )}

        {/* 필터 및 정렬 옵션 */}
        {showOptions && (
          <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700 space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-500 dark:text-gray-400">필터:</span>
              <div className="flex gap-1">
                {(["all", "linked", "unlinked"] as const).map((f) => (
                  <Button
                    key={f}
                    variant={filter === f ? "default" : "outline"}
                    size="sm"
                    onClick={() => setFilter(f)}
                    className="text-xs h-7"
                  >
                    {f === "all" ? "전체" : f === "linked" ? "링크됨" : "언링크드"}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-500 dark:text-gray-400">정렬:</span>
              <div className="flex gap-1">
                <Button
                  variant={sortBy === "updatedAt" ? "default" : "outline"}
                  size="sm"
                  onClick={() => toggleSort("updatedAt")}
                  className="text-xs h-7 gap-1"
                >
                  <Clock className="h-3 w-3" />
                  최신순
                </Button>
                <Button
                  variant={sortBy === "title" ? "default" : "outline"}
                  size="sm"
                  onClick={() => toggleSort("title")}
                  className="text-xs h-7 gap-1"
                >
                  <ArrowDownAZ className="h-3 w-3" />
                  제목순
                </Button>
                <Button
                  variant={sortBy === "mentionCount" ? "default" : "outline"}
                  size="sm"
                  onClick={() => toggleSort("mentionCount")}
                  className="text-xs h-7 gap-1"
                >
                  <Hash className="h-3 w-3" />
                  횟수순
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
          </div>
        ) : filteredBacklinks.length === 0 ? (
          <div className="text-center py-4">
            <p className="text-gray-500 dark:text-gray-400 text-sm">
              {filter !== "all"
                ? `${filter === "linked" ? "링크된" : "언링크드"} 백링크가 없습니다.`
                : "이 개념을 참조하는 노트가 없습니다."}
            </p>
            {filter === "all" && (
              <p className="text-gray-400 dark:text-gray-500 text-xs mt-1">
                다른 개념에서 [[제목]]으로 참조하거나 제목을 언급하면 표시됩니다.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBacklinks.map((backlink) => {
              const statusInfo = CONCEPT_STATUS[backlink.status as ConceptStatus];
              const hasLinked = backlink.contexts.some((c) => c.isLinked);
              const hasUnlinked = backlink.contexts.some((c) => !c.isLinked);

              return (
                <div
                  key={backlink.id}
                  onClick={() => router.push(`/concepts/${backlink.id}`)}
                  className="p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors border border-gray-100 dark:border-gray-700"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {backlink.title}
                      </span>
                      {/* 링크 타입 표시 */}
                      <div className="flex gap-1">
                        {hasLinked && (
                          <span title="링크됨">
                            <Link2 className="h-3 w-3 text-green-500" />
                          </span>
                        )}
                        {hasUnlinked && (
                          <span title="언링크드 멘션">
                            <Unlink className="h-3 w-3 text-orange-500" />
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {backlink.mentionCount > 1 && (
                        <span className="text-xs text-gray-400">
                          ×{backlink.mentionCount}
                        </span>
                      )}
                      <Badge
                        className={`${statusInfo.bgColor} ${statusInfo.textColor} text-xs`}
                      >
                        {statusInfo.label}
                      </Badge>
                    </div>
                  </div>

                  {/* 컨텍스트 표시 */}
                  <div className="space-y-1">
                    {backlink.contexts.map((context, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        <Badge
                          variant="outline"
                          className={`text-[10px] shrink-0 ${
                            context.isLinked
                              ? "border-green-200 text-green-600 dark:border-green-800 dark:text-green-400"
                              : "border-orange-200 text-orange-600 dark:border-orange-800 dark:text-orange-400"
                          }`}
                        >
                          {context.field === "description" ? "설명" : "파인만"}
                        </Badge>
                        <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                          {context.text}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
