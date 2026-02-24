"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, GitBranch, Calendar, Flame, Trophy, MessageCircle, Brain } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useStats, useDueFlashcards } from "@/hooks";

// 카운트업 애니메이션 훅
function useCountUp(target: number, duration: number = 1000) {
  const [count, setCount] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);

  const startAnimation = () => {
    if (hasAnimated || target === 0) return;
    setHasAnimated(true);

    const startTime = Date.now();
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // easeOutQuart
      const eased = 1 - Math.pow(1 - progress, 4);
      setCount(Math.floor(target * eased));

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setCount(target);
      }
    };
    requestAnimationFrame(animate);
  };

  return { count: hasAnimated ? count : target, startAnimation, hasAnimated };
}

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ElementType;
  color: string;
  bg: string;
  tooltip: string;
  scrollTarget?: string;
}

function StatCard({ label, value, icon: Icon, color, bg, tooltip, scrollTarget }: StatCardProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const { count, startAnimation } = useCountUp(value, 800);

  const handleClick = () => {
    if (scrollTarget) {
      const element = document.getElementById(scrollTarget);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  return (
    <Card
      className="dark:bg-gray-800 dark:border-gray-700 relative cursor-pointer transition-transform hover:scale-105"
      onMouseEnter={() => {
        setShowTooltip(true);
        startAnimation();
      }}
      onMouseLeave={() => setShowTooltip(false)}
      onClick={handleClick}
    >
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${bg}`}>
            <Icon className={`h-5 w-5 ${color}`} />
          </div>
          <div>
            <motion.p
              className="text-2xl font-bold dark:text-white"
              key={count}
            >
              {count}
            </motion.p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
          </div>
        </div>
      </CardContent>

      {/* 툴팁 */}
      <AnimatePresence>
        {showTooltip && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50"
          >
            <div className="px-3 py-2 bg-gray-900 dark:bg-gray-700 text-white text-xs rounded-lg shadow-lg whitespace-nowrap">
              {tooltip}
              <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900 dark:border-t-gray-700" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

export function StatsCards() {
  const { data: stats, isLoading } = useStats();
  const { data: dueFlashcards } = useDueFlashcards();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
        {[...Array(7)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4">
              <div className="h-16 bg-gray-200 dark:bg-gray-700 rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const cards: Omit<StatCardProps, "">[] = [
    {
      label: "총 개념",
      value: stats?.totalConcepts || 0,
      icon: BookOpen,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-50 dark:bg-blue-900/30",
      tooltip: "클릭하여 최근 개념 보기",
      scrollTarget: "recent-concepts",
    },
    {
      label: "연결 관계",
      value: stats?.totalRelations || 0,
      icon: GitBranch,
      color: "text-green-600 dark:text-green-400",
      bg: "bg-green-50 dark:bg-green-900/30",
      tooltip: "개념 간의 연결 수",
    },
    {
      label: "일간 노트",
      value: stats?.totalDailyNotes || 0,
      icon: Calendar,
      color: "text-purple-600 dark:text-purple-400",
      bg: "bg-purple-50 dark:bg-purple-900/30",
      tooltip: "작성한 일간 노트 수",
    },
    {
      label: "오늘 복습",
      value: dueFlashcards?.length || 0,
      icon: Brain,
      color: "text-pink-600 dark:text-pink-400",
      bg: "bg-pink-50 dark:bg-pink-900/30",
      tooltip: "클릭하여 퀴즈 시작",
      scrollTarget: "today-quiz",
    },
    {
      label: "현재 스트릭",
      value: stats?.currentStreak || 0,
      icon: Flame,
      color: "text-orange-600 dark:text-orange-400",
      bg: "bg-orange-50 dark:bg-orange-900/30",
      tooltip: "클릭하여 스트릭 달력 보기",
      scrollTarget: "streak-calendar",
    },
    {
      label: "최장 스트릭",
      value: stats?.longestStreak || 0,
      icon: Trophy,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-50 dark:bg-amber-900/30",
      tooltip: "역대 최장 연속 학습 일수",
    },
    {
      label: "소크라테스 완료",
      value: stats?.completedSocrates || 0,
      icon: MessageCircle,
      color: "text-teal-600 dark:text-teal-400",
      bg: "bg-teal-50 dark:bg-teal-900/30",
      tooltip: "완료한 소크라테스 질문 수",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
      {cards.map((card) => (
        <StatCard key={card.label} {...card} />
      ))}
    </div>
  );
}
