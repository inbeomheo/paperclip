import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import type { CreateRelationInput } from "@/types"

export const dynamic = "force-dynamic"

// GET /api/relations - 관계 목록 조회
export async function GET() {
  try {
    const relations = await prisma.relation.findMany({
      include: {
        from: true,
        to: true,
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json(relations)
  } catch (error) {
    console.error("Failed to fetch relations:", error)
    return NextResponse.json(
      { error: "관계 목록을 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}

// POST /api/relations - 관계 생성
export async function POST(request: NextRequest) {
  try {
    const body: CreateRelationInput = await request.json()

    if (!body.fromId || !body.toId || !body.relationType) {
      return NextResponse.json(
        { error: "fromId, toId, relationType은 필수입니다." },
        { status: 400 }
      )
    }

    if (body.fromId === body.toId) {
      return NextResponse.json(
        { error: "같은 개념끼리는 관계를 맺을 수 없습니다." },
        { status: 400 }
      )
    }

    const relation = await prisma.relation.create({
      data: {
        fromId: body.fromId,
        toId: body.toId,
        relationType: body.relationType,
        label: body.label || null,
      },
      include: {
        from: true,
        to: true,
      },
    })

    return NextResponse.json(relation, { status: 201 })
  } catch (error: any) {
    console.error("Failed to create relation:", error)

    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "이미 동일한 관계가 존재합니다." },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: "관계 생성에 실패했습니다." },
      { status: 500 }
    )
  }
}
