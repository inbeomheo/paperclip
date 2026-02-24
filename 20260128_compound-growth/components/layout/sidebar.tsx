"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Lightbulb,
  Network,
  Calendar,
  CalendarDays,
  HelpCircle,
  Settings,
  TrendingUp,
  Brain,
  BarChart3,
  RefreshCcw,
  Route,
  GraduationCap,
} from "lucide-react";

const navigation = [
  { name: "대시보드", href: "/", icon: LayoutDashboard },
  { name: "개념 노트", href: "/concepts", icon: Lightbulb },
  { name: "지식 그래프", href: "/graph", icon: Network },
  { name: "캘린더", href: "/calendar", icon: CalendarDays },
  { name: "일간 노트", href: "/daily", icon: Calendar },
  { name: "플래시카드", href: "/flashcards", icon: Brain },
  { name: "퀴즈", href: "/quiz", icon: GraduationCap },
  { name: "학습 경로", href: "/learning-paths", icon: Route },
  { name: "소크라테스", href: "/socrates", icon: HelpCircle },
  { name: "회고", href: "/retrospective", icon: RefreshCcw },
  { name: "통계", href: "/stats", icon: BarChart3 },
  { name: "설정", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:block fixed left-0 top-0 z-40 h-screen w-64 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 border-b border-gray-200 dark:border-gray-700 px-6">
        <TrendingUp className="h-6 w-6 text-blue-600 dark:text-blue-400" />
        <span className="text-lg font-bold dark:text-white">복리 성장</span>
      </div>

      {/* Navigation */}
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

      {/* Footer */}
      <div className="absolute bottom-0 left-0 right-0 border-t border-gray-200 dark:border-gray-700 p-4">
        <div className="rounded-lg bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/30 dark:to-purple-900/30 p-4">
          <p className="text-xs text-gray-600 dark:text-gray-400">
            매일 10분 투자로
            <br />
            <span className="font-semibold text-blue-700 dark:text-blue-400">복리로 성장하세요</span>
          </p>
        </div>
      </div>
    </aside>
  );
}
