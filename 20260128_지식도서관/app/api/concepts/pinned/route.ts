import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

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
