import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { calculateWeakness } from "@/lib/weakness-calculator"

export const dynamic = "force-dynamic"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const concept = await prisma.concept.findUnique({
      where: { id },
      include: {
        reviewHistory: { orderBy: { reviewedAt: "desc" } },
      },
    })

    if (!concept) {
      return NextResponse.json(
        { error: "개념을 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    const reviews = concept.reviewHistory.map((r) => ({
      rating: r.rating,
      quality: r.quality,
      interval: r.interval,
      reviewedAt: r.reviewedAt,
    }))

    const lapses = concept.reviewHistory[0]?.lapses || 0
    const weakness = calculateWeakness(reviews, lapses)

    return NextResponse.json({
      conceptId: id,
      ...weakness,
    })
  } catch (error) {
    console.error("Concept weakness failed:", error)
    return NextResponse.json(
      { error: "취약도 조회에 실패했습니다." },
      { status: 500 }
    )
  }
}
