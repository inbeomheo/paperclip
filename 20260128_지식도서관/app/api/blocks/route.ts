import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// GET: 개념의 블록 목록 조회
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const conceptId = searchParams.get("conceptId")

  if (!conceptId) {
    return NextResponse.json({ error: "conceptId가 필요합니다." }, { status: 400 })
  }

  const blocks = await prisma.block.findMany({
    where: { conceptId },
    orderBy: { order: "asc" },
    include: {
      children: {
        orderBy: { order: "asc" },
      },
      references: {
        include: {
          target: {
            include: {
              concept: { select: { id: true, title: true } },
            },
          },
        },
      },
      referencedBy: {
        include: {
          source: {
            include: {
              concept: { select: { id: true, title: true } },
            },
          },
        },
      },
    },
  })

  return NextResponse.json(blocks)
}

// POST: 블록 생성
export async function POST(request: NextRequest) {
  const body = await request.json()
  const { conceptId, content, parentId, order } = body

  if (!conceptId || content === undefined) {
    return NextResponse.json(
      { error: "conceptId와 content가 필요합니다." },
      { status: 400 }
    )
  }

  // order가 없으면 마지막 순서 + 1
  let blockOrder = order
  if (blockOrder === undefined) {
    const lastBlock = await prisma.block.findFirst({
      where: { conceptId, parentId: parentId || null },
      orderBy: { order: "desc" },
    })
    blockOrder = (lastBlock?.order ?? -1) + 1
  }

  const block = await prisma.block.create({
    data: {
      conceptId,
      content,
      parentId,
      order: blockOrder,
    },
  })

  return NextResponse.json(block, { status: 201 })
}
