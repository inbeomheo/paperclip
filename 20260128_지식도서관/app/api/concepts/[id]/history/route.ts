import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

interface Params {
  params: { id: string }
}

// GET /api/concepts/[id]/history - 히스토리 조회
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const history = await prisma.conceptHistory.findMany({
      where: { conceptId: params.id },
      orderBy: { version: "desc" },
    })

    return NextResponse.json(history)
  } catch (error) {
    console.error("Failed to fetch concept history:", error)
    return NextResponse.json(
      { error: "히스토리를 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}

// POST /api/concepts/[id]/history - 이전 버전으로 복원
export async function POST(request: NextRequest, { params }: Params) {
  try {
    const body = await request.json()
    const { version } = body

    if (!version) {
      return NextResponse.json(
        { error: "복원할 버전을 지정해주세요." },
        { status: 400 }
      )
    }

    // 복원할 버전 조회
    const targetHistory = await prisma.conceptHistory.findFirst({
      where: {
        conceptId: params.id,
        version: version,
      },
    })

    if (!targetHistory) {
      return NextResponse.json(
        { error: "해당 버전을 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    // 마지막 버전 번호 조회
    const lastHistory = await prisma.conceptHistory.findFirst({
      where: { conceptId: params.id },
      orderBy: { version: "desc" },
    })
    const nextVersion = (lastHistory?.version || 0) + 1

    // 개념 복원
    const concept = await prisma.concept.update({
      where: { id: params.id },
      data: {
        title: targetHistory.title,
        description: targetHistory.description,
        definitionL5: targetHistory.definitionL5,
        status: targetHistory.status || "seedling",
        type: targetHistory.type || "concept",
        domain: targetHistory.domain,
      },
    })

    // 복원 히스토리 기록
    await prisma.conceptHistory.create({
      data: {
        conceptId: params.id,
        version: nextVersion,
        title: concept.title,
        description: concept.description,
        definitionL5: concept.definitionL5,
        status: concept.status,
        type: concept.type,
        domain: concept.domain,
        changeType: "update",
      },
    })

    return NextResponse.json({
      success: true,
      concept,
      restoredFromVersion: version,
      newVersion: nextVersion,
    })
  } catch (error) {
    console.error("Failed to restore concept:", error)
    return NextResponse.json(
      { error: "버전 복원에 실패했습니다." },
      { status: 500 }
    )
  }
}
