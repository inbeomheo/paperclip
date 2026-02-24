"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { Command } from "cmdk"
import {
  Brain,
  Network,
  Calendar,
  Home,
  Plus,
  Moon,
  Sun,
  Monitor,
  Tag,
  FileText,
  Clock,
  Search,
  X,
  Settings,
  BookOpen,
  LayoutTemplate,
  BarChart3,
  Loader2,
  Sprout,
  TreeDeciduous,
  TreePine,
  Link2,
} from "lucide-react"
import { useSearch, addRecentSearch, getRecentSearches, clearRecentSearches } from "@/hooks/use-search"
import { WebClipperDialog } from "@/components/clip/web-clipper-dialog"
import { CONCEPT_STATUS } from "@/lib/constants"
import type { ConceptStatus } from "@/types"
import { cn } from "@/lib/utils"

// 상태 아이콘 매핑
const statusIcons = {
  seedling: Sprout,
  growing: TreeDeciduous,
  evergreen: TreePine,
}

// 네비게이션 명령 목록
const navigationCommands = [
  { name: "대시보드", href: "/", icon: Home, shortcut: "G H" },
  { name: "개념 목록", href: "/concepts", icon: FileText, shortcut: "G C" },
  { name: "지식 그래프", href: "/graph", icon: Network, shortcut: "G G" },
  { name: "화이트보드", href: "/whiteboard", icon: LayoutTemplate, shortcut: "G W" },
  { name: "일간 노트", href: "/daily", icon: Calendar, shortcut: "G D" },
  { name: "캘린더", href: "/calendar", icon: Calendar, shortcut: "G L" },
  { name: "AI 어시스턴트", href: "/assistant", icon: Brain, shortcut: "G A" },
  { name: "복습", href: "/review", icon: BookOpen, shortcut: "G R" },
  { name: "템플릿", href: "/templates", icon: LayoutTemplate, shortcut: "G T" },
  { name: "학습 통계", href: "/stats", icon: BarChart3, shortcut: "G S" },
  { name: "태그 관리", href: "/tags", icon: Tag },
  { name: "설정", href: "/settings", icon: Settings },
]

// 액션 명령 목록 (href 또는 action)
interface ActionCommand {
  name: string
  icon: React.ComponentType<{ className?: string }>
  href?: string
  action?: string
  shortcut?: string
}

const actionCommands: ActionCommand[] = [
  { name: "새 개념 만들기", href: "/concepts/new", icon: Plus, shortcut: "N" },
  {
    name: "오늘의 노트",
    href: `/daily?date=${new Date().toISOString().split("T")[0]}`,
    icon: Calendar,
  },
  { name: "웹 페이지 클립", action: "clip", icon: Link2, shortcut: "W" },
]

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  const [clipperOpen, setClipperOpen] = useState(false)
  const router = useRouter()
  const { setTheme } = useTheme()

  // 전역 단축키 상태 추적 (g 키 조합용)
  const pendingKeyRef = useRef<string | null>(null)
  const pendingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const { data: searchResults, isLoading } = useSearch(search, open)

  // 최근 검색어 로드
  useEffect(() => {
    if (open) {
      setRecentSearches(getRecentSearches())
    }
  }, [open])

  // 입력 필드 내부인지 확인
  const isInputFocused = useCallback(() => {
    const activeElement = document.activeElement
    if (!activeElement) return false
    const tagName = activeElement.tagName.toLowerCase()
    return (
      tagName === "input" ||
      tagName === "textarea" ||
      (activeElement as HTMLElement).isContentEditable
    )
  }, [])

  // 전역 키보드 단축키 핸들러
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+K / Ctrl+K - 명령 팔레트 토글
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((prev) => !prev)
        return
      }

      // Cmd+N / Ctrl+N - 새 개념 (팔레트가 닫혀있을 때만)
      if (e.key === "n" && (e.metaKey || e.ctrlKey) && !open) {
        e.preventDefault()
        router.push("/concepts/new")
        return
      }

      // 입력 필드 내부면 전역 단축키 무시
      if (isInputFocused() || open) return

      // g 키 조합 처리
      if (pendingKeyRef.current === "g") {
        e.preventDefault()
        if (pendingTimeoutRef.current) {
          clearTimeout(pendingTimeoutRef.current)
          pendingTimeoutRef.current = null
        }
        pendingKeyRef.current = null

        switch (e.key.toLowerCase()) {
          case "h":
            router.push("/")
            break
          case "c":
            router.push("/concepts")
            break
          case "g":
            router.push("/graph")
            break
          case "d":
            router.push("/daily")
            break
          case "r":
            router.push("/review")
            break
          case "t":
            router.push("/templates")
            break
          case "s":
            router.push("/stats")
            break
        }
        return
      }

      // g 키 누름 - 다음 키 대기
      if (e.key === "g" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        pendingKeyRef.current = "g"
        // 500ms 내에 다음 키가 없으면 취소
        pendingTimeoutRef.current = setTimeout(() => {
          pendingKeyRef.current = null
        }, 500)
        return
      }

      // n 키 - 새 개념 (입력 필드 외)
      if (e.key === "n" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        router.push("/concepts/new")
        return
      }

      // w 키 - 웹 클리퍼 (입력 필드 외)
      if (e.key === "w" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        setClipperOpen(true)
        return
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [router, open, isInputFocused])

  // 클린업
  useEffect(() => {
    return () => {
      if (pendingTimeoutRef.current) {
        clearTimeout(pendingTimeoutRef.current)
      }
    }
  }, [])

  const runCommand = useCallback((command: () => void) => {
    setOpen(false)
    setSearch("")
    command()
  }, [])

  const handleSelectConcept = useCallback(
    (id: string, title: string) => {
      addRecentSearch(title)
      runCommand(() => router.push(`/concepts/${id}`))
    },
    [router, runCommand]
  )

  const handleSelectTag = useCallback(
    (id: string, name: string) => {
      addRecentSearch(name)
      runCommand(() => router.push(`/concepts?tag=${id}`))
    },
    [router, runCommand]
  )

  const handleSelectDailyNote = useCallback(
    (date: string) => {
      const dateStr = new Date(date).toISOString().split("T")[0]
      runCommand(() => router.push(`/daily?date=${dateStr}`))
    },
    [router, runCommand]
  )

  const handleRecentSearch = useCallback((query: string) => {
    setSearch(query)
  }, [])

  // 하이라이트된 텍스트 렌더링 (FTS snippet에서 <mark> 태그 처리)
  const renderHighlightedText = (text: string) => {
    if (!text) return null

    const parts = text.split(/(<mark>.*?<\/mark>)/g)

    return parts.map((part, index) => {
      if (part.startsWith("<mark>") && part.endsWith("</mark>")) {
        const highlightedText = part.replace(/<\/?mark>/g, "")
        return (
          <span
            key={index}
            className="bg-yellow-200 dark:bg-yellow-800 rounded px-0.5"
          >
            {highlightedText}
          </span>
        )
      }
      return <span key={index}>{part}</span>
    })
  }

  const hasSearchResults =
    searchResults &&
    (searchResults.concepts.length > 0 ||
      searchResults.tags.length > 0 ||
      searchResults.dailyNotes.length > 0)

  // 웹 클리퍼만 열려있으면 그것만 렌더링
  if (clipperOpen) {
    return (
      <WebClipperDialog
        open={clipperOpen}
        onOpenChange={setClipperOpen}
      />
    )
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50">
      {/* 배경 오버레이 */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => {
          setOpen(false)
          setSearch("")
        }}
      />

      {/* 다이얼로그 */}
      <div className="absolute left-1/2 top-[20%] -translate-x-1/2 w-full max-w-2xl px-4">
        <Command
          className="rounded-xl border bg-card shadow-2xl overflow-hidden"
          shouldFilter={!search}
        >
          {/* 검색 입력 */}
          <div className="flex items-center border-b px-4">
            <Search className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
            <Command.Input
              value={search}
              onValueChange={setSearch}
              placeholder="검색 또는 명령어 입력..."
              className="flex h-14 w-full bg-transparent py-3 text-base outline-none placeholder:text-muted-foreground"
              autoFocus
            />
            {isLoading && search && (
              <Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
            )}
            {search && (
              <button
                onClick={() => setSearch("")}
                className="p-1 rounded hover:bg-muted"
              >
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            )}
          </div>

          {/* 검색 결과 / 명령 목록 */}
          <Command.List className="max-h-[400px] overflow-y-auto p-2">
            {/* 로딩 상태 */}
            {isLoading && search && (
              <Command.Loading>
                <div className="py-6 text-center text-sm text-muted-foreground">
                  검색 중...
                </div>
              </Command.Loading>
            )}

            {/* 검색 결과가 있을 때 */}
            {search && hasSearchResults && (
              <>
                {/* 개념 검색 결과 */}
                {searchResults.concepts.length > 0 && (
                  <Command.Group heading={`개념 (${searchResults.concepts.length})`}>
                    {searchResults.concepts.map((concept) => {
                      const StatusIcon =
                        statusIcons[concept.status as keyof typeof statusIcons] ||
                        FileText

                      return (
                        <Command.Item
                          key={concept.id}
                          value={`concept-${concept.id}`}
                          onSelect={() =>
                            handleSelectConcept(concept.id, concept.title)
                          }
                          className={cn(
                            "flex items-start gap-3 rounded-lg px-3 py-2 cursor-pointer",
                            "aria-selected:bg-accent"
                          )}
                        >
                          <StatusIcon
                            className={cn(
                              "h-4 w-4 mt-0.5 shrink-0",
                              concept.status === "seedling" && "text-yellow-500",
                              concept.status === "growing" && "text-green-500",
                              concept.status === "evergreen" && "text-emerald-600"
                            )}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm truncate">
                              {concept.title}
                            </div>
                            {concept.snippet && (
                              <div className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                                {renderHighlightedText(concept.snippet)}
                              </div>
                            )}
                            {!concept.snippet && concept.description && (
                              <div className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                                {concept.description}
                              </div>
                            )}
                          </div>
                          <span
                            className="ml-2 px-1.5 py-0.5 text-xs rounded shrink-0"
                            style={{
                              backgroundColor:
                                CONCEPT_STATUS[concept.status as ConceptStatus]
                                  ?.color + "20",
                              color:
                                CONCEPT_STATUS[concept.status as ConceptStatus]
                                  ?.color,
                            }}
                          >
                            {
                              CONCEPT_STATUS[concept.status as ConceptStatus]
                                ?.label
                            }
                          </span>
                        </Command.Item>
                      )
                    })}
                  </Command.Group>
                )}

                {/* 태그 검색 결과 */}
                {searchResults.tags.length > 0 && (
                  <Command.Group heading={`태그 (${searchResults.tags.length})`}>
                    {searchResults.tags.map((tag) => (
                      <Command.Item
                        key={tag.id}
                        value={`tag-${tag.id}`}
                        onSelect={() => handleSelectTag(tag.id, tag.name)}
                        className={cn(
                          "flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer",
                          "aria-selected:bg-accent"
                        )}
                      >
                        <Tag
                          className="h-4 w-4 shrink-0"
                          style={{ color: tag.color }}
                        />
                        <span className="text-sm">{tag.name}</span>
                        <span className="ml-auto text-xs text-muted-foreground">
                          {tag.conceptCount}개 개념
                        </span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                {/* 일간 노트 검색 결과 */}
                {searchResults.dailyNotes.length > 0 && (
                  <Command.Group
                    heading={`일간 노트 (${searchResults.dailyNotes.length})`}
                  >
                    {searchResults.dailyNotes.map((note) => (
                      <Command.Item
                        key={note.id}
                        value={`daily-${note.id}`}
                        onSelect={() => handleSelectDailyNote(note.date)}
                        className={cn(
                          "flex items-start gap-3 rounded-lg px-3 py-2 cursor-pointer",
                          "aria-selected:bg-accent"
                        )}
                      >
                        <Calendar className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm">
                            {new Date(note.date).toLocaleDateString("ko-KR", {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            })}
                          </div>
                          {note.snippet && (
                            <div className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                              {note.matchedField && note.matchedField !== "fts" && (
                                <span className="font-medium mr-1">
                                  [{note.matchedField}]
                                </span>
                              )}
                              {renderHighlightedText(note.snippet)}
                            </div>
                          )}
                        </div>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}
              </>
            )}

            {/* 검색 결과 없음 */}
            {search && !isLoading && !hasSearchResults && (
              <Command.Empty>
                <div className="py-6 text-center">
                  <p className="text-sm text-muted-foreground mb-3">
                    &quot;{search}&quot;에 대한 결과가 없습니다.
                  </p>
                  <button
                    onClick={() => runCommand(() => router.push("/concepts/new"))}
                    className="text-sm text-primary hover:underline"
                  >
                    새 개념으로 추가하기
                  </button>
                </div>
              </Command.Empty>
            )}

            {/* 검색어 없을 때: 최근 검색어 + 액션 + 네비게이션 + 테마 */}
            {!search && (
              <>
                {/* 최근 검색어 */}
                {recentSearches.length > 0 && (
                  <Command.Group heading="최근 검색">
                    {recentSearches.map((query, idx) => (
                      <Command.Item
                        key={`recent-${idx}`}
                        value={`recent-${query}`}
                        onSelect={() => handleRecentSearch(query)}
                        className={cn(
                          "flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer",
                          "aria-selected:bg-accent"
                        )}
                      >
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{query}</span>
                      </Command.Item>
                    ))}
                    <Command.Item
                      value="clear-recent"
                      onSelect={() => {
                        clearRecentSearches()
                        setRecentSearches([])
                      }}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer",
                        "aria-selected:bg-accent"
                      )}
                    >
                      <X className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        최근 검색어 삭제
                      </span>
                    </Command.Item>
                  </Command.Group>
                )}

                {/* 액션 */}
                <Command.Group heading="액션">
                  {actionCommands.map((cmd) => (
                    <Command.Item
                      key={cmd.href || cmd.action}
                      value={`action-${cmd.name}`}
                      onSelect={() => {
                        if (cmd.action === "clip") {
                          runCommand(() => setClipperOpen(true))
                        } else if (cmd.href) {
                          const href = cmd.href
                          runCommand(() => router.push(href))
                        }
                      }}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer",
                        "aria-selected:bg-accent"
                      )}
                    >
                      <cmd.icon className="h-4 w-4" />
                      <span className="text-sm">{cmd.name}</span>
                      {cmd.shortcut && (
                        <kbd className="ml-auto px-2 py-0.5 text-xs bg-muted rounded">
                          {cmd.shortcut}
                        </kbd>
                      )}
                    </Command.Item>
                  ))}
                </Command.Group>

                {/* 이동 */}
                <Command.Group heading="이동">
                  {navigationCommands.map((cmd) => (
                    <Command.Item
                      key={cmd.href}
                      value={`nav-${cmd.name}`}
                      onSelect={() => runCommand(() => router.push(cmd.href))}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer",
                        "aria-selected:bg-accent"
                      )}
                    >
                      <cmd.icon className="h-4 w-4" />
                      <span className="text-sm">{cmd.name}</span>
                      {cmd.shortcut && (
                        <kbd className="ml-auto px-2 py-0.5 text-xs bg-muted rounded">
                          {cmd.shortcut}
                        </kbd>
                      )}
                    </Command.Item>
                  ))}
                </Command.Group>

                {/* 테마 */}
                <Command.Group heading="테마">
                  <Command.Item
                    value="theme-light"
                    onSelect={() => runCommand(() => setTheme("light"))}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer",
                      "aria-selected:bg-accent"
                    )}
                  >
                    <Sun className="h-4 w-4" />
                    <span className="text-sm">라이트 모드</span>
                  </Command.Item>
                  <Command.Item
                    value="theme-dark"
                    onSelect={() => runCommand(() => setTheme("dark"))}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer",
                      "aria-selected:bg-accent"
                    )}
                  >
                    <Moon className="h-4 w-4" />
                    <span className="text-sm">다크 모드</span>
                  </Command.Item>
                  <Command.Item
                    value="theme-system"
                    onSelect={() => runCommand(() => setTheme("system"))}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer",
                      "aria-selected:bg-accent"
                    )}
                  >
                    <Monitor className="h-4 w-4" />
                    <span className="text-sm">시스템 설정</span>
                  </Command.Item>
                </Command.Group>
              </>
            )}
          </Command.List>

          {/* 하단 힌트 */}
          <div className="border-t px-4 py-2 flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-4">
              <span>
                <kbd className="px-1.5 py-0.5 bg-muted rounded">
                  {typeof navigator !== "undefined" &&
                  navigator.platform.includes("Mac")
                    ? "Cmd"
                    : "Ctrl"}
                  +K
                </kbd>{" "}
                열기
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 bg-muted rounded">↑↓</kbd> 이동
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 bg-muted rounded">Enter</kbd> 선택
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 bg-muted rounded">Esc</kbd> 닫기
              </span>
            </div>
            {searchResults && "usedFTS" in searchResults && searchResults.usedFTS && (
              <span className="text-green-600 dark:text-green-400">FTS5 검색</span>
            )}
          </div>
        </Command>
      </div>
    </div>
  )
}
