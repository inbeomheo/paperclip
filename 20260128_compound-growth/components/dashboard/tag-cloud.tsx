"use client";

import Link from "next/link";
import { Hash, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTags } from "@/hooks";

// 태그 색상 팔레트
const TAG_COLORS = [
  "bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800/50",
  "bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-800/50",
  "bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300 hover:bg-purple-200 dark:hover:bg-purple-800/50",
  "bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300 hover:bg-orange-200 dark:hover:bg-orange-800/50",
  "bg-pink-100 text-pink-700 dark:bg-pink-900/50 dark:text-pink-300 hover:bg-pink-200 dark:hover:bg-pink-800/50",
  "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/50 dark:text-cyan-300 hover:bg-cyan-200 dark:hover:bg-cyan-800/50",
];

function getTagColor(tag: string): string {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  }
  return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
}

function getTagSize(count: number, maxCount: number): string {
  if (maxCount === 0) return "text-sm";
  const ratio = count / maxCount;
  if (ratio >= 0.8) return "text-lg font-semibold";
  if (ratio >= 0.5) return "text-base font-medium";
  if (ratio >= 0.3) return "text-sm font-medium";
  return "text-sm";
}

export function TagCloud() {
  const { data: tags, isLoading } = useTags();

  const topTags = tags?.slice(0, 15) || [];
  const maxCount = Math.max(...(topTags.map((t) => t._count?.concepts || 0) || [1]));

  if (isLoading) {
    return (
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg dark:text-white flex items-center gap-2">
            <Hash className="h-5 w-5" />
            인기 태그
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="h-6 w-16 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse"
              />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (topTags.length === 0) {
    return (
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg dark:text-white flex items-center gap-2">
            <Hash className="h-5 w-5" />
            인기 태그
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
            아직 태그가 없습니다.
            <br />
            개념 설명에 #태그를 추가해보세요!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="dark:bg-gray-800 dark:border-gray-700">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg dark:text-white flex items-center gap-2">
            <Hash className="h-5 w-5" />
            인기 태그
          </CardTitle>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {tags?.length || 0}개
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2">
          {topTags.map((tag) => (
            <Link
              key={tag.id}
              href={`/concepts?tag=${encodeURIComponent(tag.name)}`}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full transition-colors ${getTagColor(tag.name)} ${getTagSize(tag._count?.concepts || 0, maxCount)}`}
            >
              <Hash className="h-3 w-3" />
              {tag.name}
              <span className="text-xs opacity-70">
                ({tag._count?.concepts || 0})
              </span>
            </Link>
          ))}
        </div>

        {tags && tags.length > 15 && (
          <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
            <Link
              href="/settings#tags"
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
            >
              <TrendingUp className="h-3 w-3" />
              모든 태그 보기 ({tags.length}개)
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
