"use client";

import { FlashcardList } from "@/components/flashcards";

export default function ManageFlashcardsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold dark:text-white">플래시카드 관리</h1>
        <p className="text-gray-500 dark:text-gray-400">
          플래시카드를 생성, 수정, 삭제하세요
        </p>
      </div>

      <FlashcardList />
    </div>
  );
}
