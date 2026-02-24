"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  Brain,
  Network,
  Calendar,
  CalendarDays,
  BarChart3,
  Tag,
  FileText,
  ClipboardList,
  AlertTriangle,
  Settings,
  Pin,
  Bot,
  PenTool,
} from "lucide-react"
import { usePinnedConcepts } from "@/hooks/use-pinned"
import { CONCEPT_STATUS } from "@/lib/constants"
import type { ConceptStatus } from "@/types"

const navigation = [
  { name: "대시보드", href: "/", icon: LayoutDashboard },
  { name: "개념 노트", href: "/concepts", icon: Brain },
  { name: "지식 그래프", href: "/graph", icon: Network },
  { name: "화이트보드", href: "/whiteboard", icon: PenTool },
  { name: "일간 노트", href: "/daily", icon: Calendar },
  { name: "캘린더", href: "/calendar", icon: CalendarDays },
  { name: "주간/월간 리뷰", href: "/review", icon: ClipboardList },
  { name: "AI 어시스턴트", href: "/assistant", icon: Bot },
  { name: "학습 통계", href: "/stats", icon: BarChart3 },
  { name: "취약 영역", href: "/analytics/weakness", icon: AlertTriangle },
  { name: "태그 관리", href: "/tags", icon: Tag },
  { name: "템플릿", href: "/templates", icon: FileText },
]

export function Sidebar() {
  const pathname = usePathname()
  const { data: pinnedConcepts } = usePinnedConcepts()

  return (
    <div className="flex h-full w-64 flex-col border-r bg-card">
      {/* 로고 */}
      <div className="flex h-16 items-center border-b px-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Brain className="h-5 w-5" />
          </div>
          <span className="font-semibold">복리 성장</span>
        </Link>
      </div>

      {/* 네비게이션 */}
      <nav className="flex-1 space-y-1 p-4 overflow-y-auto">
        {navigation.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </Link>
          )
        })}

        {/* 핀된 개념 */}
        {pinnedConcepts && pinnedConcepts.length > 0 && (
          <div className="mt-6 pt-4 border-t">
            <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Pin className="h-3 w-3" />
              고정됨
            </div>
            <div className="space-y-1">
              {pinnedConcepts.map((concept) => {
                const status = CONCEPT_STATUS[concept.status as ConceptStatus]
                const isActive = pathname === `/concepts/${concept.id}`
                return (
                  <Link
                    key={concept.id}
                    href={`/concepts/${concept.id}`}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors",
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    )}
                  >
                    <span className="text-base">{status?.emoji}</span>
                    <span className="truncate">{concept.title}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        )}
      </nav>

      {/* 하단 */}
      <div className="border-t p-4">
        <Link
          href="/settings"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <Settings className="h-5 w-5" />
          설정
        </Link>
      </div>
    </div>
  )
}
