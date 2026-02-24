import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import type { FlywheelProgress } from "@/types"

export const dynamic = "force-dynamic"

// 기본 플라이휠 진행 상태
const DEFAULT_FLYWHEEL: FlywheelProgress = {
  curiosity: false,
  learning: false,
  building: false,
  sharing: false,
  feedback: false,
  compounding: false,
}

// 복습할 개념들을 WikiLink 형식으로 변환
function generateReviewSection(concepts: { title: string }[]): string {
  if (concepts.length === 0) {
    return ""
  }

  const links = concepts.map((c) => `- [[${c.title}]]`).join("\n")
  return `## 오늘 복습할 개념:\n${links}\n\n`
}

// POST /api/daily/generate - 일간 노트 자동 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const dateStr = body.date as string | undefined

    // 날짜 처리 (기본값: 오늘)
    const date = dateStr ? new Date(dateStr) : new Date()
    date.setHours(0, 0, 0, 0)

    // 1. 해당 날짜 노트 이미 있는지 확인
    const existingNote = await prisma.dailyNote.findUnique({
      where: { date },
    })

    if (existingNote) {
      // 이미 존재하면 그대로 반환 (덮어쓰기 금지)
      return NextResponse.json({
        ...existingNote,
        flywheelProgress: existingNote.flywheelProgress
          ? JSON.parse(existingNote.flywheelProgress)
          : null,
        isNew: false,
      })
    }

    // 2. 오늘 기준 복습 예정 개념 조회 (nextReviewAt <= today)
    const today = new Date()
    today.setHours(23, 59, 59, 999) // 오늘 끝까지 포함

    // 복습 예정인 개념들의 최신 ReviewHistory 조회
    const reviewDueConcepts = await prisma.$queryRaw<
      { id: string; title: string }[]
    >`
      SELECT DISTINCT c.id, c.title
      FROM Concept c
      INNER JOIN ReviewHistory rh ON c.id = rh.conceptId
      WHERE rh.nextReviewAt <= ${today}
      AND rh.id = (
        SELECT rh2.id FROM ReviewHistory rh2
        WHERE rh2.conceptId = c.id
        ORDER BY rh2.reviewedAt DESC
        LIMIT 1
      )
      ORDER BY c.title
    `

    // 3. 템플릿 생성
    const reviewSection = generateReviewSection(reviewDueConcepts)
    const curiosityTemplate = `${reviewSection}## 오늘의 호기심\n\n`

    // 4. 새 노트 생성
    const newNote = await prisma.dailyNote.create({
      data: {
        date,
        curiosity: curiosityTemplate.trim() || null,
        execution: null,
        feedback: null,
        insightL5: null,
        flywheelProgress: JSON.stringify(DEFAULT_FLYWHEEL),
      },
    })

    return NextResponse.json(
      {
        ...newNote,
        flywheelProgress: DEFAULT_FLYWHEEL,
        isNew: true,
        reviewConceptsCount: reviewDueConcepts.length,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Failed to generate daily note:", error)
    return NextResponse.json(
      { error: "일간 노트 자동 생성에 실패했습니다." },
      { status: 500 }
    )
  }
}
