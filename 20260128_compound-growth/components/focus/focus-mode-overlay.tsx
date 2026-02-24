"use client";

import { useFocusMode } from "./focus-mode-provider";
import { X, Pause, Play, Timer, Coffee } from "lucide-react";
import { Button } from "@/components/ui/button";

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function FocusModeOverlay() {
  const {
    isActive,
    isPaused,
    remainingTime,
    sessionType,
    stopFocus,
    pauseFocus,
    resumeFocus,
  } = useFocusMode();

  if (!isActive) return null;

  // 진행률 계산 (포모도로)
  const progress =
    sessionType === "pomodoro" && remainingTime !== null
      ? ((25 * 60 - remainingTime) / (25 * 60)) * 100
      : 0;

  return (
    <>
      {/* 전체 화면 오버레이 효과 */}
      <div className="fixed inset-0 pointer-events-none z-40">
        <div className="absolute inset-0 border-4 border-blue-500/30 animate-pulse" />
      </div>

      {/* 하단 타이머 바 */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg">
        {/* 진행률 바 (포모도로) */}
        {sessionType === "pomodoro" && (
          <div className="h-1 bg-white/20">
            <div
              className="h-full bg-white transition-all duration-1000"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        <div className="flex items-center justify-between px-4 py-2 lg:ml-64">
          <div className="flex items-center gap-4">
            {sessionType === "pomodoro" ? (
              <Timer className="h-5 w-5" />
            ) : (
              <Coffee className="h-5 w-5" />
            )}
            <span className="font-medium">
              {sessionType === "pomodoro" ? "포모도로" : "자유 집중"} 모드
            </span>

            {/* 타이머 표시 */}
            {remainingTime !== null && (
              <span className="text-2xl font-mono font-bold">
                {formatTime(remainingTime)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {sessionType === "pomodoro" && (
              <Button
                variant="ghost"
                size="sm"
                onClick={isPaused ? resumeFocus : pauseFocus}
                className="text-white hover:bg-white/20"
              >
                {isPaused ? (
                  <>
                    <Play className="h-4 w-4 mr-1" />
                    재개
                  </>
                ) : (
                  <>
                    <Pause className="h-4 w-4 mr-1" />
                    일시정지
                  </>
                )}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={stopFocus}
              className="text-white hover:bg-white/20"
            >
              <X className="h-4 w-4 mr-1" />
              종료
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
