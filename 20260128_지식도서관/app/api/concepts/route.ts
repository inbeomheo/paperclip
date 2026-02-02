import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

// GET /api/concepts - 목록 조회
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const search = searchParams.get("search")
    const status = searchParams.get("status")
    const domain = searchParams.get("domain")
    const tag = searchParams.get("tag")

    const concepts = await prisma.concept.findMany({
      where: {
        ...(search && {
          OR: [
            { title: { contains: search } },
            { description: { contains: search } },
          ],
        }),
        ...(status && { status }),
        ...(domain && { domain }),
        ...(tag && {
          tags: {
            some: { tagId: tag },
          },
        }),
      },
      include: {
        relationsFrom: {
          include: { to: true },
        },
        relationsTo: {
          include: { from: true },
        },
        tags: {
          include: { tag: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    })

    return NextResponse.json(concepts)
  } catch (error) {
    console.error("Failed to fetch concepts:", error)
    return NextResponse.json(
      { error: "개념 목록을 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}

// POST /api/concepts - 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    if (!body.title?.trim()) {
      return NextResponse.json(
        { error: "제목은 필수입니다." },
        { status: 400 }
      )
    }

    const concept = await prisma.concept.create({
      data: {
        title: body.title.trim(),
        description: body.description?.trim() || null,
        definitionL5: body.definitionL5?.trim() || null,
        type: body.type || "concept",
        status: body.status || "seedling",
        domain: body.domain?.trim() || null,
        ...(body.tagIds?.length && {
          tags: {
            create: body.tagIds.map((tagId: string) => ({ tagId })),
          },
        }),
      },
      include: {
        tags: {
          include: { tag: true },
        },
      },
    })

    // 첫 버전 히스토리 기록
    await prisma.conceptHistory.create({
      data: {
        conceptId: concept.id,
        version: 1,
        title: concept.title,
        description: concept.description,
        definitionL5: concept.definitionL5,
        status: concept.status,
        type: concept.type,
        domain: concept.domain,
        changeType: "create",
      },
    })

    return NextResponse.json(concept, { status: 201 })
  } catch (error) {
    console.error("Failed to create concept:", error)
    return NextResponse.json(
      { error: "개념 생성에 실패했습니다." },
      { status: 500 }
    )
  }
}
