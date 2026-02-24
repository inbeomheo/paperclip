"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Link2,
  Sparkles,
  TrendingUp,
  Loader2,
  RefreshCw,
  ChevronRight,
  Lightbulb,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface GapAnalysisData {
  local: {
    isolatedConcepts: {
      concept: { id: string; title: string };
      relationCount: number;
      suggestion: string;
    }[];
    domainBalance: {
      domain: string;
      count: number;
      percentage: number;
      status: "balanced" | "strong" | "weak";
    }[];
    maturityDistribution: {
      seedling: number;
      growing: number;
      evergreen: number;
    };
    insights: string[];
    recommendations: {
      type: string;
      priority: string;
      title: string;
      description: string;
      conceptIds?: string[];
    }[];
  };
  ai: {
    hiddenConnections: {
      conceptA: string;
      conceptB: string;
      suggestedRelation: string;
      reason: string;
    }[];
    learningPriorities: {
      conceptTitle: string;
      priority: string;
      reason: string;
    }[];
    newTopicSuggestions: string[];
    overallAssessment: string;
  } | null;
  stats: {
    totalConcepts: number;
    totalRelations: number;
    avgConnectionsPerConcept: number;
  };
}

export function GapAnalysis() {
  const [showAI, setShowAI] = useState(false);

  const { data, isLoading, refetch, isFetching } = useQuery<GapAnalysisData>({
    queryKey: ["gap-analysis"],
    queryFn: async () => {
      const response = await fetch("/api/ai/gap-analysis");
      if (!response.ok) throw new Error("Failed to fetch gap analysis");
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5분
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            지식 갭 분석
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return null;
  }

  const { local, ai, stats } = data;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            지식 갭 분석
          </CardTitle>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAI(!showAI)}
              className={cn(
                "text-xs px-2 py-1 rounded-full transition-colors",
                showAI
                  ? "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400"
                  : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
              )}
            >
              <Sparkles className="h-3 w-3 inline-block mr-1" />
              AI 분석
            </button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw
                className={cn("h-4 w-4", isFetching && "animate-spin")}
              />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* 통계 요약 */}
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {stats.totalConcepts}
            </p>
            <p className="text-xs text-gray-500">개념</p>
          </div>
          <div className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {stats.totalRelations}
            </p>
            <p className="text-xs text-gray-500">연결</p>
          </div>
          <div className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {stats.avgConnectionsPerConcept.toFixed(1)}
            </p>
            <p className="text-xs text-gray-500">평균 연결</p>
          </div>
        </div>

        {/* 인사이트 */}
        {local.insights.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-amber-500" />
              인사이트
            </h4>
            <ul className="space-y-1.5">
              {local.insights.map((insight, index) => (
                <li
                  key={index}
                  className="text-sm text-gray-600 dark:text-gray-400 pl-4 border-l-2 border-amber-300 dark:border-amber-700"
                >
                  {insight}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* 고립된 개념 */}
        {local.isolatedConcepts.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium flex items-center gap-2">
              <Link2 className="h-4 w-4 text-red-500" />
              연결이 부족한 개념
            </h4>
            <div className="space-y-1.5">
              {local.isolatedConcepts.slice(0, 3).map((item) => (
                <Link
                  key={item.concept.id}
                  href={`/concepts/${item.concept.id}`}
                  className="flex items-center justify-between p-2 bg-red-50 dark:bg-red-900/20 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                >
                  <div>
                    <p className="font-medium text-sm text-gray-900 dark:text-gray-100">
                      {item.concept.title}
                    </p>
                    <p className="text-xs text-gray-500">
                      연결 {item.relationCount}개
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-400" />
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* 추천 액션 */}
        {local.recommendations.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-500" />
              추천 액션
            </h4>
            <div className="space-y-2">
              {local.recommendations.slice(0, 3).map((rec, index) => (
                <div
                  key={index}
                  className={cn(
                    "p-3 rounded-lg border",
                    rec.priority === "high"
                      ? "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20"
                      : rec.priority === "medium"
                      ? "border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/20"
                      : "border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800"
                  )}
                >
                  <p className="font-medium text-sm text-gray-900 dark:text-gray-100">
                    {rec.title}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                    {rec.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AI 분석 결과 */}
        {showAI && ai && (
          <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-500" />
              <h4 className="text-sm font-medium">AI 분석</h4>
            </div>

            {ai.overallAssessment && (
              <p className="text-sm text-gray-600 dark:text-gray-400 bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg">
                {ai.overallAssessment}
              </p>
            )}

            {ai.hiddenConnections.length > 0 && (
              <div>
                <p className="text-xs font-medium text-gray-500 mb-2">
                  추천 연결
                </p>
                <div className="space-y-1.5">
                  {ai.hiddenConnections.slice(0, 3).map((conn, index) => (
                    <div
                      key={index}
                      className="text-sm p-2 bg-gray-50 dark:bg-gray-800 rounded"
                    >
                      <span className="font-medium">{conn.conceptA}</span>
                      <span className="text-gray-400 mx-2">→</span>
                      <span className="font-medium">{conn.conceptB}</span>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {conn.reason}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {ai.newTopicSuggestions.length > 0 && (
              <div>
                <p className="text-xs font-medium text-gray-500 mb-2">
                  새로운 주제 추천
                </p>
                <div className="flex flex-wrap gap-2">
                  {ai.newTopicSuggestions.map((topic, index) => (
                    <span
                      key={index}
                      className="text-xs px-2 py-1 bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 rounded-full"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
