import { NextRequest, NextResponse } from "next/server"
import { writeFile, mkdir } from "fs/promises"
import { join } from "path"
import { prisma } from "@/lib/prisma"

// 허용된 파일 타입
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
]

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

// POST /api/attachments - 파일 업로드
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get("file") as File | null
    const conceptId = formData.get("conceptId") as string | null

    if (!file) {
      return NextResponse.json({ error: "파일이 없습니다." }, { status: 400 })
    }

    if (!conceptId) {
      return NextResponse.json(
        { error: "개념 ID가 필요합니다." },
        { status: 400 }
      )
    }

    // 파일 타입 검증
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "지원하지 않는 파일 형식입니다. (이미지, PDF만 가능)" },
        { status: 400 }
      )
    }

    // 파일 크기 검증
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "파일 크기는 10MB 이하여야 합니다." },
        { status: 400 }
      )
    }

    // 개념 존재 확인
    const concept = await prisma.concept.findUnique({
      where: { id: conceptId },
    })

    if (!concept) {
      return NextResponse.json(
        { error: "개념을 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    // 파일명 생성 (timestamp + 랜덤 + 확장자)
    const ext = file.name.split(".").pop()
    const filename = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${ext}`
    const uploadDir = join(process.cwd(), "public", "uploads")
    const filepath = join(uploadDir, filename)

    // 디렉토리 생성 (없으면)
    await mkdir(uploadDir, { recursive: true })

    // 파일 저장
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(filepath, buffer)

    // DB에 저장
    const attachment = await prisma.attachment.create({
      data: {
        conceptId,
        filename,
        originalName: file.name,
        mimeType: file.type,
        size: file.size,
        path: `/uploads/${filename}`,
      },
    })

    return NextResponse.json(attachment, { status: 201 })
  } catch (error) {
    console.error("File upload error:", error)
    return NextResponse.json(
      { error: "파일 업로드에 실패했습니다." },
      { status: 500 }
    )
  }
}
