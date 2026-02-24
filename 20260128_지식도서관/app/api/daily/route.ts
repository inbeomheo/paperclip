import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import type { CreateDailyNoteInput, FlywheelProgress } from "@/types"

export const dynamic = "force-dynamic"

// JSON 문자열을 FlywheelProgress로 파싱
function parseFlywheelProgress(data: string | null): FlywheelProgress | null {
  if (!data) return null
  try {
    return JSON.parse(data)
  } catch {
    return null
  }
}

// GET /api/daily - 일간 노트 조회 (date 쿼리)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const dateStr = searchParams.get("date")

    if (dateStr) {
      // 특정 날짜 조회
      const date = new Date(dateStr)
      date.setHours(0, 0, 0, 0)

      const dailyNote = await prisma.dailyNote.findUnique({
        where: { date },
      })

      if (dailyNote) {
        return NextResponse.json({
          ...dailyNote,
          flywheelProgress: parseFlywheelProgress(dailyNote.flywheelProgress),
        })
      }

      return NextResponse.json(null)
    }

    // 목록 조회 (최근 30일)
    const dailyNotes = await prisma.dailyNote.findMany({
      orderBy: { date: "desc" },
      take: 30,
    })

    const parsed = dailyNotes.map((note) => ({
      ...note,
      flywheelProgress: parseFlywheelProgress(note.flywheelProgress),
    }))

    return NextResponse.json(parsed)
  } catch (error) {
    console.error("Failed to fetch daily notes:", error)
    return NextResponse.json(
      { error: "일간 노트를 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}

// POST /api/daily - 일간 노트 생성/수정 (upsert)
export async function POST(request: NextRequest) {
  try {
    const body: CreateDailyNoteInput = await request.json()

    if (!body.date) {
      return NextResponse.json(
        { error: "날짜는 필수입니다." },
        { status: 400 }
      )
    }

    const date = new Date(body.date)
    date.setHours(0, 0, 0, 0)

    const flywheelData = body.flywheelProgress
      ? JSON.stringify(body.flywheelProgress)
      : null

    const dailyNote = await prisma.dailyNote.upsert({
      where: { date },
      update: {
        curiosity: body.curiosity || null,
        execution: body.execution || null,
        feedback: body.feedback || null,
        insightL5: body.insightL5 || null,
        flywheelProgress: flywheelData,
      },
      create: {
        date,
        curiosity: body.curiosity || null,
        execution: body.execution || null,
        feedback: body.feedback || null,
        insightL5: body.insightL5 || null,
        flywheelProgress: flywheelData,
      },
    })

    return NextResponse.json({
      ...dailyNote,
      flywheelProgress: parseFlywheelProgress(dailyNote.flywheelProgress),
    }, { status: 201 })
  } catch (error) {
    console.error("Failed to save daily note:", error)
    return NextResponse.json(
      { error: "일간 노트 저장에 실패했습니다." },
      { status: 500 }
    )
  }
}
