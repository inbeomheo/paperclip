"use client";

import { useState } from "react";
import { Sparkles, TrendingUp, TrendingDown, Lightbulb, AlertCircle, RefreshCw, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useLearningInsights } from "@/hooks";

const INSIGHT_ICONS = {
  strength: TrendingUp,
  weakness: TrendingDown,
  suggestion: Lightbulb,
  pattern: AlertCircle,
};

const INSIGHT_COLORS = {
  strength: "text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30",
  weakness: "text-orange-600 dark:text-orange-400 bg-orange-100 dark:bg-orange-900/30",
  suggestion: "text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30",
  pattern: "text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/30",
};

const INSIGHT_LABELS = {
  strength: "강점",
  weakness: "개선점",
  suggestion: "제안",
  pattern: "패턴",
};

interface AIInsightsProps {
  embedded?: boolean;
}

export function AIInsights({ embedded = false }: AIInsightsProps) {
  const [enabled, setEnabled] = useState(false);
  const { data, isLoading, error, refetch, isFetching } = useLearningInsights(enabled);

  const Wrapper = embedded ? "div" : Card;
  const wrapperProps = embedded ? {} : { className: "dark:bg-gray-800 dark:border-gray-700" };

  if (!enabled) {
    if (embedded) {
      return (
        <div className="text-center py-6">
          <Sparkles className="h-10 w-10 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            AI가 학습 패턴을 분석하고<br />개인화된 인사이트를 제공합니다
          </p>
          <Button onClick={() => setEnabled(true)} className="gap-2">
            <Sparkles className="h-4 w-4" />
            인사이트 생성하기
          </Button>
        </div>
      );
    }
    return (
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg dark:text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-yellow-500" />
            AI 학습 인사이트
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <Sparkles className="h-10 w-10 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              AI가 학습 패턴을 분석하고<br />개인화된 인사이트를 제공합니다
            </p>
            <Button onClick={() => setEnabled(true)} className="gap-2">
              <Sparkles className="h-4 w-4" />
              인사이트 생성하기
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    if (embedded) {
      return (
        <div className="text-center py-4">
          <AlertCircle className="h-8 w-8 mx-auto text-red-400 mb-2" />
          <p className="text-sm text-red-500 dark:text-red-400 mb-3">
            {error instanceof Error ? error.message : "인사이트를 생성할 수 없습니다"}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            다시 시도
          </Button>
        </div>
      );
    }
    return (
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg dark:text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-yellow-500" />
            AI 학습 인사이트
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <AlertCircle className="h-8 w-8 mx-auto text-red-400 mb-2" />
            <p className="text-sm text-red-500 dark:text-red-400 mb-3">
              {error instanceof Error ? error.message : "인사이트를 생성할 수 없습니다"}
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              다시 시도
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // 콘텐츠 렌더링
  const content = isLoading ? (
    <div className="flex flex-col items-center justify-center py-8">
      <Loader2 className="h-8 w-8 animate-spin text-blue-500 mb-3" />
      <p className="text-sm text-gray-500 dark:text-gray-400">
        학습 데이터를 분석하고 있습니다...
      </p>
    </div>
  ) : data?.insights && data.insights.length > 0 ? (
    <div className="space-y-3">
      {data.insights.map((insight, idx) => {
        const Icon = INSIGHT_ICONS[insight.type];
        const colorClass = INSIGHT_COLORS[insight.type];

        return (
          <div
            key={idx}
            className="p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600"
          >
            <div className="flex items-start gap-3">
              <div className={`p-1.5 rounded-lg shrink-0 ${colorClass}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm dark:text-white">
                    {insight.title}
                  </span>
                  <Badge variant="outline" className="text-xs">
                    {INSIGHT_LABELS[insight.type]}
                  </Badge>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  {insight.description}
                </p>
                {insight.actionable && (
                  <p className="mt-2 text-xs text-blue-600 dark:text-blue-400 font-medium">
                    💡 {insight.actionable}
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {data.generatedAt && (
        <p className="text-[10px] text-gray-400 text-right mt-2">
          {new Date(data.generatedAt).toLocaleString("ko-KR")} 생성
        </p>
      )}
    </div>
  ) : (
    <div className="text-center py-4">
      <p className="text-sm text-gray-500 dark:text-gray-400">
        인사이트를 생성할 데이터가 부족합니다.
        <br />
        더 많은 개념을 추가해보세요!
      </p>
    </div>
  );

  if (embedded) {
    return (
      <div>
        <div className="flex justify-end mb-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-8 w-8 p-0"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
        {content}
      </div>
    );
  }

  return (
    <Card className="dark:bg-gray-800 dark:border-gray-700">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg dark:text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-yellow-500" />
            AI 학습 인사이트
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-8 w-8 p-0"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>{content}</CardContent>
    </Card>
  );
}
