import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { buildGraph, findNearestConcepts, groupByDistance } from "@/lib/graph-distance"

interface Params {
  params: { id: string }
}

export const dynamic = "force-dynamic"

// GET /api/concepts/[id]/related - 관련 개념 조회 (거리 기반)
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { searchParams } = new URL(request.url)
    const maxDistance = parseInt(searchParams.get("maxDistance") || "3", 10)

    // 개념 존재 확인
    const concept = await prisma.concept.findUnique({
      where: { id: params.id },
    })

    if (!concept) {
      return NextResponse.json(
        { error: "개념을 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    // 모든 관계 조회
    const relations = await prisma.relation.findMany({
      select: {
        fromId: true,
        toId: true,
      },
    })

    // 그래프 구축
    const graph = buildGraph(relations)

    // 가까운 개념 찾기
    const nearestConcepts = findNearestConcepts(graph, params.id, maxDistance)

    // 거리별 그룹화
    const grouped = groupByDistance(nearestConcepts)

    // 개념 상세 정보 조회
    const conceptIds = nearestConcepts.map((c) => c.id)

    if (conceptIds.length === 0) {
      return NextResponse.json({
        conceptId: params.id,
        maxDistance,
        totalCount: 0,
        byDistance: {},
        concepts: [],
      })
    }

    const relatedConcepts = await prisma.concept.findMany({
      where: {
        id: { in: conceptIds },
      },
      select: {
        id: true,
        title: true,
        status: true,
        type: true,
        domain: true,
        definitionL5: true,
      },
    })

    // 개념 맵 생성
    const conceptMap = new Map(relatedConcepts.map((c) => [c.id, c]))

    // 거리 정보와 함께 개념 반환
    const conceptsWithDistance = nearestConcepts.map(({ id, distance }) => ({
      ...conceptMap.get(id),
      distance,
    }))

    // 거리별 그룹화된 결과
    const byDistance: Record<number, typeof relatedConcepts> = {}
    grouped.forEach((ids: string[], distance: number) => {
      byDistance[distance] = ids
        .map((conceptId: string) => conceptMap.get(conceptId))
        .filter((c): c is NonNullable<typeof c> => c !== undefined)
    })

    return NextResponse.json({
      conceptId: params.id,
      maxDistance,
      totalCount: nearestConcepts.length,
      byDistance,
      concepts: conceptsWithDistance,
    })
  } catch (error) {
    console.error("Failed to fetch related concepts:", error)
    return NextResponse.json(
      { error: "관련 개념을 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}
