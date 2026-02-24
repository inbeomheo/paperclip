import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { syncConcepts, testConnection } from "@/lib/anki-connect"
import type { Concept } from "@/types"

export const dynamic = "force-dynamic"

interface SyncRequestBody {
  conceptIds?: string[]
  deckName?: string
}

// POST /api/anki/sync - 개념들을 Anki로 동기화
export async function POST(request: NextRequest) {
  try {
    // 먼저 AnkiConnect 연결 확인
    const isConnected = await testConnection()
    if (!isConnected) {
      return NextResponse.json(
        {
          error: "Anki에 연결할 수 없습니다. Anki 데스크탑이 실행 중이고 AnkiConnect 플러그인이 설치되어 있는지 확인하세요.",
          code: "CONNECTION_FAILED",
        },
        { status: 503 }
      )
    }

    const body: SyncRequestBody = await request.json().catch(() => ({}))
    const { conceptIds, deckName = "복리성장::개념" } = body

    // 개념 조회
    const concepts = await prisma.concept.findMany({
      where: conceptIds?.length
        ? { id: { in: conceptIds } }
        : undefined,
      orderBy: { updatedAt: "desc" },
    })

    if (concepts.length === 0) {
      return NextResponse.json(
        { error: "동기화할 개념이 없습니다." },
        { status: 400 }
      )
    }

    // Prisma 결과를 Concept 타입으로 변환
    const conceptsForAnki: Concept[] = concepts.map((c) => ({
      id: c.id,
      title: c.title,
      description: c.description,
      definitionL5: c.definitionL5,
      type: c.type as "concept" | "pattern",
      status: c.status as "seedling" | "growing" | "evergreen",
      domain: c.domain,
      isPinned: c.isPinned,
      pinnedAt: c.pinnedAt,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    }))

    // Anki로 동기화
    const result = await syncConcepts(conceptsForAnki, deckName)

    return NextResponse.json({
      success: true,
      message: `동기화 완료: ${result.added}개 추가, ${result.skipped}개 스킵(중복), ${result.failed}개 실패`,
      stats: result,
      deckName,
    })
  } catch (error) {
    console.error("Anki sync failed:", error)

    // 네트워크 오류 (Anki 미실행)
    if (error instanceof TypeError && error.message.includes("fetch")) {
      return NextResponse.json(
        {
          error: "Anki에 연결할 수 없습니다. Anki 데스크탑이 실행 중인지 확인하세요.",
          code: "CONNECTION_FAILED",
        },
        { status: 503 }
      )
    }

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Anki 동기화에 실패했습니다.",
        code: "SYNC_FAILED",
      },
      { status: 500 }
    )
  }
}
