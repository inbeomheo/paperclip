"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Command } from "cmdk"
import {
  Search,
  FileText,
  Tag,
  Calendar,
  Sprout,
  TreeDeciduous,
  TreePine,
  Loader2,
  X,
} from "lucide-react"
import { useSearch, addRecentSearch, getRecentSearches, clearRecentSearches } from "@/hooks/use-search"
import { cn } from "@/lib/utils"

// 상태 아이콘 매핑
const statusIcons = {
  seedling: Sprout,
  growing: TreeDeciduous,
  evergreen: TreePine,
}

// 상태 색상 매핑
const statusColors = {
  seedling: "text-yellow-500",
  growing: "text-green-500",
  evergreen: "text-emerald-600",
}

export function SearchDialog() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [recentSearches, setRecentSearches] = useState<string[]>([])

  const { data, isLoading } = useSearch(query, open)

  // 최근 검색어 로드
  useEffect(() => {
    if (open) {
      setRecentSearches(getRecentSearches())
    }
  }, [open])

  // Cmd+K / Ctrl+K 단축키 핸들러
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [])

  // 다이얼로그 닫을 때 쿼리 초기화
  const handleClose = useCallback(() => {
    setOpen(false)
    setQuery("")
  }, [])

  // 검색 결과 선택 시 처리
  const handleSelect = useCallback(
    (type: "concept" | "tag" | "daily", id: string, searchQuery?: string) => {
      if (searchQuery) {
        addRecentSearch(searchQuery)
      }

      handleClose()

      switch (type) {
        case "concept":
          router.push(`/concepts/${id}`)
          break
        case "tag":
          router.push(`/concepts?tag=${id}`)
          break
        case "daily":
          router.push(`/daily/${id}`)
          break
      }
    },
    [handleClose, router]
  )

  // 최근 검색어 선택
  const handleRecentSearch = useCallback((recentQuery: string) => {
    setQuery(recentQuery)
  }, [])

  // 하이라이트된 텍스트 렌더링 (FTS snippet에서 <mark> 태그 처리)
  const renderHighlightedText = (text: string) => {
    if (!text) return null

    // <mark>와 </mark>로 분리하여 하이라이트 처리
    const parts = text.split(/(<mark>.*?<\/mark>)/g)

    return parts.map((part, index) => {
      if (part.startsWith("<mark>") && part.endsWith("</mark>")) {
        const highlightedText = part.replace(/<\/?mark>/g, "")
        return (
          <span key={index} className="bg-yellow-200 dark:bg-yellow-800 rounded px-0.5">
            {highlightedText}
          </span>
        )
      }
      return <span key={index}>{part}</span>
    })
  }

  // ESC 키로 닫기
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        handleClose()
      }
    }

    document.addEventListener("keydown", handleEsc)
    return () => document.removeEventListener("keydown", handleEsc)
  }, [open, handleClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50">
      {/* 배경 오버레이 */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* 다이얼로그 */}
      <div className="absolute left-1/2 top-[20%] -translate-x-1/2 w-full max-w-2xl px-4">
        <Command
          className="rounded-xl border bg-card shadow-2xl overflow-hidden"
          shouldFilter={false}
        >
          {/* 검색 입력 */}
          <div className="flex items-center border-b px-4">
            <Search className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder="개념, 태그, 일간 노트 검색..."
              className="flex h-14 w-full bg-transparent py-3 text-base outline-none placeholder:text-muted-foreground"
              autoFocus
            />
            {isLoading && (
              <Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
            )}
            <button
              onClick={handleClose}
              className="p-1 rounded hover:bg-muted"
            >
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>

          {/* 검색 결과 */}
          <Command.List className="max-h-[400px] overflow-y-auto p-2">
            {/* 빈 상태 - 최근 검색어 */}
            {!query && recentSearches.length > 0 && (
              <Command.Group heading="최근 검색">
                {recentSearches.map((recentQuery) => (
                  <Command.Item
                    key={recentQuery}
                    value={recentQuery}
                    onSelect={() => handleRecentSearch(recentQuery)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer",
                      "aria-selected:bg-accent text-sm"
                    )}
                  >
                    <Search className="h-4 w-4 text-muted-foreground" />
                    <span>{recentQuery}</span>
                  </Command.Item>
                ))}
                <button
                  onClick={() => {
                    clearRecentSearches()
                    setRecentSearches([])
                  }}
                  className="w-full text-xs text-muted-foreground hover:text-foreground text-left px-3 py-2"
                >
                  검색 기록 삭제
                </button>
              </Command.Group>
            )}

            {/* 검색 결과 없음 */}
            {query && !isLoading && data &&
              data.concepts.length === 0 &&
              data.tags.length === 0 &&
              data.dailyNotes.length === 0 && (
              <Command.Empty className="py-8 text-center text-sm text-muted-foreground">
                &quot;{query}&quot;에 대한 검색 결과가 없습니다.
              </Command.Empty>
            )}

            {/* 개념 검색 결과 */}
            {data && data.concepts.length > 0 && (
              <Command.Group heading="개념">
                {data.concepts.map((concept) => {
                  const StatusIcon = statusIcons[concept.status as keyof typeof statusIcons] || FileText
                  const statusColor = statusColors[concept.status as keyof typeof statusColors] || ""

                  return (
                    <Command.Item
                      key={concept.id}
                      value={concept.id}
                      onSelect={() => handleSelect("concept", concept.id, query)}
                      className={cn(
                        "flex items-start gap-3 rounded-lg px-3 py-2 cursor-pointer",
                        "aria-selected:bg-accent"
                      )}
                    >
                      <StatusIcon className={cn("h-4 w-4 mt-0.5 shrink-0", statusColor)} />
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
                        {concept.domain && (
                          <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded mt-1 inline-block">
                            {concept.domain}
                          </span>
                        )}
                      </div>
                    </Command.Item>
                  )
                })}
              </Command.Group>
            )}

            {/* 태그 검색 결과 */}
            {data && data.tags.length > 0 && (
              <Command.Group heading="태그">
                {data.tags.map((tag) => (
                  <Command.Item
                    key={tag.id}
                    value={tag.id}
                    onSelect={() => handleSelect("tag", tag.id, query)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer",
                      "aria-selected:bg-accent"
                    )}
                  >
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: tag.color }}
                      />
                      <span className="text-sm">{tag.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({tag.conceptCount}개 개념)
                      </span>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {/* 일간 노트 검색 결과 */}
            {data && data.dailyNotes.length > 0 && (
              <Command.Group heading="일간 노트">
                {data.dailyNotes.map((note) => (
                  <Command.Item
                    key={note.id}
                    value={note.id}
                    onSelect={() => handleSelect("daily", note.id, query)}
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
                            <span className="font-medium mr-1">[{note.matchedField}]</span>
                          )}
                          {renderHighlightedText(note.snippet)}
                        </div>
                      )}
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>

          {/* 하단 힌트 */}
          <div className="border-t px-4 py-2 flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-4">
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
            {data && "usedFTS" in data && data.usedFTS && (
              <span className="text-green-600 dark:text-green-400">
                FTS5 검색
              </span>
            )}
          </div>
        </Command>
      </div>
    </div>
  )
}
