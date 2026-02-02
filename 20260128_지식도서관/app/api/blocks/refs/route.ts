import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// POST: 블록 참조 생성
export async function POST(request: NextRequest) {
  const body = await request.json()
  const { sourceId, targetId } = body

  if (!sourceId || !targetId) {
    return NextResponse.json(
      { error: "sourceId와 targetId가 필요합니다." },
      { status: 400 }
    )
  }

  // 같은 블록 참조 방지
  if (sourceId === targetId) {
    return NextResponse.json(
      { error: "같은 블록을 참조할 수 없습니다." },
      { status: 400 }
    )
  }

  // 이미 존재하는 참조 확인
  const existing = await prisma.blockRef.findUnique({
    where: { sourceId_targetId: { sourceId, targetId } },
  })

  if (existing) {
    return NextResponse.json(
      { error: "이미 존재하는 참조입니다." },
      { status: 409 }
    )
  }

  const ref = await prisma.blockRef.create({
    data: { sourceId, targetId },
    include: {
      source: { include: { concept: { select: { id: true, title: true } } } },
      target: { include: { concept: { select: { id: true, title: true } } } },
    },
  })

  return NextResponse.json(ref, { status: 201 })
}

// DELETE: 블록 참조 삭제
export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const sourceId = searchParams.get("sourceId")
  const targetId = searchParams.get("targetId")

  if (!sourceId || !targetId) {
    return NextResponse.json(
      { error: "sourceId와 targetId가 필요합니다." },
      { status: 400 }
    )
  }

  await prisma.blockRef.delete({
    where: { sourceId_targetId: { sourceId, targetId } },
  })

  return NextResponse.json({ success: true })
}
