import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// GET: 단일 이벤트 조회
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const event = await prisma.calendarEvent.findUnique({
    where: { id: params.id },
  })

  if (!event) {
    return NextResponse.json({ error: "이벤트를 찾을 수 없습니다." }, { status: 404 })
  }

  return NextResponse.json(event)
}

// PATCH: 이벤트 수정
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await request.json()
  const { title, description, startDate, endDate, allDay, conceptId, color } = body

  const event = await prisma.calendarEvent.update({
    where: { id: params.id },
    data: {
      ...(title && { title }),
      ...(description !== undefined && { description }),
      ...(startDate && { startDate: new Date(startDate) }),
      ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
      ...(allDay !== undefined && { allDay }),
      ...(conceptId !== undefined && { conceptId }),
      ...(color && { color }),
    },
  })

  return NextResponse.json(event)
}

// DELETE: 이벤트 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  await prisma.calendarEvent.delete({
    where: { id: params.id },
  })

  return NextResponse.json({ success: true })
}
