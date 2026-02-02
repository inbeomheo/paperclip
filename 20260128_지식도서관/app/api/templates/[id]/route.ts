import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

interface Params {
  params: Promise<{ id: string }>
}

// GET /api/templates/[id] - 템플릿 상세
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params

    const template = await prisma.template.findUnique({
      where: { id },
    })

    if (!template) {
      return NextResponse.json(
        { error: "템플릿을 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    return NextResponse.json(template)
  } catch (error) {
    console.error("Failed to fetch template:", error)
    return NextResponse.json(
      { error: "템플릿을 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}

// PUT /api/templates/[id] - 템플릿 수정
export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const body = await request.json()

    // 기본 템플릿은 수정 불가
    const existing = await prisma.template.findUnique({
      where: { id },
      select: { isDefault: true },
    })

    if (existing?.isDefault) {
      return NextResponse.json(
        { error: "기본 템플릿은 수정할 수 없습니다." },
        { status: 400 }
      )
    }

    const template = await prisma.template.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name.trim() }),
        ...(body.description !== undefined && {
          description: body.description?.trim() || null,
        }),
        ...(body.descriptionTpl !== undefined && {
          descriptionTpl: body.descriptionTpl?.trim() || null,
        }),
        ...(body.definitionL5 !== undefined && {
          definitionL5: body.definitionL5?.trim() || null,
        }),
        ...(body.type !== undefined && { type: body.type }),
        ...(body.domain !== undefined && {
          domain: body.domain?.trim() || null,
        }),
      },
    })

    return NextResponse.json(template)
  } catch (error) {
    console.error("Failed to update template:", error)
    return NextResponse.json(
      { error: "템플릿 수정에 실패했습니다." },
      { status: 500 }
    )
  }
}

// DELETE /api/templates/[id] - 템플릿 삭제
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params

    // 기본 템플릿은 삭제 불가
    const existing = await prisma.template.findUnique({
      where: { id },
      select: { isDefault: true },
    })

    if (existing?.isDefault) {
      return NextResponse.json(
        { error: "기본 템플릿은 삭제할 수 없습니다." },
        { status: 400 }
      )
    }

    await prisma.template.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to delete template:", error)
    return NextResponse.json(
      { error: "템플릿 삭제에 실패했습니다." },
      { status: 500 }
    )
  }
}
