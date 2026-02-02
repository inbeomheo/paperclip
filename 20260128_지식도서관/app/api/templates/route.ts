import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

// GET /api/templates - 템플릿 목록
export async function GET() {
  try {
    const templates = await prisma.template.findMany({
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    })
    return NextResponse.json(templates)
  } catch (error) {
    console.error("Failed to fetch templates:", error)
    return NextResponse.json(
      { error: "템플릿 목록을 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}

// POST /api/templates - 템플릿 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    if (!body.name?.trim()) {
      return NextResponse.json(
        { error: "템플릿 이름은 필수입니다." },
        { status: 400 }
      )
    }

    const template = await prisma.template.create({
      data: {
        name: body.name.trim(),
        description: body.description?.trim() || null,
        descriptionTpl: body.descriptionTpl?.trim() || null,
        definitionL5: body.definitionL5?.trim() || null,
        type: body.type || "concept",
        domain: body.domain?.trim() || null,
        isDefault: false, // 사용자 템플릿은 기본이 아님
      },
    })

    return NextResponse.json(template, { status: 201 })
  } catch (error) {
    console.error("Failed to create template:", error)
    return NextResponse.json(
      { error: "템플릿 생성에 실패했습니다." },
      { status: 500 }
    )
  }
}
