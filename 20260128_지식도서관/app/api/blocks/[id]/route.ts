import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// GET: 단일 블록 조회
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const block = await prisma.block.findUnique({
    where: { id: params.id },
    include: {
      concept: { select: { id: true, title: true } },
      children: { orderBy: { order: "asc" } },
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

  if (!block) {
    return NextResponse.json({ error: "블록을 찾을 수 없습니다." }, { status: 404 })
  }

  return NextResponse.json(block)
}

// PATCH: 블록 수정
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await request.json()
  const { content, order, parentId } = body

  const block = await prisma.block.update({
    where: { id: params.id },
    data: {
      ...(content !== undefined && { content }),
      ...(order !== undefined && { order }),
      ...(parentId !== undefined && { parentId }),
    },
  })

  return NextResponse.json(block)
}

// DELETE: 블록 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  await prisma.block.delete({
    where: { id: params.id },
  })

  return NextResponse.json({ success: true })
}
