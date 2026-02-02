import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

interface RouteParams {
  params: Promise<{ id: string }>
}

// GET /api/tags/[id] - 특정 태그 조회 (연결된 개념 포함)
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const tag = await prisma.tag.findUnique({
      where: { id },
      include: {
        concepts: {
          include: {
            concept: {
              select: {
                id: true,
                title: true,
                status: true,
                domain: true,
                updatedAt: true,
              },
            },
          },
        },
        _count: {
          select: { concepts: true },
        },
      },
    })

    if (!tag) {
      return NextResponse.json(
        { error: "태그를 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    // 개념 목록 평탄화
    const concepts = tag.concepts.map((ct) => ct.concept)

    return NextResponse.json({
      ...tag,
      concepts,
    })
  } catch (error) {
    console.error("Failed to fetch tag:", error)
    return NextResponse.json(
      { error: "태그를 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}

// PUT /api/tags/[id] - 태그 수정
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()

    // 태그 존재 확인
    const existing = await prisma.tag.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { error: "태그를 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    // 이름 변경 시 중복 확인
    if (body.name && body.name.trim() !== existing.name) {
      const duplicate = await prisma.tag.findUnique({
        where: { name: body.name.trim() },
      })
      if (duplicate) {
        return NextResponse.json(
          { error: "이미 존재하는 태그 이름입니다." },
          { status: 409 }
        )
      }
    }

    const tag = await prisma.tag.update({
      where: { id },
      data: {
        ...(body.name && { name: body.name.trim() }),
        ...(body.color && { color: body.color }),
      },
    })

    return NextResponse.json(tag)
  } catch (error) {
    console.error("Failed to update tag:", error)
    return NextResponse.json(
      { error: "태그 수정에 실패했습니다." },
      { status: 500 }
    )
  }
}

// DELETE /api/tags/[id] - 태그 삭제
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    // 태그 존재 확인
    const existing = await prisma.tag.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { error: "태그를 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    // 태그 삭제 (ConceptTag는 cascade로 자동 삭제)
    await prisma.tag.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to delete tag:", error)
    return NextResponse.json(
      { error: "태그 삭제에 실패했습니다." },
      { status: 500 }
    )
  }
}
