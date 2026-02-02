import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { suggestTags, isAIConfigured } from "@/lib/ai"

// POST /api/ai/auto-tag - 태그 자동 추천
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { conceptId } = body

    if (!conceptId) {
      return NextResponse.json(
        { error: "개념 ID가 필요합니다." },
        { status: 400 }
      )
    }

    // 개념 조회
    const concept = await prisma.concept.findUnique({
      where: { id: conceptId },
      include: {
        tags: {
          include: { tag: true },
        },
      },
    })

    if (!concept) {
      return NextResponse.json(
        { error: "개념을 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    // 기존 태그 목록 추출
    const existingTags = concept.tags.map((ct) => ct.tag.name)

    // AI 태그 추천
    const suggestedTags = await suggestTags(
      concept.title,
      concept.description,
      existingTags
    )

    return NextResponse.json({
      success: true,
      suggestedTags,
      existingTags,
      aiConfigured: isAIConfigured(),
    })
  } catch (error) {
    console.error("AI auto-tag error:", error)
    return NextResponse.json(
      { error: "태그 추천에 실패했습니다." },
      { status: 500 }
    )
  }
}
