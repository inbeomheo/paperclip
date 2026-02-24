# PKM 고급 기능 구현 계획

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 복리 성장 시스템에 15개 고급 기능 추가 - 검색, 내보내기, 키보드 단축키, AI 태깅, FSRS 알고리즘 등

**Architecture:** Next.js App Router 기반, Prisma ORM + SQLite FTS5 전체 텍스트 검색, cmdk 기반 명령 팔레트, FSRS 간격 반복 알고리즘, AI 기반 자동 태깅

**Tech Stack:** Next.js 14, TypeScript, Prisma, SQLite FTS5, cmdk, next-themes, FSRS, OpenAI API

---

## Phase 1: 핵심 인프라 (Priority 1)

### Task 1: 전체 텍스트 검색 (FTS5)

**Files:**
- Create: `prisma/migrations/fts_setup.sql`
- Modify: `app/api/search/route.ts`
- Create: `hooks/use-search.ts`
- Create: `components/search/search-dialog.tsx`
- Test: `app/api/search/route.test.ts`

**Step 1: FTS5 가상 테이블 생성 SQL 작성**

```sql
-- prisma/migrations/fts_setup.sql
-- SQLite FTS5 전체 텍스트 검색 설정

-- FTS5 가상 테이블 생성
CREATE VIRTUAL TABLE IF NOT EXISTS concept_fts USING fts5(
  id UNINDEXED,
  title,
  description,
  definitionL5,
  content='Concept',
  content_rowid='rowid'
);

-- 동기화 트리거: INSERT
CREATE TRIGGER IF NOT EXISTS concept_ai AFTER INSERT ON Concept BEGIN
  INSERT INTO concept_fts(rowid, id, title, description, definitionL5)
  VALUES (NEW.rowid, NEW.id, NEW.title, NEW.description, NEW.definitionL5);
END;

-- 동기화 트리거: UPDATE
CREATE TRIGGER IF NOT EXISTS concept_au AFTER UPDATE ON Concept BEGIN
  INSERT INTO concept_fts(concept_fts, rowid, id, title, description, definitionL5)
  VALUES ('delete', OLD.rowid, OLD.id, OLD.title, OLD.description, OLD.definitionL5);
  INSERT INTO concept_fts(rowid, id, title, description, definitionL5)
  VALUES (NEW.rowid, NEW.id, NEW.title, NEW.description, NEW.definitionL5);
END;

-- 동기화 트리거: DELETE
CREATE TRIGGER IF NOT EXISTS concept_ad AFTER DELETE ON Concept BEGIN
  INSERT INTO concept_fts(concept_fts, rowid, id, title, description, definitionL5)
  VALUES ('delete', OLD.rowid, OLD.id, OLD.title, OLD.description, OLD.definitionL5);
END;

-- 기존 데이터 인덱싱
INSERT INTO concept_fts(rowid, id, title, description, definitionL5)
SELECT rowid, id, title, description, definitionL5 FROM Concept;
```

**Step 2: FTS 마이그레이션 적용 스크립트 생성**

```typescript
// scripts/setup-fts.ts
import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'

async function setupFTS() {
  const prisma = new PrismaClient()
  const sql = fs.readFileSync(
    path.join(process.cwd(), 'prisma/migrations/fts_setup.sql'),
    'utf-8'
  )

  // SQLite는 여러 문장을 한 번에 실행할 수 없으므로 분리
  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0)

  for (const statement of statements) {
    try {
      await prisma.$executeRawUnsafe(statement)
      console.log('✓ Executed:', statement.substring(0, 50) + '...')
    } catch (e: any) {
      // 이미 존재하는 경우 무시
      if (!e.message?.includes('already exists')) {
        console.error('✗ Failed:', e.message)
      }
    }
  }

  await prisma.$disconnect()
  console.log('FTS5 setup complete!')
}

setupFTS()
```

**Step 3: 검색 API 라우트 구현**

```typescript
// app/api/search/route.ts
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const query = searchParams.get("q")?.trim()
    const limit = parseInt(searchParams.get("limit") || "20")

    if (!query) {
      return NextResponse.json({ results: [] })
    }

    // FTS5 검색 (매치 + 하이라이트)
    const results = await prisma.$queryRaw<Array<{
      id: string
      title: string
      description: string | null
      snippet: string
      rank: number
    }>>`
      SELECT
        c.id,
        c.title,
        c.description,
        snippet(concept_fts, 1, '<mark>', '</mark>', '...', 32) as snippet,
        rank
      FROM concept_fts
      JOIN Concept c ON concept_fts.id = c.id
      WHERE concept_fts MATCH ${query + '*'}
      ORDER BY rank
      LIMIT ${limit}
    `

    return NextResponse.json({ results })
  } catch (error) {
    console.error("Search failed:", error)
    // FTS 테이블이 없는 경우 기본 LIKE 검색으로 폴백
    const searchParams = request.nextUrl.searchParams
    const query = searchParams.get("q")?.trim()

    if (!query) {
      return NextResponse.json({ results: [] })
    }

    const results = await prisma.concept.findMany({
      where: {
        OR: [
          { title: { contains: query } },
          { description: { contains: query } },
          { definitionL5: { contains: query } },
        ],
      },
      take: 20,
      select: {
        id: true,
        title: true,
        description: true,
      },
    })

    return NextResponse.json({
      results: results.map(r => ({
        ...r,
        snippet: r.description?.substring(0, 100) || "",
        rank: 0,
      })),
    })
  }
}
```

**Step 4: 검색 훅 작성**

```typescript
// hooks/use-search.ts
"use client"

import { useQuery } from "@tanstack/react-query"
import { useState, useMemo } from "react"
import { debounce } from "@/lib/utils"

interface SearchResult {
  id: string
  title: string
  description: string | null
  snippet: string
  rank: number
}

export function useSearch(query: string, options?: { enabled?: boolean }) {
  return useQuery<{ results: SearchResult[] }>({
    queryKey: ["search", query],
    queryFn: async () => {
      if (!query.trim()) return { results: [] }
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
      if (!res.ok) throw new Error("검색에 실패했습니다.")
      return res.json()
    },
    enabled: options?.enabled !== false && query.length >= 2,
    staleTime: 1000 * 60, // 1분
  })
}

export function useDebouncedSearch(delay = 300) {
  const [query, setQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")

  const debouncedSetQuery = useMemo(
    () => debounce((q: string) => setDebouncedQuery(q), delay),
    [delay]
  )

  const handleChange = (value: string) => {
    setQuery(value)
    debouncedSetQuery(value)
  }

  const searchResult = useSearch(debouncedQuery)

  return {
    query,
    setQuery: handleChange,
    ...searchResult,
  }
}
```

**Step 5: 검색 다이얼로그 컴포넌트**

```typescript
// components/search/search-dialog.tsx
"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Search, FileText, Loader2 } from "lucide-react"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { useDebouncedSearch } from "@/hooks/use-search"

export function SearchDialog() {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const { query, setQuery, data, isLoading } = useDebouncedSearch()

  // 키보드 단축키 (Ctrl+K / Cmd+K)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((open) => !open)
      }
    }
    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  const handleSelect = (id: string) => {
    setOpen(false)
    setQuery("")
    router.push(`/concepts/${id}`)
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:text-foreground rounded-md border bg-background"
      >
        <Search className="h-4 w-4" />
        <span className="hidden sm:inline">검색...</span>
        <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder="개념 검색..."
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          {isLoading && (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          )}
          {!isLoading && query.length >= 2 && data?.results?.length === 0 && (
            <CommandEmpty>검색 결과가 없습니다.</CommandEmpty>
          )}
          {data?.results && data.results.length > 0 && (
            <CommandGroup heading="개념">
              {data.results.map((result) => (
                <CommandItem
                  key={result.id}
                  value={result.id}
                  onSelect={() => handleSelect(result.id)}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  <div className="flex flex-col">
                    <span>{result.title}</span>
                    {result.snippet && (
                      <span
                        className="text-xs text-muted-foreground"
                        dangerouslySetInnerHTML={{ __html: result.snippet }}
                      />
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </>
  )
}
```

**Step 6: 헤더에 검색 버튼 추가**

```typescript
// components/layout/header.tsx 수정
import { SearchDialog } from "@/components/search/search-dialog"

// ... 기존 코드에 SearchDialog 추가
<SearchDialog />
```

**Step 7: 커밋**

```bash
git add .
git commit -m "feat: add full-text search with FTS5

- Add FTS5 virtual table setup SQL
- Implement search API with FTS5 and LIKE fallback
- Add useSearch and useDebouncedSearch hooks
- Create SearchDialog component with Cmd+K shortcut"
```

---

### Task 2: 다크 모드 지원

**Files:**
- Modify: `app/layout.tsx`
- Create: `components/theme/theme-provider.tsx`
- Create: `components/theme/theme-toggle.tsx`
- Modify: `tailwind.config.ts`

**Step 1: next-themes 설치**

```bash
npm install next-themes
```

**Step 2: ThemeProvider 래퍼 컴포넌트**

```typescript
// components/theme/theme-provider.tsx
"use client"

import { ThemeProvider as NextThemesProvider } from "next-themes"
import { type ThemeProviderProps } from "next-themes"

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>
}
```

**Step 3: 테마 토글 버튼**

```typescript
// components/theme/theme-toggle.tsx
"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function ThemeToggle() {
  const { setTheme } = useTheme()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon">
          <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">테마 변경</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setTheme("light")}>
          라이트
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("dark")}>
          다크
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("system")}>
          시스템
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
```

**Step 4: layout.tsx에 ThemeProvider 적용**

```typescript
// app/layout.tsx 수정
import { ThemeProvider } from "@/components/theme/theme-provider"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            {/* ... 기존 내용 */}
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
```

**Step 5: tailwind.config.ts 다크모드 설정 확인**

```typescript
// tailwind.config.ts
const config: Config = {
  darkMode: ["class"],
  // ... 기존 설정
}
```

**Step 6: 헤더에 ThemeToggle 추가**

**Step 7: 커밋**

```bash
git add .
git commit -m "feat: add dark mode support with next-themes

- Add ThemeProvider wrapper component
- Add ThemeToggle dropdown menu
- Configure Tailwind for class-based dark mode"
```

---

### Task 3: 키보드 단축키 & 명령 팔레트

**Files:**
- Create: `components/command/command-palette.tsx`
- Create: `lib/keyboard-shortcuts.ts`
- Modify: `app/layout.tsx`

**Step 1: 명령 팔레트 통합 컴포넌트**

```typescript
// components/command/command-palette.tsx
"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  FileText,
  Home,
  PlusCircle,
  Search,
  Calendar,
  Network,
  Settings,
  BookOpen,
  LayoutTemplate,
  StickyNote,
} from "lucide-react"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { useDebouncedSearch } from "@/hooks/use-search"

const NAVIGATION_COMMANDS = [
  { id: "home", label: "대시보드", icon: Home, href: "/" },
  { id: "concepts", label: "개념 목록", icon: FileText, href: "/concepts" },
  { id: "graph", label: "지식 그래프", icon: Network, href: "/graph" },
  { id: "daily", label: "일간 노트", icon: Calendar, href: "/daily" },
  { id: "review", label: "복습", icon: BookOpen, href: "/review" },
  { id: "templates", label: "템플릿", icon: LayoutTemplate, href: "/templates" },
  { id: "settings", label: "설정", icon: Settings, href: "/settings" },
]

const ACTION_COMMANDS = [
  { id: "new-concept", label: "새 개념 만들기", icon: PlusCircle, href: "/concepts/new" },
  { id: "new-daily", label: "오늘의 노트", icon: StickyNote, action: "today" },
]

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const { query, setQuery, data, isLoading } = useDebouncedSearch()

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      // Cmd+K or Ctrl+K: 명령 팔레트
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((open) => !open)
      }
      // Cmd+/ or Ctrl+/: 단축키 도움말
      if (e.key === "/" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        // TODO: 단축키 도움말 모달
      }
    }
    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  // 전역 단축키
  useEffect(() => {
    const handleGlobalShortcuts = (e: KeyboardEvent) => {
      // 입력 필드에서는 무시
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return
      }

      // g + h: 홈
      // g + c: 개념
      // g + g: 그래프
      // g + d: 일간 노트
      // n: 새 개념
    }
    document.addEventListener("keydown", handleGlobalShortcuts)
    return () => document.removeEventListener("keydown", handleGlobalShortcuts)
  }, [])

  const handleSelect = (command: typeof NAVIGATION_COMMANDS[0] | typeof ACTION_COMMANDS[0]) => {
    setOpen(false)
    setQuery("")

    if ("action" in command && command.action === "today") {
      const today = new Date().toISOString().split("T")[0]
      router.push(`/daily?date=${today}`)
    } else if ("href" in command) {
      router.push(command.href)
    }
  }

  const handleConceptSelect = (id: string) => {
    setOpen(false)
    setQuery("")
    router.push(`/concepts/${id}`)
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput
        placeholder="검색 또는 명령 입력..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>결과가 없습니다.</CommandEmpty>

        {/* 검색 결과 */}
        {data?.results && data.results.length > 0 && (
          <>
            <CommandGroup heading="검색 결과">
              {data.results.slice(0, 5).map((result) => (
                <CommandItem
                  key={result.id}
                  onSelect={() => handleConceptSelect(result.id)}
                >
                  <Search className="mr-2 h-4 w-4" />
                  <span>{result.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {/* 액션 */}
        <CommandGroup heading="액션">
          {ACTION_COMMANDS.map((cmd) => (
            <CommandItem key={cmd.id} onSelect={() => handleSelect(cmd)}>
              <cmd.icon className="mr-2 h-4 w-4" />
              <span>{cmd.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        {/* 네비게이션 */}
        <CommandGroup heading="이동">
          {NAVIGATION_COMMANDS.map((cmd) => (
            <CommandItem key={cmd.id} onSelect={() => handleSelect(cmd)}>
              <cmd.icon className="mr-2 h-4 w-4" />
              <span>{cmd.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
```

**Step 2: layout.tsx에 CommandPalette 추가**

**Step 3: 커밋**

```bash
git add .
git commit -m "feat: add command palette with Cmd+K shortcut

- Unified search and navigation in command palette
- Action commands for quick creation
- Navigation commands for all pages"
```

---

### Task 4: 내보내기/가져오기 (Markdown/JSON)

**Files:**
- Create: `app/api/export/route.ts`
- Create: `app/api/import/route.ts`
- Create: `components/settings/export-import.tsx`
- Modify: `app/settings/page.tsx`

**Step 1: 내보내기 API**

```typescript
// app/api/export/route.ts
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const format = request.nextUrl.searchParams.get("format") || "json"

    const concepts = await prisma.concept.findMany({
      include: {
        tags: { include: { tag: true } },
        relationsFrom: true,
        relationsTo: true,
      },
    })

    const dailyNotes = await prisma.dailyNote.findMany()
    const tags = await prisma.tag.findMany()

    const exportData = {
      version: "1.0",
      exportedAt: new Date().toISOString(),
      concepts: concepts.map((c) => ({
        ...c,
        tags: c.tags.map((t) => t.tag.name),
      })),
      dailyNotes,
      tags,
    }

    if (format === "markdown") {
      // Markdown 형식으로 변환
      let markdown = `# 복리 성장 시스템 내보내기\n\n`
      markdown += `내보낸 날짜: ${new Date().toLocaleString("ko-KR")}\n\n`
      markdown += `---\n\n`

      markdown += `## 개념 (${concepts.length}개)\n\n`
      for (const concept of concepts) {
        markdown += `### ${concept.title}\n\n`
        markdown += `- 상태: ${concept.status}\n`
        markdown += `- 도메인: ${concept.domain || "없음"}\n`
        if (concept.definitionL5) {
          markdown += `- 5살 정의: ${concept.definitionL5}\n`
        }
        markdown += `\n`
        if (concept.description) {
          markdown += `${concept.description}\n\n`
        }
        markdown += `---\n\n`
      }

      return new Response(markdown, {
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": `attachment; filename="compound-growth-export-${new Date().toISOString().split("T")[0]}.md"`,
        },
      })
    }

    return new Response(JSON.stringify(exportData, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="compound-growth-export-${new Date().toISOString().split("T")[0]}.json"`,
      },
    })
  } catch (error) {
    console.error("Export failed:", error)
    return NextResponse.json({ error: "내보내기에 실패했습니다." }, { status: 500 })
  }
}
```

**Step 2: 가져오기 API**

```typescript
// app/api/import/route.ts
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()

    // 버전 검증
    if (!data.version) {
      return NextResponse.json({ error: "유효하지 않은 형식입니다." }, { status: 400 })
    }

    let importedCount = { concepts: 0, dailyNotes: 0, tags: 0 }

    // 태그 가져오기
    if (data.tags?.length) {
      for (const tag of data.tags) {
        await prisma.tag.upsert({
          where: { name: tag.name },
          create: { name: tag.name, color: tag.color },
          update: { color: tag.color },
        })
        importedCount.tags++
      }
    }

    // 개념 가져오기
    if (data.concepts?.length) {
      for (const concept of data.concepts) {
        const { tags, relationsFrom, relationsTo, ...conceptData } = concept

        await prisma.concept.upsert({
          where: { id: concept.id },
          create: {
            id: concept.id,
            title: concept.title,
            description: concept.description,
            definitionL5: concept.definitionL5,
            type: concept.type || "concept",
            status: concept.status || "seedling",
            domain: concept.domain,
          },
          update: {
            title: concept.title,
            description: concept.description,
            definitionL5: concept.definitionL5,
            type: concept.type,
            status: concept.status,
            domain: concept.domain,
          },
        })
        importedCount.concepts++
      }
    }

    // 일간 노트 가져오기
    if (data.dailyNotes?.length) {
      for (const note of data.dailyNotes) {
        await prisma.dailyNote.upsert({
          where: { date: new Date(note.date) },
          create: {
            date: new Date(note.date),
            curiosity: note.curiosity,
            execution: note.execution,
            feedback: note.feedback,
            insightL5: note.insightL5,
            flywheelProgress: note.flywheelProgress,
          },
          update: {
            curiosity: note.curiosity,
            execution: note.execution,
            feedback: note.feedback,
            insightL5: note.insightL5,
            flywheelProgress: note.flywheelProgress,
          },
        })
        importedCount.dailyNotes++
      }
    }

    return NextResponse.json({
      success: true,
      imported: importedCount,
    })
  } catch (error) {
    console.error("Import failed:", error)
    return NextResponse.json({ error: "가져오기에 실패했습니다." }, { status: 500 })
  }
}
```

**Step 3: 내보내기/가져오기 UI 컴포넌트**

```typescript
// components/settings/export-import.tsx
"use client"

import { useState, useRef } from "react"
import { Download, Upload, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"

export function ExportImport() {
  const [isExporting, setIsExporting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleExport = async (format: "json" | "markdown") => {
    setIsExporting(true)
    try {
      const res = await fetch(`/api/export?format=${format}`)
      if (!res.ok) throw new Error("내보내기 실패")

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `compound-growth-${new Date().toISOString().split("T")[0]}.${format === "markdown" ? "md" : "json"}`
      a.click()
      URL.revokeObjectURL(url)

      toast.success("내보내기 완료!")
    } catch (error) {
      toast.error("내보내기에 실패했습니다.")
    } finally {
      setIsExporting(false)
    }
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsImporting(true)
    try {
      const text = await file.text()
      const data = JSON.parse(text)

      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      if (!res.ok) throw new Error("가져오기 실패")

      const result = await res.json()
      toast.success(
        `가져오기 완료! 개념 ${result.imported.concepts}개, 노트 ${result.imported.dailyNotes}개`
      )

      // 페이지 새로고침으로 데이터 반영
      window.location.reload()
    } catch (error) {
      toast.error("가져오기에 실패했습니다. JSON 형식을 확인해주세요.")
    } finally {
      setIsImporting(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>데이터 내보내기/가져오기</CardTitle>
        <CardDescription>
          모든 개념, 관계, 일간 노트를 백업하거나 복원합니다.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => handleExport("json")}
            disabled={isExporting}
          >
            {isExporting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            JSON 내보내기
          </Button>
          <Button
            variant="outline"
            onClick={() => handleExport("markdown")}
            disabled={isExporting}
          >
            <Download className="mr-2 h-4 w-4" />
            Markdown 내보내기
          </Button>
        </div>

        <div className="border-t pt-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImport}
            className="hidden"
            id="import-file"
          />
          <Button
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
          >
            {isImporting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Upload className="mr-2 h-4 w-4" />
            )}
            JSON 가져오기
          </Button>
          <p className="text-sm text-muted-foreground mt-2">
            이전에 내보낸 JSON 파일을 선택하세요. 기존 데이터는 병합됩니다.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
```

**Step 4: 설정 페이지에 추가**

**Step 5: 커밋**

```bash
git add .
git commit -m "feat: add export/import functionality

- Export to JSON and Markdown formats
- Import from JSON with data merging
- Settings page integration"
```

---

## Phase 2: AI 기능 (Priority 2)

### Task 5: AI 자동 태깅

**Files:**
- Modify: `lib/ai.ts`
- Create: `app/api/ai/auto-tag/route.ts`
- Modify: `components/concepts/ai-assistant.tsx`

**Step 1: AI 태깅 함수 추가**

```typescript
// lib/ai.ts 에 추가
export async function suggestTags(
  title: string,
  description?: string | null,
  existingTags?: string[]
): Promise<string[]> {
  const prompt = `다음 개념에 적합한 태그를 3-5개 추천해주세요.

제목: ${title}
설명: ${description || "없음"}
기존 태그: ${existingTags?.join(", ") || "없음"}

규칙:
1. 한글 태그 사용 (영어 기술 용어는 영어 허용)
2. 2-4글자의 짧은 태그
3. 주제, 분야, 난이도, 상태 등 다양한 관점
4. 기존 태그와 중복 금지

JSON 배열 형식으로만 응답:
["태그1", "태그2", "태그3"]`

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    max_tokens: 100,
  })

  const content = response.choices[0]?.message?.content?.trim() || "[]"
  try {
    return JSON.parse(content)
  } catch {
    return []
  }
}
```

**Step 2: 자동 태깅 API**

```typescript
// app/api/ai/auto-tag/route.ts
import { NextRequest, NextResponse } from "next/server"
import { suggestTags } from "@/lib/ai"
import { prisma } from "@/lib/prisma"

export async function POST(request: NextRequest) {
  try {
    const { conceptId } = await request.json()

    const concept = await prisma.concept.findUnique({
      where: { id: conceptId },
      include: { tags: { include: { tag: true } } },
    })

    if (!concept) {
      return NextResponse.json({ error: "개념을 찾을 수 없습니다." }, { status: 404 })
    }

    const existingTags = concept.tags.map((t) => t.tag.name)
    const suggestedTags = await suggestTags(
      concept.title,
      concept.description,
      existingTags
    )

    return NextResponse.json({ tags: suggestedTags })
  } catch (error) {
    console.error("Auto-tag failed:", error)
    return NextResponse.json({ error: "태그 추천에 실패했습니다." }, { status: 500 })
  }
}
```

**Step 3: AI Assistant에 태그 추천 버튼 추가**

**Step 4: 커밋**

```bash
git add .
git commit -m "feat: add AI auto-tagging for concepts

- Add suggestTags function to AI utils
- Create auto-tag API endpoint
- Integrate with AI Assistant component"
```

---

### Task 6: FSRS 알고리즘 구현

**Files:**
- Create: `lib/fsrs.ts`
- Modify: `app/api/review/record/route.ts`
- Modify: `lib/concept-maturity.ts`

**Step 1: FSRS 알고리즘 구현**

```typescript
// lib/fsrs.ts
/**
 * FSRS (Free Spaced Repetition Scheduler) 알고리즘 구현
 * 참고: https://github.com/open-spaced-repetition/fsrs4anki
 */

interface FSRSParams {
  w: number[] // 19개의 가중치 파라미터
}

interface Card {
  stability: number      // 안정성 (기억 유지 시간)
  difficulty: number     // 난이도 (0-10)
  elapsedDays: number   // 마지막 복습 이후 경과일
  scheduledDays: number // 예정 간격
  reps: number          // 복습 횟수
  lapses: number        // 망각 횟수
  state: 0 | 1 | 2 | 3  // 0: New, 1: Learning, 2: Review, 3: Relearning
  lastReview?: Date
}

interface ReviewLog {
  rating: 1 | 2 | 3 | 4  // Again, Hard, Good, Easy
  review: Date
}

// FSRS 기본 파라미터 (최적화된 기본값)
const DEFAULT_W: number[] = [
  0.4, 0.6, 2.4, 5.8, 4.93, 0.94, 0.86, 0.01, 1.49, 0.14,
  0.94, 2.18, 0.05, 0.34, 1.26, 0.29, 2.61, 0.0, 0.0
]

export class FSRS {
  private w: number[]
  private requestRetention: number = 0.9 // 목표 유지율 90%

  constructor(params?: Partial<FSRSParams>) {
    this.w = params?.w || DEFAULT_W
  }

  // 초기 안정성 계산
  private initStability(rating: 1 | 2 | 3 | 4): number {
    return Math.max(this.w[rating - 1], 0.1)
  }

  // 초기 난이도 계산
  private initDifficulty(rating: 1 | 2 | 3 | 4): number {
    return Math.min(Math.max(this.w[4] - (rating - 3) * this.w[5], 1), 10)
  }

  // 난이도 업데이트
  private nextDifficulty(d: number, rating: 1 | 2 | 3 | 4): number {
    const newD = d - this.w[6] * (rating - 3)
    return Math.min(Math.max(this.w[7] * (this.w[4] - d) + newD, 1), 10)
  }

  // 유지율 계산
  private forgettingCurve(elapsedDays: number, stability: number): number {
    return Math.pow(1 + elapsedDays / (9 * stability), -1)
  }

  // 다음 간격 계산
  private nextInterval(stability: number): number {
    return Math.round(
      (stability / Math.pow(this.requestRetention, 1 / this.w[17]) - 1) * 9
    )
  }

  // 안정성 업데이트 (성공적인 복습 후)
  private nextRecallStability(
    d: number,
    s: number,
    r: number,
    rating: 1 | 2 | 3 | 4
  ): number {
    const hardPenalty = rating === 2 ? this.w[15] : 1
    const easyBonus = rating === 4 ? this.w[16] : 1

    return (
      s *
      (1 +
        Math.exp(this.w[8]) *
          (11 - d) *
          Math.pow(s, -this.w[9]) *
          (Math.exp((1 - r) * this.w[10]) - 1) *
          hardPenalty *
          easyBonus)
    )
  }

  // 안정성 업데이트 (망각 후)
  private nextForgetStability(d: number, s: number, r: number): number {
    return (
      this.w[11] *
      Math.pow(d, -this.w[12]) *
      (Math.pow(s + 1, this.w[13]) - 1) *
      Math.exp((1 - r) * this.w[14])
    )
  }

  // 새 카드 생성
  createCard(): Card {
    return {
      stability: 0,
      difficulty: 0,
      elapsedDays: 0,
      scheduledDays: 0,
      reps: 0,
      lapses: 0,
      state: 0,
    }
  }

  // 복습 처리
  review(card: Card, rating: 1 | 2 | 3 | 4, now: Date = new Date()): Card {
    const newCard = { ...card }
    newCard.reps++
    newCard.lastReview = now

    if (card.state === 0) {
      // 새 카드
      newCard.stability = this.initStability(rating)
      newCard.difficulty = this.initDifficulty(rating)
      newCard.state = rating === 1 ? 1 : 2
    } else {
      // 기존 카드
      const retrievability = this.forgettingCurve(
        card.elapsedDays,
        card.stability
      )

      newCard.difficulty = this.nextDifficulty(card.difficulty, rating)

      if (rating === 1) {
        // Again - 망각
        newCard.lapses++
        newCard.stability = this.nextForgetStability(
          card.difficulty,
          card.stability,
          retrievability
        )
        newCard.state = 3
      } else {
        // Hard, Good, Easy - 성공
        newCard.stability = this.nextRecallStability(
          card.difficulty,
          card.stability,
          retrievability,
          rating
        )
        newCard.state = 2
      }
    }

    // 다음 복습 간격 계산
    if (rating === 1) {
      newCard.scheduledDays = 1
    } else {
      newCard.scheduledDays = Math.max(1, this.nextInterval(newCard.stability))
    }

    return newCard
  }

  // 다음 복습 날짜 계산
  getNextReviewDate(card: Card, now: Date = new Date()): Date {
    const next = new Date(now)
    next.setDate(next.getDate() + card.scheduledDays)
    return next
  }
}

// 싱글톤 인스턴스
export const fsrs = new FSRS()

// SM2 -> FSRS 품질 매핑
export function sm2QualityToFSRSRating(quality: number): 1 | 2 | 3 | 4 {
  if (quality <= 1) return 1      // Again
  if (quality <= 2) return 2      // Hard
  if (quality <= 4) return 3      // Good
  return 4                         // Easy
}
```

**Step 2: 복습 API에 FSRS 통합**

```typescript
// app/api/review/record/route.ts 수정
import { fsrs, sm2QualityToFSRSRating } from "@/lib/fsrs"

// 기존 SM2 로직을 FSRS로 교체하거나 옵션화
```

**Step 3: 커밋**

```bash
git add .
git commit -m "feat: implement FSRS spaced repetition algorithm

- Full FSRS algorithm implementation
- Replace SM2 with FSRS for better retention
- Backward compatible with existing review data"
```

---

## Phase 3: 고급 기능 (Priority 3)

### Task 7: 버전 히스토리

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `app/api/concepts/[id]/history/route.ts`
- Create: `components/concepts/version-history.tsx`

**Step 1: 스키마에 히스토리 모델 추가**

```prisma
// prisma/schema.prisma 에 추가
model ConceptHistory {
  id          String   @id @default(cuid())
  conceptId   String
  version     Int
  title       String
  description String?
  definitionL5 String?
  changedAt   DateTime @default(now())
  changedBy   String?  // 향후 사용자 시스템 연동용

  concept     Concept  @relation(fields: [conceptId], references: [id], onDelete: Cascade)

  @@index([conceptId])
  @@index([changedAt])
}
```

**Step 2: Concept 모델에 히스토리 관계 추가**

**Step 3: 히스토리 저장 로직 (개념 수정 시 자동 저장)**

**Step 4: 히스토리 조회 API**

**Step 5: 버전 히스토리 UI 컴포넌트**

**Step 6: 커밋**

```bash
git add .
git commit -m "feat: add version history for concepts

- ConceptHistory model for tracking changes
- Automatic history on concept update
- History viewing UI with diff display"
```

---

### Task 8: Daily Notes 자동 생성

**Files:**
- Create: `app/api/daily/generate/route.ts`
- Modify: `components/daily/daily-form.tsx`

**Step 1: 당일 노트 템플릿 자동 생성 API**

```typescript
// app/api/daily/generate/route.ts
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function POST(request: NextRequest) {
  try {
    const { date } = await request.json()
    const targetDate = date ? new Date(date) : new Date()
    targetDate.setHours(0, 0, 0, 0)

    // 이미 존재하는지 확인
    const existing = await prisma.dailyNote.findUnique({
      where: { date: targetDate },
    })

    if (existing) {
      return NextResponse.json(existing)
    }

    // 최근 복습 예정 개념들 가져오기
    const dueForReview = await prisma.reviewHistory.findMany({
      where: {
        nextReviewAt: { lte: new Date() },
      },
      include: { concept: true },
      take: 5,
    })

    // 새 노트 생성
    const curiosityTemplate = dueForReview.length > 0
      ? `오늘 복습할 개념:\n${dueForReview.map(r => `- [[${r.concept.title}]]`).join('\n')}`
      : ""

    const note = await prisma.dailyNote.create({
      data: {
        date: targetDate,
        curiosity: curiosityTemplate,
        flywheelProgress: JSON.stringify({
          curiosity: false,
          learning: false,
          building: false,
          sharing: false,
          feedback: false,
          compounding: false,
        }),
      },
    })

    return NextResponse.json(note)
  } catch (error) {
    console.error("Failed to generate daily note:", error)
    return NextResponse.json(
      { error: "노트 생성에 실패했습니다." },
      { status: 500 }
    )
  }
}
```

**Step 2: 일간 노트 페이지에서 자동 생성 호출**

**Step 3: 커밋**

```bash
git add .
git commit -m "feat: auto-generate daily notes with review reminders

- Template generation with due reviews
- Automatic creation on page visit"
```

---

### Task 9: 개념 간 거리 계산

**Files:**
- Create: `lib/graph-distance.ts`
- Create: `app/api/concepts/[id]/related/route.ts`
- Modify: `components/concepts/backlinks.tsx`

**Step 1: 그래프 거리 계산 알고리즘 (BFS)**

```typescript
// lib/graph-distance.ts
interface GraphNode {
  id: string
  neighbors: string[]
}

export function buildGraph(
  relations: Array<{ fromId: string; toId: string }>
): Map<string, GraphNode> {
  const graph = new Map<string, GraphNode>()

  for (const rel of relations) {
    if (!graph.has(rel.fromId)) {
      graph.set(rel.fromId, { id: rel.fromId, neighbors: [] })
    }
    if (!graph.has(rel.toId)) {
      graph.set(rel.toId, { id: rel.toId, neighbors: [] })
    }
    graph.get(rel.fromId)!.neighbors.push(rel.toId)
    graph.get(rel.toId)!.neighbors.push(rel.fromId)
  }

  return graph
}

export function shortestPath(
  graph: Map<string, GraphNode>,
  startId: string,
  endId: string
): number {
  if (startId === endId) return 0
  if (!graph.has(startId) || !graph.has(endId)) return -1

  const visited = new Set<string>()
  const queue: Array<{ id: string; distance: number }> = [
    { id: startId, distance: 0 },
  ]
  visited.add(startId)

  while (queue.length > 0) {
    const { id, distance } = queue.shift()!
    const node = graph.get(id)
    if (!node) continue

    for (const neighborId of node.neighbors) {
      if (neighborId === endId) return distance + 1
      if (!visited.has(neighborId)) {
        visited.add(neighborId)
        queue.push({ id: neighborId, distance: distance + 1 })
      }
    }
  }

  return -1 // 연결되지 않음
}

export function findNearestConcepts(
  graph: Map<string, GraphNode>,
  startId: string,
  maxDistance: number = 3
): Array<{ id: string; distance: number }> {
  if (!graph.has(startId)) return []

  const result: Array<{ id: string; distance: number }> = []
  const visited = new Set<string>()
  const queue: Array<{ id: string; distance: number }> = [
    { id: startId, distance: 0 },
  ]
  visited.add(startId)

  while (queue.length > 0) {
    const { id, distance } = queue.shift()!
    if (distance > maxDistance) break

    if (id !== startId) {
      result.push({ id, distance })
    }

    const node = graph.get(id)
    if (!node) continue

    for (const neighborId of node.neighbors) {
      if (!visited.has(neighborId)) {
        visited.add(neighborId)
        queue.push({ id: neighborId, distance: distance + 1 })
      }
    }
  }

  return result.sort((a, b) => a.distance - b.distance)
}
```

**Step 2: 관련 개념 API**

**Step 3: Backlinks 컴포넌트에 거리 표시 추가**

**Step 4: 커밋**

```bash
git add .
git commit -m "feat: add graph distance calculation between concepts

- BFS-based shortest path algorithm
- Find nearest concepts within N hops
- Display distance in backlinks"
```

---

### Task 10: 웹 클리핑 (URL → 개념)

**Files:**
- Create: `app/api/clip/route.ts`
- Create: `components/concepts/web-clipper.tsx`
- Create: `lib/web-clipper.ts`

**Step 1: 웹 페이지 파싱 라이브러리**

```bash
npm install @mozilla/readability jsdom
```

**Step 2: 웹 클리퍼 유틸리티**

```typescript
// lib/web-clipper.ts
import { Readability } from "@mozilla/readability"
import { JSDOM } from "jsdom"

export interface ClippedContent {
  title: string
  content: string
  excerpt: string
  siteName?: string
  url: string
}

export async function clipUrl(url: string): Promise<ClippedContent> {
  const response = await fetch(url)
  const html = await response.text()

  const dom = new JSDOM(html, { url })
  const reader = new Readability(dom.window.document)
  const article = reader.parse()

  if (!article) {
    throw new Error("콘텐츠를 추출할 수 없습니다.")
  }

  return {
    title: article.title,
    content: article.content,
    excerpt: article.excerpt || article.textContent.substring(0, 200),
    siteName: article.siteName,
    url,
  }
}
```

**Step 3: 클리핑 API**

**Step 4: 웹 클리퍼 다이얼로그 컴포넌트**

**Step 5: 커밋**

```bash
git add .
git commit -m "feat: add web clipping to create concepts from URLs

- Readability-based content extraction
- Create concept from clipped content
- Web clipper dialog in sidebar"
```

---

## Phase 4: 유틸리티 (Priority 4)

### Task 11: 디지털 가든 배포 (Static Export)

**Files:**
- Create: `scripts/export-garden.ts`
- Create: `app/api/garden/export/route.ts`
- Create: `templates/garden/`

**Step 1: 정적 HTML 생성 스크립트**

**Step 2: GitHub Pages 배포 가이드**

**Step 3: 커밋**

```bash
git add .
git commit -m "feat: add digital garden static export

- Export all concepts to static HTML
- Garden template with inter-linking
- GitHub Pages deployment ready"
```

---

### Task 12: 음성 메모 → 텍스트

**Files:**
- Create: `components/voice/voice-recorder.tsx`
- Create: `app/api/voice/transcribe/route.ts`

**Step 1: 음성 녹음 컴포넌트 (Web Audio API)**

```typescript
// components/voice/voice-recorder.tsx
"use client"

import { useState, useRef } from "react"
import { Mic, Square, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface VoiceRecorderProps {
  onTranscript: (text: string) => void
}

export function VoiceRecorder({ onTranscript }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []

      mediaRecorder.ondataavailable = (e) => {
        chunksRef.current.push(e.data)
      }

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: "audio/webm" })
        await transcribe(audioBlob)
        stream.getTracks().forEach((track) => track.stop())
      }

      mediaRecorder.start()
      setIsRecording(true)
    } catch (error) {
      console.error("마이크 접근 실패:", error)
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }

  const transcribe = async (audioBlob: Blob) => {
    setIsTranscribing(true)
    try {
      const formData = new FormData()
      formData.append("audio", audioBlob, "recording.webm")

      const res = await fetch("/api/voice/transcribe", {
        method: "POST",
        body: formData,
      })

      if (!res.ok) throw new Error("변환 실패")

      const { text } = await res.json()
      onTranscript(text)
    } catch (error) {
      console.error("음성 변환 실패:", error)
    } finally {
      setIsTranscribing(false)
    }
  }

  return (
    <div className="flex items-center gap-2">
      {isTranscribing ? (
        <Button variant="ghost" size="icon" disabled>
          <Loader2 className="h-4 w-4 animate-spin" />
        </Button>
      ) : isRecording ? (
        <Button
          variant="destructive"
          size="icon"
          onClick={stopRecording}
        >
          <Square className="h-4 w-4" />
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          onClick={startRecording}
        >
          <Mic className="h-4 w-4" />
        </Button>
      )}
    </div>
  )
}
```

**Step 2: OpenAI Whisper API 연동**

```typescript
// app/api/voice/transcribe/route.ts
import { NextRequest, NextResponse } from "next/server"
import OpenAI from "openai"

const openai = new OpenAI()

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const audio = formData.get("audio") as Blob

    if (!audio) {
      return NextResponse.json({ error: "오디오 파일이 필요합니다." }, { status: 400 })
    }

    const file = new File([audio], "audio.webm", { type: "audio/webm" })

    const transcription = await openai.audio.transcriptions.create({
      file,
      model: "whisper-1",
      language: "ko",
    })

    return NextResponse.json({ text: transcription.text })
  } catch (error) {
    console.error("Transcription failed:", error)
    return NextResponse.json({ error: "음성 변환에 실패했습니다." }, { status: 500 })
  }
}
```

**Step 3: 일간 노트 폼에 음성 녹음 버튼 추가**

**Step 4: 커밋**

```bash
git add .
git commit -m "feat: add voice memo transcription with Whisper

- Web Audio API recording component
- OpenAI Whisper transcription
- Integrate with daily notes"
```

---

### Task 13: Anki Connect 연동

**Files:**
- Create: `lib/anki-connect.ts`
- Create: `app/api/anki/sync/route.ts`
- Create: `components/settings/anki-settings.tsx`

**Step 1: Anki Connect API 클라이언트**

```typescript
// lib/anki-connect.ts
const ANKI_CONNECT_URL = "http://127.0.0.1:8765"

interface AnkiConnectRequest {
  action: string
  version: number
  params?: Record<string, any>
}

export async function ankiConnect<T>(
  action: string,
  params?: Record<string, any>
): Promise<T> {
  const request: AnkiConnectRequest = {
    action,
    version: 6,
    params,
  }

  const response = await fetch(ANKI_CONNECT_URL, {
    method: "POST",
    body: JSON.stringify(request),
  })

  const result = await response.json()

  if (result.error) {
    throw new Error(result.error)
  }

  return result.result
}

export async function testConnection(): Promise<boolean> {
  try {
    const version = await ankiConnect<number>("version")
    return version >= 6
  } catch {
    return false
  }
}

export async function createDeck(deckName: string): Promise<number> {
  return ankiConnect<number>("createDeck", { deck: deckName })
}

export async function addNote(
  deckName: string,
  front: string,
  back: string,
  tags: string[] = []
): Promise<number> {
  return ankiConnect<number>("addNote", {
    note: {
      deckName,
      modelName: "Basic",
      fields: { Front: front, Back: back },
      tags,
    },
  })
}

export async function syncConcepts(
  concepts: Array<{
    title: string
    definitionL5?: string
    description?: string
    domain?: string
  }>
): Promise<{ added: number; failed: number }> {
  const deckName = "복리성장::개념"
  await createDeck(deckName)

  let added = 0
  let failed = 0

  for (const concept of concepts) {
    try {
      const front = concept.title
      const back = concept.definitionL5 || concept.description || ""
      const tags = concept.domain ? [concept.domain] : []

      await addNote(deckName, front, back, tags)
      added++
    } catch {
      failed++
    }
  }

  return { added, failed }
}
```

**Step 2: Anki 동기화 API**

**Step 3: 설정 페이지에 Anki 연결 UI**

**Step 4: 커밋**

```bash
git add .
git commit -m "feat: add Anki Connect integration

- Anki Connect API client
- Sync concepts to Anki deck
- Settings page Anki configuration"
```

---

### Task 14: 협업 모드 기초 (향후 확장용)

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `lib/collaboration.ts`

**Step 1: 사용자/워크스페이스 스키마 추가 (기초)**

```prisma
// prisma/schema.prisma 에 추가 (향후 인증 연동 시 활성화)
// model User {
//   id        String   @id @default(cuid())
//   email     String   @unique
//   name      String?
//   createdAt DateTime @default(now())
// }

// model Workspace {
//   id        String   @id @default(cuid())
//   name      String
//   ownerId   String
//   createdAt DateTime @default(now())
// }
```

**Step 2: 협업 유틸리티 (향후 확장용)**

**Step 3: 커밋**

```bash
git add .
git commit -m "feat: add collaboration foundation (schema only)

- User and Workspace models (commented)
- Collaboration utilities prepared"
```

---

### Task 15: 최종 통합 테스트 및 문서화

**Files:**
- Update: `README.md`
- Create: `docs/features.md`

**Step 1: 모든 기능 통합 테스트**

```bash
npm run build
npm run lint
```

**Step 2: 기능 문서 업데이트**

**Step 3: 최종 커밋**

```bash
git add .
git commit -m "docs: update documentation for all new features

- Feature documentation
- README updates
- Final integration verification"
```

---

## 실행 순서 요약

| Phase | Task | 예상 복잡도 | 핵심 의존성 |
|-------|------|------------|------------|
| 1 | 전체 텍스트 검색 | 높음 | FTS5 SQL |
| 1 | 다크 모드 | 낮음 | next-themes |
| 1 | 명령 팔레트 | 중간 | cmdk |
| 1 | 내보내기/가져오기 | 중간 | - |
| 2 | AI 자동 태깅 | 중간 | OpenAI |
| 2 | FSRS 알고리즘 | 높음 | - |
| 3 | 버전 히스토리 | 중간 | Prisma |
| 3 | Daily 자동 생성 | 낮음 | - |
| 3 | 개념 거리 계산 | 중간 | - |
| 3 | 웹 클리핑 | 중간 | Readability |
| 4 | 디지털 가든 | 높음 | - |
| 4 | 음성 메모 | 중간 | Whisper |
| 4 | Anki 연동 | 중간 | AnkiConnect |
| 4 | 협업 기초 | 낮음 | - |
| 4 | 문서화 | 낮음 | - |

---

**Plan complete and saved to `docs/plans/2026-02-01-pkm-advanced-features.md`.**

두 가지 실행 옵션:

**1. Subagent-Driven (이 세션)** - 태스크별로 서브에이전트 호출, 중간 리뷰

**2. Parallel Session (별도 세션)** - 새 세션에서 executing-plans로 배치 실행

어떤 방식으로 진행할까요?
