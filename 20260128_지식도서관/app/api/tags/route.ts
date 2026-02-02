import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

// GET /api/tags - 태그 목록 조회
export async function GET() {
  try {
    const tags = await prisma.tag.findMany({
      include: {
        _count: {
          select: { concepts: true },
        },
      },
      orderBy: { name: "asc" },
    })

    return NextResponse.json(tags)
  } catch (error) {
    console.error("Failed to fetch tags:", error)
    return NextResponse.json(
      { error: "태그 목록을 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}

// POST /api/tags - 태그 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    if (!body.name?.trim()) {
      return NextResponse.json(
        { error: "태그 이름은 필수입니다." },
        { status: 400 }
      )
    }

    const tag = await prisma.tag.create({
      data: {
        name: body.name.trim(),
        color: body.color || "#6366f1",
      },
    })

    return NextResponse.json(tag, { status: 201 })
  } catch (error: any) {
    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "이미 존재하는 태그입니다." },
        { status: 409 }
      )
    }
    console.error("Failed to create tag:", error)
    return NextResponse.json(
      { error: "태그 생성에 실패했습니다." },
      { status: 500 }
    )
  }
}
