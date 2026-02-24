"use client";

import { useState } from "react";
import { Sparkles, Loader2, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AiTagSuggestionsProps {
  title: string;
  description?: string;
  currentTags: string[];
  currentDomain?: string;
  currentType?: string;
  onApplyTags: (tags: string[]) => void;
  onApplyDomain: (domain: string) => void;
  onApplyType: (type: string) => void;
}

interface Suggestion {
  tags: string[];
  domain: string | null;
  type: string;
  confidence: number;
}

export function AiTagSuggestions({
  title,
  description,
  currentTags,
  currentDomain,
  currentType,
  onApplyTags,
  onApplyDomain,
  onApplyType,
}: AiTagSuggestionsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [appliedTags, setAppliedTags] = useState<Set<string>>(new Set());

  const handleSuggest = async () => {
    if (!title.trim()) {
      setError("제목을 먼저 입력해주세요.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setAppliedTags(new Set());

    try {
      const response = await fetch("/api/ai/suggest-tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description }),
      });

      if (!response.ok) {
        throw new Error("제안 요청 실패");
      }

      const data = await response.json();
      setSuggestion(data);
    } catch (err) {
      setError("AI 제안을 가져오는데 실패했습니다.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyTag = (tag: string) => {
    if (currentTags.includes(tag)) return;
    onApplyTags([...currentTags, tag]);
    setAppliedTags((prev) => new Set([...prev, tag]));
  };

  const handleApplyAllTags = () => {
    if (!suggestion) return;
    const newTags = suggestion.tags.filter((t) => !currentTags.includes(t));
    onApplyTags([...currentTags, ...newTags]);
    setAppliedTags(new Set(suggestion.tags));
  };

  const handleApplyDomain = () => {
    if (!suggestion?.domain) return;
    onApplyDomain(suggestion.domain);
  };

  const handleApplyType = () => {
    if (!suggestion?.type) return;
    onApplyType(suggestion.type);
  };

  const handleDismiss = () => {
    setSuggestion(null);
    setError(null);
    setAppliedTags(new Set());
  };

  if (!suggestion && !isLoading && !error) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleSuggest}
        className="gap-1.5 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
      >
        <Sparkles className="h-3.5 w-3.5" />
        AI 자동 태깅
      </Button>
    );
  }

  return (
    <div className="relative p-3 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/30 dark:to-purple-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
      <button
        type="button"
        onClick={handleDismiss}
        className="absolute top-2 right-2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex items-center gap-2 mb-2">
        <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        <span className="font-medium text-sm text-blue-800 dark:text-blue-200">
          AI 제안
        </span>
        {suggestion && (
          <span className="text-xs text-gray-500 dark:text-gray-400">
            신뢰도: {Math.round(suggestion.confidence * 100)}%
          </span>
        )}
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 py-2">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
          <span className="text-sm text-gray-600 dark:text-gray-300">
            AI가 분석 중...
          </span>
        </div>
      )}

      {error && (
        <div className="text-sm text-red-600 dark:text-red-400">{error}</div>
      )}

      {suggestion && (
        <div className="space-y-3">
          {/* 태그 제안 */}
          {suggestion.tags.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  태그
                </span>
                <button
                  type="button"
                  onClick={handleApplyAllTags}
                  className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400"
                >
                  모두 적용
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {suggestion.tags.map((tag) => {
                  const isApplied =
                    appliedTags.has(tag) || currentTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleApplyTag(tag)}
                      disabled={isApplied}
                      className={cn(
                        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs transition-colors",
                        isApplied
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                      )}
                    >
                      {isApplied && <Check className="h-3 w-3" />}#{tag}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 도메인 & 타입 제안 */}
          <div className="flex gap-3">
            {suggestion.domain && suggestion.domain !== currentDomain && (
              <button
                type="button"
                onClick={handleApplyDomain}
                className="flex items-center gap-1.5 px-2 py-1 text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
              >
                도메인: <strong>{suggestion.domain}</strong>
              </button>
            )}
            {suggestion.type && suggestion.type !== currentType && (
              <button
                type="button"
                onClick={handleApplyType}
                className="flex items-center gap-1.5 px-2 py-1 text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
              >
                유형: <strong>{suggestion.type}</strong>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
