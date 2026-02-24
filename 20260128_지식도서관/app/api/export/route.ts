import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { CONCEPT_STATUS, RELATION_TYPES } from "@/lib/constants"
import type { ConceptStatus, RelationType } from "@/types"

export const dynamic = "force-dynamic"

// 날짜 포맷 함수
function formatDate(date: Date | string): string {
  const d = new Date(date)
  return d.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

// Markdown 내보내기 생성 함수
function generateMarkdown(
  concepts: Array<{
    id: string
    title: string
    description: string | null
    definitionL5: string | null
    type: string
    status: string
    domain: string | null
    createdAt: Date
    updatedAt: Date
    tags: Array<{ tag: { name: string; color: string } }>
  }>,
  relations: Array<{
    id: string
    fromId: string
    toId: string
    relationType: string
    label: string | null
  }>,
  dailyNotes: Array<{
    id: string
    date: Date
    curiosity: string | null
    execution: string | null
    feedback: string | null
    insightL5: string | null
    flywheelProgress: string | null
  }>,
  tags: Array<{
    id: string
    name: string
    color: string
  }>
): string {
  const lines: string[] = []

  // 헤더
  lines.push("# 복리 성장 시스템 내보내기")
  lines.push("")
  lines.push(`내보낸 날짜: ${formatDate(new Date())}`)
  lines.push("")
  lines.push("---")
  lines.push("")

  // 태그 섹션
  if (tags.length > 0) {
    lines.push(`## 태그 (${tags.length}개)`)
    lines.push("")
    tags.forEach((tag) => {
      lines.push(`- **${tag.name}** (${tag.color})`)
    })
    lines.push("")
    lines.push("---")
    lines.push("")
  }

  // 개념 섹션
  if (concepts.length > 0) {
    lines.push(`## 개념 (${concepts.length}개)`)
    lines.push("")

    // 개념 ID -> 제목 맵 생성 (관계 표시용)
    const conceptTitleMap = new Map<string, string>()
    concepts.forEach((c) => conceptTitleMap.set(c.id, c.title))

    concepts.forEach((concept) => {
      lines.push(`### ${concept.title}`)
      lines.push("")

      const statusInfo = CONCEPT_STATUS[concept.status as ConceptStatus]
      lines.push(`- **상태**: ${statusInfo?.label || concept.status}`)
      lines.push(`- **유형**: ${concept.type === "concept" ? "개념" : "패턴"}`)

      if (concept.domain) {
        lines.push(`- **도메인**: ${concept.domain}`)
      }

      if (concept.tags.length > 0) {
        const tagNames = concept.tags.map((t) => t.tag.name).join(", ")
        lines.push(`- **태그**: ${tagNames}`)
      }

      if (concept.definitionL5) {
        lines.push(`- **5살 정의**: ${concept.definitionL5}`)
      }

      lines.push("")

      if (concept.description) {
        lines.push(concept.description)
        lines.push("")
      }

      // 이 개념의 관계 표시
      const relatedFrom = relations.filter((r) => r.fromId === concept.id)
      const relatedTo = relations.filter((r) => r.toId === concept.id)

      if (relatedFrom.length > 0 || relatedTo.length > 0) {
        lines.push("**연결:**")
        lines.push("")

        relatedFrom.forEach((rel) => {
          const targetTitle = conceptTitleMap.get(rel.toId) || "알 수 없음"
          const relInfo = RELATION_TYPES[rel.relationType as RelationType]
          const relLabel = relInfo?.label || rel.relationType
          lines.push(`- -> [${targetTitle}] (${relLabel}${rel.label ? `: ${rel.label}` : ""})`)
        })

        relatedTo.forEach((rel) => {
          const sourceTitle = conceptTitleMap.get(rel.fromId) || "알 수 없음"
          const relInfo = RELATION_TYPES[rel.relationType as RelationType]
          const relLabel = relInfo?.label || rel.relationType
          lines.push(`- <- [${sourceTitle}] (${relLabel}${rel.label ? `: ${rel.label}` : ""})`)
        })

        lines.push("")
      }

      lines.push("---")
      lines.push("")
    })
  }

  // 일간 노트 섹션
  if (dailyNotes.length > 0) {
    lines.push(`## 일간 노트 (${dailyNotes.length}개)`)
    lines.push("")

    dailyNotes.forEach((note) => {
      lines.push(`### ${formatDate(note.date)}`)
      lines.push("")

      if (note.curiosity) {
        lines.push(`**호기심:** ${note.curiosity}`)
        lines.push("")
      }

      if (note.execution) {
        lines.push(`**실행:** ${note.execution}`)
        lines.push("")
      }

      if (note.feedback) {
        lines.push(`**피드백:** ${note.feedback}`)
        lines.push("")
      }

      if (note.insightL5) {
        lines.push(`**5살 인사이트:** ${note.insightL5}`)
        lines.push("")
      }

      if (note.flywheelProgress) {
        try {
          const progress = JSON.parse(note.flywheelProgress)
          const completed = []
          if (progress.curiosity) completed.push("호기심")
          if (progress.learning) completed.push("학습")
          if (progress.building) completed.push("구축")
          if (progress.sharing) completed.push("공유")
          if (progress.feedback) completed.push("피드백")
          if (progress.compounding) completed.push("복리")

          if (completed.length > 0) {
            lines.push(`**플라이휠:** ${completed.join(", ")}`)
            lines.push("")
          }
        } catch {
          // JSON 파싱 실패 시 무시
        }
      }

      lines.push("---")
      lines.push("")
    })
  }

  // 통계
  lines.push("## 통계")
  lines.push("")
  lines.push(`- 개념: ${concepts.length}개`)
  lines.push(`- 태그: ${tags.length}개`)
  lines.push(`- 관계: ${relations.length}개`)
  lines.push(`- 일간 노트: ${dailyNotes.length}개`)
  lines.push("")

  return lines.join("\n")
}

// GET /api/export - 모든 데이터 내보내기
// 쿼리 파라미터: format=json|markdown (기본값: json)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const format = searchParams.get("format") || "json"

    // 모든 데이터 조회
    const [concepts, tags, relations, dailyNotes] = await Promise.all([
      prisma.concept.findMany({
        include: {
          tags: {
            include: { tag: true }
          }
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.tag.findMany({
        orderBy: { createdAt: "asc" },
      }),
      prisma.relation.findMany({
        orderBy: { createdAt: "asc" },
      }),
      prisma.dailyNote.findMany({
        orderBy: { date: "asc" },
      }),
    ])

    // Markdown 형식 내보내기
    if (format === "markdown") {
      const markdown = generateMarkdown(concepts, relations, dailyNotes, tags)
      const filename = `compound-growth-export-${new Date().toISOString().split("T")[0]}.md`

      return new NextResponse(markdown, {
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      })
    }

    // JSON 형식 내보내기 (기본)
    const exportData = {
      version: "1.0.0",
      exportedAt: new Date().toISOString(),
      data: {
        concepts: concepts.map((c) => ({
          id: c.id,
          title: c.title,
          description: c.description,
          definitionL5: c.definitionL5,
          type: c.type,
          status: c.status,
          domain: c.domain,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
          tagNames: c.tags.map((t) => t.tag.name),
        })),
        tags: tags.map((t) => ({
          id: t.id,
          name: t.name,
          color: t.color,
          createdAt: t.createdAt,
        })),
        relations: relations.map((r) => ({
          id: r.id,
          fromId: r.fromId,
          toId: r.toId,
          relationType: r.relationType,
          label: r.label,
          createdAt: r.createdAt,
        })),
        dailyNotes: dailyNotes.map((d) => ({
          id: d.id,
          date: d.date,
          curiosity: d.curiosity,
          execution: d.execution,
          feedback: d.feedback,
          insightL5: d.insightL5,
          flywheelProgress: d.flywheelProgress,
          createdAt: d.createdAt,
          updatedAt: d.updatedAt,
        })),
      },
      stats: {
        concepts: concepts.length,
        tags: tags.length,
        relations: relations.length,
        dailyNotes: dailyNotes.length,
      },
    }

    const filename = `compound-growth-backup-${new Date().toISOString().split("T")[0]}.json`

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    })
  } catch (error) {
    console.error("Export failed:", error)
    return NextResponse.json(
      { error: "데이터 내보내기에 실패했습니다." },
      { status: 500 }
    )
  }
}
