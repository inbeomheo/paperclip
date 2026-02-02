"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { Command } from "cmdk"
import {
  Brain,
  GitGraph,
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
  AlertTriangle,
  BarChart3,
} from "lucide-react"
import { useSearch, addRecentSearch, getRecentSearches, clearRecentSearches } from "@/hooks/use-search"
import { CONCEPT_STATUS } from "@/lib/constants"
import type { ConceptStatus } from "@/types"

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  const [gPressed, setGPressed] = useState(false)
  const router = useRouter()
  const { setTheme } = useTheme()

  const { data: searchResults, isLoading } = useSearch(search, open)

  // 최근 검색어 로드
  useEffect(() => {
    if (open) {
      setRecentSearches(getRecentSearches())
    }
  }, [open])

  useEffect(() => {
    let gTimeout: ReturnType<typeof setTimeout> | null = null

    const down = (e: KeyboardEvent) => {
      // Ctrl/Cmd + K: 명령 팔레트 열기
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((open) => !open)
      }
      // Ctrl/Cmd + N: 새 개념 추가
      if (e.key === "n" && (e.metaKey || e.ctrlKey) && !open) {
        e.preventDefault()
        router.push("/concepts/new")
      }

      // G + A 시퀀스: 취약 영역 분석 페이지
      if (!open && e.key.toLowerCase() === "g" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setGPressed(true)
        if (gTimeout) clearTimeout(gTimeout)
        gTimeout = setTimeout(() => setGPressed(false), 1000) // 1초 내에 다음 키 입력
      }
      if (!open && gPressed && e.key.toLowerCase() === "a" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        setGPressed(false)
        router.push("/analytics/weakness")
      }
    }

    document.addEventListener("keydown", down)
    return () => {
      document.removeEventListener("keydown", down)
      if (gTimeout) clearTimeout(gTimeout)
    }
  }, [router, open, gPressed])

  const runCommand = useCallback((command: () => void) => {
    setOpen(false)
    setSearch("")
    command()
  }, [])

  const handleSelectConcept = useCallback((id: string, title: string) => {
    addRecentSearch(title)
    runCommand(() => router.push(`/concepts/${id}`))
  }, [router, runCommand])

  const handleSelectTag = useCallback((id: string, name: string) => {
    addRecentSearch(name)
    runCommand(() => router.push(`/concepts?tag=${id}`))
  }, [router, runCommand])

  const handleSelectDailyNote = useCallback((date: string) => {
    const dateStr = new Date(date).toISOString().split("T")[0]
    runCommand(() => router.push(`/daily?date=${dateStr}`))
  }, [router, runCommand])

  const handleRecentSearch = useCallback((query: string) => {
    setSearch(query)
  }, [])

  const hasSearchResults =
    searchResults &&
    (searchResults.concepts.length > 0 ||
      searchResults.tags.length > 0 ||
      searchResults.dailyNotes.length > 0)

  if (!open) return null

  return (
    <div cmdk-dialog="">
      <div cmdk-overlay="" onClick={() => setOpen(false)} />
      <Command shouldFilter={!search}>
        <div className="flex items-center border-b px-3">
          <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
          <Command.Input
            placeholder="검색어 또는 명령어 입력..."
            value={search}
            onValueChange={setSearch}
            className="flex-1"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="p-1 hover:bg-accent rounded"
            >
              <X className="h-4 w-4 opacity-50" />
            </button>
          )}
        </div>
        <Command.List>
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
                  {searchResults.concepts.map((concept) => (
                    <Command.Item
                      key={concept.id}
                      value={`concept-${concept.id}`}
                      onSelect={() => handleSelectConcept(concept.id, concept.title)}
                    >
                      <Brain className="mr-2 h-4 w-4" />
                      <div className="flex flex-col flex-1 min-w-0">
                        <span className="truncate">{concept.title}</span>
                        {concept.description && (
                          <span className="text-xs text-muted-foreground truncate">
                            {concept.description.slice(0, 60)}...
                          </span>
                        )}
                      </div>
                      <span
                        className="ml-2 px-1.5 py-0.5 text-xs rounded"
                        style={{
                          backgroundColor:
                            CONCEPT_STATUS[concept.status as ConceptStatus]?.color + "20",
                          color: CONCEPT_STATUS[concept.status as ConceptStatus]?.color,
                        }}
                      >
                        {CONCEPT_STATUS[concept.status as ConceptStatus]?.label}
                      </span>
                    </Command.Item>
                  ))}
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
                    >
                      <Tag className="mr-2 h-4 w-4" style={{ color: tag.color }} />
                      <span>{tag.name}</span>
                      <span className="ml-auto text-xs text-muted-foreground">
                        {tag.conceptCount}개 개념
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}

              {/* 일간 노트 검색 결과 */}
              {searchResults.dailyNotes.length > 0 && (
                <Command.Group heading={`일간 노트 (${searchResults.dailyNotes.length})`}>
                  {searchResults.dailyNotes.map((note) => (
                    <Command.Item
                      key={note.id}
                      value={`daily-${note.id}`}
                      onSelect={() => handleSelectDailyNote(note.date)}
                    >
                      <FileText className="mr-2 h-4 w-4" />
                      <div className="flex flex-col flex-1 min-w-0">
                        <span>
                          {new Date(note.date).toLocaleDateString("ko-KR", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </span>
                        {note.snippet && (
                          <span className="text-xs text-muted-foreground truncate">
                            [{note.matchedField}] {note.snippet}
                          </span>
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

          {/* 검색어 없을 때: 최근 검색어 + 기본 메뉴 */}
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
                    >
                      <Clock className="mr-2 h-4 w-4 text-muted-foreground" />
                      <span>{query}</span>
                    </Command.Item>
                  ))}
                  <Command.Item
                    value="clear-recent"
                    onSelect={() => {
                      clearRecentSearches()
                      setRecentSearches([])
                    }}
                  >
                    <X className="mr-2 h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">최근 검색어 삭제</span>
                  </Command.Item>
                </Command.Group>
              )}

              <Command.Separator />

              <Command.Group heading="빠른 이동">
                <Command.Item onSelect={() => runCommand(() => router.push("/"))}>
                  <Home className="mr-2 h-4 w-4" />
                  <span>대시보드</span>
                </Command.Item>
                <Command.Item onSelect={() => runCommand(() => router.push("/concepts"))}>
                  <Brain className="mr-2 h-4 w-4" />
                  <span>개념 노트</span>
                </Command.Item>
                <Command.Item onSelect={() => runCommand(() => router.push("/graph"))}>
                  <GitGraph className="mr-2 h-4 w-4" />
                  <span>지식 그래프</span>
                </Command.Item>
                <Command.Item onSelect={() => runCommand(() => router.push("/daily"))}>
                  <Calendar className="mr-2 h-4 w-4" />
                  <span>일간 노트</span>
                </Command.Item>
                <Command.Item onSelect={() => runCommand(() => router.push("/stats"))}>
                  <BarChart3 className="mr-2 h-4 w-4" />
                  <span>학습 통계</span>
                </Command.Item>
                <Command.Item onSelect={() => runCommand(() => router.push("/analytics/weakness"))}>
                  <AlertTriangle className="mr-2 h-4 w-4" />
                  <span>취약 영역 분석</span>
                  <kbd className="ml-auto px-2 py-0.5 text-xs bg-secondary rounded">G A</kbd>
                </Command.Item>
              </Command.Group>

              <Command.Separator />

              <Command.Group heading="액션">
                <Command.Item onSelect={() => runCommand(() => router.push("/concepts/new"))}>
                  <Plus className="mr-2 h-4 w-4" />
                  <span>새 개념 추가</span>
                  <kbd className="ml-auto px-2 py-0.5 text-xs bg-secondary rounded">⌘N</kbd>
                </Command.Item>
              </Command.Group>

              <Command.Separator />

              <Command.Group heading="테마">
                <Command.Item onSelect={() => runCommand(() => setTheme("light"))}>
                  <Sun className="mr-2 h-4 w-4" />
                  <span>라이트 모드</span>
                </Command.Item>
                <Command.Item onSelect={() => runCommand(() => setTheme("dark"))}>
                  <Moon className="mr-2 h-4 w-4" />
                  <span>다크 모드</span>
                </Command.Item>
                <Command.Item onSelect={() => runCommand(() => setTheme("system"))}>
                  <Monitor className="mr-2 h-4 w-4" />
                  <span>시스템 설정</span>
                </Command.Item>
              </Command.Group>
            </>
          )}
        </Command.List>
      </Command>
    </div>
  )
}
