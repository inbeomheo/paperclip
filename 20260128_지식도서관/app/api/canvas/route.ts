import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

// GET /api/canvas - 캔버스 레이아웃 조회
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const name = searchParams.get("name") || "default"

    let layout = await prisma.canvasLayout.findUnique({
      where: { name },
    })

    // 기본 레이아웃이 없으면 생성
    if (!layout && name === "default") {
      layout = await prisma.canvasLayout.create({
        data: {
          name: "default",
          positions: "{}",
          isDefault: true,
        },
      })
    }

    if (!layout) {
      return NextResponse.json(
        { error: "레이아웃을 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    return NextResponse.json({
      ...layout,
      positions: JSON.parse(layout.positions),
      viewport: layout.viewport ? JSON.parse(layout.viewport) : null,
    })
  } catch (error) {
    console.error("Failed to fetch canvas layout:", error)
    return NextResponse.json(
      { error: "레이아웃을 불러오는데 실패했습니다." },
      { status: 500 }
    )
  }
}

// PUT /api/canvas - 캔버스 레이아웃 저장
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { name = "default", positions, viewport } = body

    if (!positions || typeof positions !== "object") {
      return NextResponse.json(
        { error: "positions 데이터가 필요합니다." },
        { status: 400 }
      )
    }

    const layout = await prisma.canvasLayout.upsert({
      where: { name },
      update: {
        positions: JSON.stringify(positions),
        viewport: viewport ? JSON.stringify(viewport) : null,
      },
      create: {
        name,
        positions: JSON.stringify(positions),
        viewport: viewport ? JSON.stringify(viewport) : null,
        isDefault: name === "default",
      },
    })

    return NextResponse.json({
      success: true,
      layout: {
        ...layout,
        positions: JSON.parse(layout.positions),
        viewport: layout.viewport ? JSON.parse(layout.viewport) : null,
      },
    })
  } catch (error) {
    console.error("Failed to save canvas layout:", error)
    return NextResponse.json(
      { error: "레이아웃 저장에 실패했습니다." },
      { status: 500 }
    )
  }
}
