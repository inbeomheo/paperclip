"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Award } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BadgeCard } from "./badge-card";
import { useAllBadges } from "@/hooks/use-badges";

interface BadgeGridProps {
  embedded?: boolean;
}

export function BadgeGrid({ embedded = false }: BadgeGridProps) {
  const { data, isLoading } = useAllBadges();
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  if (isLoading) {
    if (embedded) {
      return (
        <div className="animate-pulse space-y-4">
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 bg-gray-200 dark:bg-gray-700 rounded" />
            ))}
          </div>
        </div>
      );
    }
    return (
      <Card>
        <CardContent className="pt-4">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
            <div className="grid grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded" />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data) return null;

  const { byCategory, summary } = data;

  const content = (
    <div className="space-y-4">
      {byCategory.map((category) => (
        <div key={category.category}>
          <button
            onClick={() =>
              setExpandedCategory(
                expandedCategory === category.category ? null : category.category
              )
            }
            className="w-full flex items-center justify-between py-2 text-left"
          >
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium dark:text-white">
                {category.label}
              </span>
              <span className="text-xs text-gray-500">
                {category.earnedCount}/{category.totalCount}
              </span>
            </div>
            {expandedCategory === category.category ? (
              <ChevronUp className="h-4 w-4 text-gray-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-gray-400" />
            )}
          </button>

          {expandedCategory === category.category && (
            <div className="grid grid-cols-3 gap-2 mt-2">
              {category.badges.map((badge) => (
                <BadgeCard
                  key={badge.id}
                  emoji={badge.emoji}
                  name={badge.name}
                  description={badge.description}
                  earned={badge.earned}
                  earnedAt={badge.earnedAt}
                  size="sm"
                />
              ))}
            </div>
          )}

          {expandedCategory !== category.category && (
            <div className="flex gap-1 overflow-x-auto pb-2">
              {category.badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full text-sm ${
                    badge.earned
                      ? "bg-amber-100 dark:bg-amber-900/30"
                      : "bg-gray-100 dark:bg-gray-800 grayscale opacity-50"
                  }`}
                  title={`${badge.name}: ${badge.description}`}
                >
                  {badge.emoji}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );

  if (embedded) {
    return (
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-blue-500">{summary.earned}</span>
            <span className="text-gray-400">/</span>
            <span className="text-gray-500">{summary.total}</span>
          </div>
        </div>
        <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
            style={{ width: `${summary.percentage}%` }}
          />
        </div>
        {content}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Award className="h-5 w-5" />
            배지
          </CardTitle>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-blue-500">{summary.earned}</span>
            <span className="text-gray-400">/</span>
            <span className="text-gray-500">{summary.total}</span>
          </div>
        </div>
        {/* 진행률 바 */}
        <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden mt-2">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
            style={{ width: `${summary.percentage}%` }}
          />
        </div>
      </CardHeader>

      <CardContent>{content}</CardContent>
    </Card>
  );
}
