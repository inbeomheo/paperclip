"use client";

import { QuizSession } from "@/components/quiz";

export default function QuizPage() {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold dark:text-white">Active Recall 퀴즈</h1>
        <p className="text-gray-500 dark:text-gray-400">
          스스로 떠올리며 기억을 강화하세요
        </p>
      </div>

      <QuizSession />
    </div>
  );
}
