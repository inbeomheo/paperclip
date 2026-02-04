"use client";

import { useState } from "react";
import { ArrowUp, Check, X, Loader2, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getMaturityStyle, type MaturityCheckResult } from "@/lib/maturity";
import type { ConceptStatus } from "@/types";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";

interface MaturityBadgeProps {
  conceptId: string;
  currentStatus: ConceptStatus;
  showPromoteButton?: boolean;
  compact?: boolean;
}

export function MaturityBadge({
  conceptId,
  currentStatus,
  showPromoteButton = true,
  compact = false,
}: MaturityBadgeProps) {
  const [isChecking, setIsChecking] = useState(false);
  const [isPromoting, setIsPromoting] = useState(false);
  const [checkResult, setCheckResult] = useState<MaturityCheckResult | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const queryClient = useQueryClient();

  const style = getMaturityStyle(currentStatus);

  const handleCheck = async () => {
    setIsChecking(true);
    try {
      const response = await fetch(`/api/concepts/${conceptId}/maturity`);
      if (response.ok) {
        const data = await response.json();
        setCheckResult(data);
        setShowDetails(true);
      }
    } catch (error) {
      console.error("Failed to check maturity:", error);
    } finally {
      setIsChecking(false);
    }
  };

  const handlePromote = async () => {
    if (!checkResult?.suggestedStatus) return;

    setIsPromoting(true);
    try {
      const response = await fetch(`/api/concepts/${conceptId}/maturity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newStatus: checkResult.suggestedStatus }),
      });

      if (response.ok) {
        // 캐시 갱신
        await queryClient.invalidateQueries({ queryKey: ["concepts"] });
        await queryClient.invalidateQueries({ queryKey: ["concept", conceptId] });
        setCheckResult(null);
        setShowDetails(false);
      }
    } catch (error) {
      console.error("Failed to promote:", error);
    } finally {
      setIsPromoting(false);
    }
  };

  const handleDismiss = () => {
    setShowDetails(false);
    setCheckResult(null);
  };

  if (compact) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium",
          style.bgColor,
          style.textColor
        )}
      >
        {style.icon} {currentStatus === "seedling" ? "씨앗" : currentStatus === "growing" ? "성장" : "상록수"}
      </span>
    );
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium",
            style.bgColor,
            style.textColor
          )}
        >
          {style.icon}
          <span>
            {currentStatus === "seedling"
              ? "씨앗"
              : currentStatus === "growing"
              ? "성장 중"
              : "상록수"}
          </span>
        </span>

        {showPromoteButton && currentStatus !== "evergreen" && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCheck}
            disabled={isChecking}
            className="h-7 px-2 text-xs"
          >
            {isChecking ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <>
                <ArrowUp className="h-3.5 w-3.5 mr-1" />
                승격 체크
              </>
            )}
          </Button>
        )}
      </div>

      {/* 성숙도 체크 결과 팝업 */}
      {showDetails && checkResult && (
        <Card className="absolute z-50 top-full left-0 mt-2 p-4 w-72 shadow-lg border">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-sm">성숙도 분석</h4>
            <button
              onClick={handleDismiss}
              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded"
            >
              <X className="h-4 w-4 text-gray-400" />
            </button>
          </div>

          {/* 진행률 바 */}
          <div className="mb-4">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-gray-500">진행률</span>
              <span className="font-medium">{checkResult.score}%</span>
            </div>
            <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  checkResult.canPromote
                    ? "bg-green-500"
                    : "bg-blue-500"
                )}
                style={{ width: `${checkResult.score}%` }}
              />
            </div>
          </div>

          {/* 체크 항목 */}
          <div className="space-y-2 mb-4">
            {checkResult.progress.map((item, index) => (
              <div
                key={index}
                className="flex items-center justify-between text-sm"
              >
                <div className="flex items-center gap-2">
                  {item.met ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <div className="h-4 w-4 rounded-full border-2 border-gray-300 dark:border-gray-600" />
                  )}
                  <span className={cn(item.met ? "text-gray-900 dark:text-gray-100" : "text-gray-500")}>
                    {item.label}
                  </span>
                </div>
                <span className={cn("text-xs", item.met ? "text-green-600" : "text-gray-400")}>
                  {item.current}/{item.required}
                </span>
              </div>
            ))}
          </div>

          {/* 승격 버튼 */}
          {checkResult.canPromote && checkResult.suggestedStatus && (
            <Button
              onClick={handlePromote}
              disabled={isPromoting}
              className="w-full gap-2"
              size="sm"
            >
              {isPromoting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <ChevronRight className="h-4 w-4" />
                  {checkResult.suggestedStatus === "growing" ? "성장 중" : "상록수"}으로 승격
                </>
              )}
            </Button>
          )}

          {!checkResult.canPromote && (
            <p className="text-xs text-gray-500 text-center">
              승격 조건을 더 충족해야 합니다
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
