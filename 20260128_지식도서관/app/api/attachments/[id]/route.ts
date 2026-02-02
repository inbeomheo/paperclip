import { NextRequest, NextResponse } from "next/server"
import { unlink } from "fs/promises"
import { join } from "path"
import { prisma } from "@/lib/prisma"

interface Params {
  params: Promise<{ id: string }>
}

// DELETE /api/attachments/[id] - 파일 삭제
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params

    const attachment = await prisma.attachment.findUnique({
      where: { id },
    })

    if (!attachment) {
      return NextResponse.json(
        { error: "첨부파일을 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    // 파일 삭제
    const filepath = join(process.cwd(), "public", attachment.path)
    try {
      await unlink(filepath)
    } catch {
      // 파일이 없어도 DB 레코드는 삭제
    }

    // DB에서 삭제
    await prisma.attachment.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("File delete error:", error)
    return NextResponse.json(
      { error: "파일 삭제에 실패했습니다." },
      { status: 500 }
    )
  }
}
