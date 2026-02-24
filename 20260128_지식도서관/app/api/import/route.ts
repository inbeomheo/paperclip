import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

interface ImportData {
  version: string
  data: {
    concepts: Array<{
      id: string
      title: string
      description: string | null
      definitionL5: string | null
      type: string
      status: string
      domain: string | null
      createdAt: string
      updatedAt: string
      tagNames?: string[]
    }>
    tags: Array<{
      id: string
      name: string
      color: string
      createdAt: string
    }>
    relations: Array<{
      id: string
      fromId: string
      toId: string
      relationType: string
      label: string | null
      createdAt: string
    }>
    dailyNotes: Array<{
      id: string
      date: string
      curiosity: string | null
      execution: string | null
      feedback: string | null
      insightL5: string | null
      flywheelProgress: string | null
      createdAt: string
      updatedAt: string
    }>
  }
}

// POST /api/import - 데이터 가져오기
export async function POST(request: NextRequest) {
  try {
    const body: ImportData = await request.json()

    // 버전 체크
    if (!body.version || !body.data) {
      return NextResponse.json(
        { error: "유효하지 않은 내보내기 파일입니다." },
        { status: 400 }
      )
    }

    const { concepts, tags, relations, dailyNotes } = body.data

    // 트랜잭션으로 데이터 가져오기
    const result = await prisma.$transaction(async (tx) => {
      const stats = {
        tagsCreated: 0,
        conceptsCreated: 0,
        relationsCreated: 0,
        dailyNotesCreated: 0,
        skipped: 0,
      }

      // 1. 태그 가져오기 (이름 기준 중복 체크)
      const tagMap = new Map<string, string>() // name -> id
      for (const tag of tags || []) {
        const existing = await tx.tag.findUnique({
          where: { name: tag.name },
        })
        if (existing) {
          tagMap.set(tag.name, existing.id)
          stats.skipped++
        } else {
          const created = await tx.tag.create({
            data: {
              name: tag.name,
              color: tag.color,
            },
          })
          tagMap.set(tag.name, created.id)
          stats.tagsCreated++
        }
      }

      // 2. 개념 가져오기 (제목 기준 중복 체크)
      const conceptMap = new Map<string, string>() // oldId -> newId
      for (const concept of concepts || []) {
        const existing = await tx.concept.findFirst({
          where: { title: concept.title },
        })
        if (existing) {
          conceptMap.set(concept.id, existing.id)
          stats.skipped++
        } else {
          const created = await tx.concept.create({
            data: {
              title: concept.title,
              description: concept.description,
              definitionL5: concept.definitionL5,
              type: concept.type,
              status: concept.status,
              domain: concept.domain,
            },
          })
          conceptMap.set(concept.id, created.id)
          stats.conceptsCreated++

          // 태그 연결
          if (concept.tagNames && concept.tagNames.length > 0) {
            for (const tagName of concept.tagNames) {
              const tagId = tagMap.get(tagName)
              if (tagId) {
                await tx.conceptTag.create({
                  data: {
                    conceptId: created.id,
                    tagId,
                  },
                }).catch(() => {
                  // 이미 존재하는 경우 무시
                })
              }
            }
          }
        }
      }

      // 3. 관계 가져오기
      for (const relation of relations || []) {
        const fromId = conceptMap.get(relation.fromId)
        const toId = conceptMap.get(relation.toId)

        if (fromId && toId) {
          const existing = await tx.relation.findFirst({
            where: {
              fromId,
              toId,
              relationType: relation.relationType,
            },
          })
          if (!existing) {
            await tx.relation.create({
              data: {
                fromId,
                toId,
                relationType: relation.relationType,
                label: relation.label,
              },
            })
            stats.relationsCreated++
          } else {
            stats.skipped++
          }
        }
      }

      // 4. 일간 노트 가져오기 (날짜 기준 중복 체크)
      for (const note of dailyNotes || []) {
        const date = new Date(note.date)
        const existing = await tx.dailyNote.findFirst({
          where: { date },
        })
        if (!existing) {
          await tx.dailyNote.create({
            data: {
              date,
              curiosity: note.curiosity,
              execution: note.execution,
              feedback: note.feedback,
              insightL5: note.insightL5,
              flywheelProgress: note.flywheelProgress,
            },
          })
          stats.dailyNotesCreated++
        } else {
          stats.skipped++
        }
      }

      return stats
    })

    return NextResponse.json({
      success: true,
      message: "데이터 가져오기가 완료되었습니다.",
      stats: result,
    })
  } catch (error) {
    console.error("Import failed:", error)
    return NextResponse.json(
      { error: "데이터 가져오기에 실패했습니다." },
      { status: 500 }
    )
  }
}
