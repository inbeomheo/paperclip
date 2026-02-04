"use client";

import { useState } from "react";
import { Play, BarChart3, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReviewSession, FlashcardStats } from "@/components/flashcards";
import Link from "next/link";

type Tab = "review" | "stats";

export default function FlashcardsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("review");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold dark:text-white">플래시카드</h1>
          <p className="text-gray-500 dark:text-gray-400">
            간격 반복으로 장기 기억을 강화하세요
          </p>
        </div>
        <Link href="/flashcards/manage">
          <Button variant="outline" size="sm">
            <Settings className="h-4 w-4 mr-2" />
            관리
          </Button>
        </Link>
      </div>

      {/* 탭 네비게이션 */}
      <div className="flex gap-1 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setActiveTab("review")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "review"
              ? "border-blue-500 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          }`}
        >
          <Play className="h-4 w-4" />
          복습하기
        </button>
        <button
          onClick={() => setActiveTab("stats")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "stats"
              ? "border-blue-500 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          학습 통계
        </button>
      </div>

      {/* 탭 콘텐츠 */}
      {activeTab === "review" && <ReviewSession />}
      {activeTab === "stats" && <FlashcardStats />}
    </div>
  );
}
