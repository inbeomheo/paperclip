import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

interface Params {
  params: { id: string }
}

// DELETE /api/relations/[id] - 관계 삭제
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    await prisma.relation.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to delete relation:", error)
    return NextResponse.json(
      { error: "관계 삭제에 실패했습니다." },
      { status: 500 }
    )
  }
}
