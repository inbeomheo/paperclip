import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

// FTS5 테이블 존재 여부 확인
async function checkFTSExists(): Promise<boolean> {
  try {
    const result = await prisma.$queryRawUnsafe<{ name: string }[]>(
      `SELECT name FROM sqlite_master WHERE type='table' AND name='concept_fts'`
    )
    return result.length > 0
  } catch {
    return false
  }
}

// FTS5 검색 결과 타입
interface FTSConceptResult {
  id: string
  title: string
  description: string | null
  status: string
  domain: string | null
  snippet: string
  rank: number
}

interface FTSDailyResult {
  id: string
  date: string
  snippet: string
  rank: number
}

// FTS5 MATCH 쿼리로 개념 검색
async function searchConceptsFTS(query: string): Promise<FTSConceptResult[]> {
  try {
    // FTS5 검색 쿼리 - snippet 함수로 하이라이트된 결과 반환
    // 한글 검색을 위해 와일드카드 사용
    const searchQuery = query
      .split(/\s+/)
      .filter(Boolean)
      .map((term) => `"${term}"*`)
      .join(" OR ")

    const results = await prisma.$queryRawUnsafe<FTSConceptResult[]>(`
      SELECT
        c.id,
        c.title,
        c.description,
        c.status,
        c.domain,
        snippet(concept_fts, 1, '<mark>', '</mark>', '...', 30) as snippet,
        rank
      FROM concept_fts
      JOIN Concept c ON c.id = concept_fts.id
      WHERE concept_fts MATCH ?
      ORDER BY rank
      LIMIT 10
    `, searchQuery)

    return results
  } catch (error) {
    console.error("FTS concept search error:", error)
    return []
  }
}

// FTS5 MATCH 쿼리로 일간 노트 검색
async function searchDailyNotesFTS(query: string): Promise<FTSDailyResult[]> {
  try {
    const searchQuery = query
      .split(/\s+/)
      .filter(Boolean)
      .map((term) => `"${term}"*`)
      .join(" OR ")

    const results = await prisma.$queryRawUnsafe<FTSDailyResult[]>(`
      SELECT
        d.id,
        d.date,
        snippet(daily_fts, 1, '<mark>', '</mark>', '...', 30) as snippet,
        rank
      FROM daily_fts
      JOIN DailyNote d ON d.id = daily_fts.id
      WHERE daily_fts MATCH ?
      ORDER BY rank
      LIMIT 5
    `, searchQuery)

    return results
  } catch (error) {
    console.error("FTS daily search error:", error)
    return []
  }
}

// LIKE 폴백 검색 (기존 방식)
async function searchConceptsLike(query: string) {
  return prisma.concept.findMany({
    where: {
      OR: [
        { title: { contains: query } },
        { description: { contains: query } },
        { definitionL5: { contains: query } },
      ],
    },
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      domain: true,
    },
    orderBy: { updatedAt: "desc" },
    take: 10,
  })
}

async function searchDailyNotesLike(query: string) {
  return prisma.dailyNote.findMany({
    where: {
      OR: [
        { curiosity: { contains: query } },
        { execution: { contains: query } },
        { feedback: { contains: query } },
        { insightL5: { contains: query } },
      ],
    },
    select: {
      id: true,
      date: true,
      curiosity: true,
      execution: true,
      feedback: true,
      insightL5: true,
    },
    orderBy: { date: "desc" },
    take: 5,
  })
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const query = searchParams.get("q")?.trim()

    if (!query || query.length < 1) {
      return NextResponse.json({
        concepts: [],
        tags: [],
        dailyNotes: [],
        usedFTS: false,
      })
    }

    // FTS5 사용 가능 여부 확인
    const ftsAvailable = await checkFTSExists()

    let concepts: {
      id: string
      title: string
      description: string | null
      status: string
      domain: string | null
      snippet?: string
      matchedField?: string
    }[]

    let dailyNotes: {
      id: string
      date: string | Date
      snippet: string
      matchedField?: string
    }[]

    if (ftsAvailable) {
      // FTS5 검색 사용
      const [ftsConceptResults, ftsDailyResults, tags] = await Promise.all([
        searchConceptsFTS(query),
        searchDailyNotesFTS(query),
        prisma.tag.findMany({
          where: { name: { contains: query } },
          select: {
            id: true,
            name: true,
            color: true,
            _count: { select: { concepts: true } },
          },
          take: 5,
        }),
      ])

      concepts = ftsConceptResults.map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description,
        status: c.status,
        domain: c.domain,
        snippet: c.snippet,
        matchedField: "fts",
      }))

      dailyNotes = ftsDailyResults.map((n) => ({
        id: n.id,
        date: n.date,
        snippet: n.snippet,
        matchedField: "fts",
      }))

      const formattedTags = tags.map((t) => ({
        id: t.id,
        name: t.name,
        color: t.color,
        conceptCount: t._count.concepts,
      }))

      return NextResponse.json({
        concepts,
        tags: formattedTags,
        dailyNotes,
        usedFTS: true,
      })
    }

    // LIKE 폴백 검색
    const [likeConceptResults, likeDailyResults, tags] = await Promise.all([
      searchConceptsLike(query),
      searchDailyNotesLike(query),
      prisma.tag.findMany({
        where: { name: { contains: query } },
        select: {
          id: true,
          name: true,
          color: true,
          _count: { select: { concepts: true } },
        },
        take: 5,
      }),
    ])

    concepts = likeConceptResults.map((c) => ({
      id: c.id,
      title: c.title,
      description: c.description,
      status: c.status,
      domain: c.domain,
      matchedField: c.title.toLowerCase().includes(query.toLowerCase())
        ? "title"
        : "description",
    }))

    dailyNotes = likeDailyResults.map((n) => {
      let matchedField = ""
      let snippet = ""

      if (n.curiosity?.toLowerCase().includes(query.toLowerCase())) {
        matchedField = "호기심"
        snippet = n.curiosity
      } else if (n.execution?.toLowerCase().includes(query.toLowerCase())) {
        matchedField = "실행"
        snippet = n.execution
      } else if (n.feedback?.toLowerCase().includes(query.toLowerCase())) {
        matchedField = "피드백"
        snippet = n.feedback
      } else if (n.insightL5?.toLowerCase().includes(query.toLowerCase())) {
        matchedField = "인사이트"
        snippet = n.insightL5
      }

      // 스니펫 길이 제한
      if (snippet && snippet.length > 100) {
        const queryIndex = snippet.toLowerCase().indexOf(query.toLowerCase())
        const start = Math.max(0, queryIndex - 30)
        const end = Math.min(snippet.length, queryIndex + query.length + 50)
        snippet =
          (start > 0 ? "..." : "") +
          snippet.slice(start, end) +
          (end < snippet.length ? "..." : "")
      }

      return {
        id: n.id,
        date: n.date,
        matchedField,
        snippet: snippet || "",
      }
    })

    const formattedTags = tags.map((t) => ({
      id: t.id,
      name: t.name,
      color: t.color,
      conceptCount: t._count.concepts,
    }))

    return NextResponse.json({
      concepts,
      tags: formattedTags,
      dailyNotes,
      usedFTS: false,
    })
  } catch (error) {
    console.error("Search failed:", error)
    return NextResponse.json(
      { error: "검색에 실패했습니다." },
      { status: 500 }
    )
  }
}
