import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { generateLearningPath, getTodayRecommendations } from "@/lib/learning-path"

export const dynamic = "force-dynamic"

// GET /api/learning-path?target=conceptId
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const targetId = searchParams.get("target")
    const limit = parseInt(searchParams.get("limit") || "10")

    // 모든 개념 with 관계 및 복습 기록
    const concepts = await prisma.concept.findMany({
      include: {
        relationsFrom: {
          include: { to: true },
        },
        relationsTo: {
          include: { from: true },
        },
        reviewHistory: {
          orderBy: { reviewedAt: "desc" },
          take: 1,
        },
        tags: {
          include: { tag: true },
        },
      },
    })

    // 학습 경로 생성
    const learningPath = targetId
      ? generateLearningPath(concepts as any, targetId)
      : getTodayRecommendations(concepts as any)

    // limit 적용
    const limitedPath = learningPath.slice(0, limit)

    return NextResponse.json({
      path: limitedPath.map((item) => ({
        id: item.concept.id,
        title: item.concept.title,
        status: item.concept.status,
        domain: item.concept.domain,
        reason: item.reason,
        priority: item.priority,
        isPrerequisite: item.isPrerequisite,
        needsReview: item.needsReview,
      })),
      total: learningPath.length,
      targetId,
    })
  } catch (error) {
    console.error("Failed to generate learning path:", error)
    return NextResponse.json(
      { error: "학습 경로 생성에 실패했습니다." },
      { status: 500 }
    )
  }
}
