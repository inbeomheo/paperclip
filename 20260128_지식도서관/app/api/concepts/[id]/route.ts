import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import type { UpdateConceptInput } from "@/types"

interface Params {
  params: { id: string }
}

// GET /api/concepts/[id] - 상세 조회
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const concept = await prisma.concept.findUnique({
      where: { id: params.id },
      include: {
        relationsFrom: {
          include: { to: true },
        },
        relationsTo: {
          include: { from: true },
        },
        tags: {
          include: { tag: true },
        },
        attachments: {
          orderBy: { createdAt: "desc" },
        },
      },
    })

    if (!concept) {
      return NextResponse.json(
        { error: "개념을 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    return NextResponse.json(concept)
  } catch (error) {
    console.error("Failed to fetch concept:", error)
    return NextResponse.json(
      { error: "개념을 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}

// PUT /api/concepts/[id] - 수정
export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const body: UpdateConceptInput = await request.json()

    // 현재 상태 조회 (히스토리 저장용)
    const currentConcept = await prisma.concept.findUnique({
      where: { id: params.id },
    })

    if (!currentConcept) {
      return NextResponse.json(
        { error: "개념을 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    // 마지막 버전 번호 조회
    const lastHistory = await prisma.conceptHistory.findFirst({
      where: { conceptId: params.id },
      orderBy: { version: "desc" },
    })
    const nextVersion = (lastHistory?.version || 0) + 1

    // 개념 업데이트
    const concept = await prisma.concept.update({
      where: { id: params.id },
      data: {
        ...(body.title !== undefined && { title: body.title.trim() }),
        ...(body.description !== undefined && {
          description: body.description?.trim() || null,
        }),
        ...(body.definitionL5 !== undefined && {
          definitionL5: body.definitionL5?.trim() || null,
        }),
        ...(body.type !== undefined && { type: body.type }),
        ...(body.status !== undefined && { status: body.status }),
        ...(body.domain !== undefined && {
          domain: body.domain?.trim() || null,
        }),
      },
    })

    // 변경 히스토리 저장 (업데이트 후 상태 저장)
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

    return NextResponse.json(concept)
  } catch (error) {
    console.error("Failed to update concept:", error)
    return NextResponse.json(
      { error: "개념 수정에 실패했습니다." },
      { status: 500 }
    )
  }
}

// DELETE /api/concepts/[id] - 삭제
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    await prisma.concept.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to delete concept:", error)
    return NextResponse.json(
      { error: "개념 삭제에 실패했습니다." },
      { status: 500 }
    )
  }
}
