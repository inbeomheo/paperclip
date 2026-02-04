"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Menu,
  X,
  LayoutDashboard,
  Lightbulb,
  Network,
  Calendar,
  HelpCircle,
  Settings,
  TrendingUp,
  Brain,
  Search,
  BarChart3,
  RefreshCcw,
  Route,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchDialog } from "@/components/search";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const navigation = [
  { name: "대시보드", href: "/", icon: LayoutDashboard },
  { name: "개념 노트", href: "/concepts", icon: Lightbulb },
  { name: "지식 그래프", href: "/graph", icon: Network },
  { name: "일간 노트", href: "/daily", icon: Calendar },
  { name: "플래시카드", href: "/flashcards", icon: Brain },
  { name: "학습 경로", href: "/learning-paths", icon: Route },
  { name: "소크라테스", href: "/socrates", icon: HelpCircle },
  { name: "회고", href: "/retrospective", icon: RefreshCcw },
  { name: "통계", href: "/stats", icon: BarChart3 },
  { name: "설정", href: "/settings", icon: Settings },
];

export function MobileNav() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  return (
    <>
      {/* 모바일 헤더 */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 flex h-14 items-center justify-between border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <span className="font-bold dark:text-white">복리 성장</span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsSearchOpen(true)}
            className="h-9 w-9 p-0"
          >
            <Search className="h-5 w-5" />
          </Button>
          <ThemeToggle />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsOpen(!isOpen)}
            className="h-9 w-9 p-0"
          >
            {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      <SearchDialog isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

      {/* 모바일 메뉴 오버레이 */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* 모바일 사이드 메뉴 */}
      <div
        className={cn(
          "lg:hidden fixed top-14 right-0 z-50 h-[calc(100vh-3.5rem)] w-64 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 transition-transform duration-200 ease-in-out",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        <nav className="space-y-1 p-4">
          {navigation.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-blue-50 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300"
                    : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                )}
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
