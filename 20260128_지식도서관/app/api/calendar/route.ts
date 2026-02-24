import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// GET: 캘린더 이벤트 조회
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const startDate = searchParams.get("start")
  const endDate = searchParams.get("end")

  const where: any = {}

  if (startDate && endDate) {
    where.startDate = {
      gte: new Date(startDate),
      lte: new Date(endDate),
    }
  } else if (startDate) {
    where.startDate = { gte: new Date(startDate) }
  }

  const events = await prisma.calendarEvent.findMany({
    where,
    orderBy: { startDate: "asc" },
  })

  return NextResponse.json(events)
}

// POST: 캘린더 이벤트 생성
export async function POST(request: NextRequest) {
  const body = await request.json()
  const { title, description, startDate, endDate, allDay, conceptId, color } = body

  if (!title || !startDate) {
    return NextResponse.json(
      { error: "title과 startDate는 필수입니다." },
      { status: 400 }
    )
  }

  const event = await prisma.calendarEvent.create({
    data: {
      title,
      description,
      startDate: new Date(startDate),
      endDate: endDate ? new Date(endDate) : null,
      allDay: allDay ?? false,
      conceptId,
      color: color ?? "#3b82f6",
    },
  })

  return NextResponse.json(event, { status: 201 })
}
