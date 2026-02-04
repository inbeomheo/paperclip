"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { formatDate, getToday } from "@/lib/utils";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Button } from "@/components/ui/button";
import { SearchDialog } from "@/components/search";
import { FocusModeButton } from "@/components/focus";

const pageTitles: Record<string, string> = {
  "/": "대시보드",
  "/concepts": "개념 노트",
  "/graph": "지식 그래프",
  "/daily": "일간 노트",
  "/flashcards": "플래시카드",
  "/quiz": "퀴즈",
  "/learning-paths": "학습 경로",
  "/socrates": "소크라테스 질문",
  "/retrospective": "회고",
  "/stats": "통계",
  "/settings": "설정",
};

export function Header() {
  const pathname = usePathname();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // 동적 라우트에서 기본 경로 추출
  const basePath = "/" + (pathname.split("/")[1] || "");
  const title = pageTitles[basePath] || "복리 성장";

  // Ctrl+K 단축키
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 px-6 backdrop-blur-sm">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{title}</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setIsSearchOpen(true)}
            className="hidden sm:flex items-center gap-2 text-gray-500 dark:text-gray-400"
          >
            <Search className="h-4 w-4" />
            <span>검색...</span>
            <kbd className="ml-2 px-1.5 py-0.5 text-xs bg-gray-100 dark:bg-gray-700 rounded">
              Ctrl K
            </kbd>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsSearchOpen(true)}
            className="sm:hidden"
          >
            <Search className="h-4 w-4" />
          </Button>
          <time className="text-sm text-gray-500 dark:text-gray-400 hidden md:block">
            {formatDate(getToday())}
          </time>
          <FocusModeButton />
          <ThemeToggle />
        </div>
      </header>

      <SearchDialog isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}
