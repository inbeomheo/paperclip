import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// PUT /api/concepts/[id]/pin - 핀 토글
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // 현재 상태 확인
    const concept = await prisma.concept.findUnique({
      where: { id },
      select: { isPinned: true },
    })

    if (!concept) {
      return NextResponse.json(
        { error: "Concept not found" },
        { status: 404 }
      )
    }

    // 핀 개수 체크 (최대 5개)
    if (!concept.isPinned) {
      const pinnedCount = await prisma.concept.count({
        where: { isPinned: true },
      })

      if (pinnedCount >= 5) {
        return NextResponse.json(
          { error: "Maximum 5 concepts can be pinned" },
          { status: 400 }
        )
      }
    }

    // 토글
    const updated = await prisma.concept.update({
      where: { id },
      data: {
        isPinned: !concept.isPinned,
        pinnedAt: !concept.isPinned ? new Date() : null,
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error("Error toggling pin:", error)
    return NextResponse.json(
      { error: "Failed to toggle pin" },
      { status: 500 }
    )
  }
}

// GET /api/concepts/pinned - 핀된 개념 목록
export async function GET() {
  try {
    const pinnedConcepts = await prisma.concept.findMany({
      where: { isPinned: true },
      orderBy: { pinnedAt: "desc" },
      take: 5,
      include: {
        tags: {
          include: { tag: true },
        },
      },
    })

    return NextResponse.json(pinnedConcepts)
  } catch (error) {
    console.error("Error fetching pinned concepts:", error)
    return NextResponse.json(
      { error: "Failed to fetch pinned concepts" },
      { status: 500 }
    )
  }
}
