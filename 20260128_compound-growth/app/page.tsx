"use client";

import { useState, useEffect, useCallback } from "react";
import { Sparkles, TrendingUp, Brain, Keyboard } from "lucide-react";
import {
  StatsCards,
  RecentConcepts,
  TodayFlywheel,
  GrowthChart,
  DomainChart,
  TodayRecommendations,
  WeeklySummary,
  GoalProgress,
  StreakCalendar,
  TagCloud,
  AIInsights,
  StreakCounter,
  BadgeGrid,
  GrowthSimulator,
  TodayQuiz,
  CollapsibleCard,
  KeyboardHelpModal,
} from "@/components/dashboard";
import { useWidgetCollapse } from "@/hooks";

// 키보드 단축키로 스크롤할 위젯 ID 매핑
const KEYBOARD_TARGETS: Record<string, string> = {
  "1": "today-quiz",
  "2": "today-recommendations",
  "3": "recent-concepts",
  "4": "ai-insights",
  "5": "badge-grid",
  "6": "growth-simulator",
  "7": "streak-calendar",
};

export default function DashboardPage() {
  const { isCollapsed, toggleWidget } = useWidgetCollapse();
  const [showHelp, setShowHelp] = useState(false);

  // 키보드 단축키 핸들러
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // input, textarea에 포커스 중이면 무시
    const target = e.target as HTMLElement;
    if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) {
      return;
    }

    // ? 키: 도움말 토글
    if (e.key === "?") {
      e.preventDefault();
      setShowHelp((prev) => !prev);
      return;
    }

    // Esc: 도움말 닫기
    if (e.key === "Escape") {
      setShowHelp(false);
      return;
    }

    // 숫자 키: 해당 위젯으로 스크롤
    const targetId = KEYBOARD_TARGETS[e.key];
    if (targetId) {
      e.preventDefault();
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
        // 접힌 위젯이면 펼치기
        if (isCollapsed(targetId)) {
          toggleWidget(targetId);
        }
      }
    }
  }, [isCollapsed, toggleWidget]);

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold dark:text-white">대시보드</h1>
        <p className="text-gray-500 dark:text-gray-400">매일 10분 투자로 복리로 성장하세요</p>
      </div>

      {/* 스트릭 카운터 */}
      <StreakCounter />

      <StatsCards />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <GoalProgress />
        <TodayFlywheel />
        <WeeklySummary />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div id="today-quiz">
          <TodayQuiz />
        </div>
        <div id="today-recommendations">
          <TodayRecommendations />
        </div>
        <div id="recent-concepts">
          <RecentConcepts />
        </div>
      </div>

      <TagCloud />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div id="ai-insights">
          <CollapsibleCard
            id="ai-insights"
            title="AI 인사이트"
            icon={<Sparkles className="h-5 w-5 text-amber-500" />}
            isCollapsed={isCollapsed("ai-insights")}
            onToggle={() => toggleWidget("ai-insights")}
            summary="AI가 분석한 학습 인사이트 보기"
          >
            <AIInsights embedded />
          </CollapsibleCard>
        </div>

        <div id="badge-grid">
          <CollapsibleCard
            id="badge-grid"
            title="획득한 배지"
            icon={<Brain className="h-5 w-5 text-purple-500" />}
            isCollapsed={isCollapsed("badge-grid")}
            onToggle={() => toggleWidget("badge-grid")}
            summary="배지 컬렉션 보기"
          >
            <BadgeGrid embedded />
          </CollapsibleCard>
        </div>
      </div>

      {/* 복리 성장 시뮬레이터 */}
      <div id="growth-simulator">
        <CollapsibleCard
          id="growth-simulator"
          title="복리 성장 시뮬레이터"
          icon={<TrendingUp className="h-5 w-5 text-green-500" />}
          isCollapsed={isCollapsed("growth-simulator")}
          onToggle={() => toggleWidget("growth-simulator")}
          summary="매일 꾸준히 학습하면 1년 후 어떻게 될까요?"
        >
          <GrowthSimulator embedded />
        </CollapsibleCard>
      </div>

      <div id="streak-calendar">
        <StreakCalendar />
      </div>

      <GrowthChart />

      <DomainChart />

      {/* 키보드 단축키 힌트 - 빠른 캡처 버튼 위에 배치 */}
      <button
        onClick={() => setShowHelp(true)}
        className="fixed bottom-20 right-6 p-3 bg-white dark:bg-gray-800 rounded-full shadow-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors z-40"
        title="키보드 단축키 (?)"
      >
        <Keyboard className="h-5 w-5 text-gray-600 dark:text-gray-300" />
      </button>

      {/* 키보드 도움말 모달 */}
      <KeyboardHelpModal isOpen={showHelp} onClose={() => setShowHelp(false)} />
    </div>
  );
}
