import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getWeekStart } from "@/lib/weakness-calculator"

export async function POST(request: NextRequest) {
  try {
    const { conceptId } = await request.json()

    if (!conceptId) {
      return NextResponse.json(
        { error: "conceptId가 필요합니다." },
        { status: 400 }
      )
    }

    const weekStart = getWeekStart()

    const plan = await prisma.weeklyPlan.findUnique({
      where: { weekStart },
    })

    if (!plan) {
      return NextResponse.json(
        { error: "플랜을 찾을 수 없습니다." },
        { status: 404 }
      )
    }

    const completedIds = JSON.parse(plan.completedIds) as string[]
    if (!completedIds.includes(conceptId)) {
      completedIds.push(conceptId)
    }

    await prisma.weeklyPlan.update({
      where: { weekStart },
      data: { completedIds: JSON.stringify(completedIds) },
    })

    const conceptIds = JSON.parse(plan.conceptIds) as string[]

    return NextResponse.json({
      success: true,
      progress: {
        total: conceptIds.length,
        completed: completedIds.length,
        rate: conceptIds.length > 0 ? completedIds.length / conceptIds.length : 0,
      },
    })
  } catch (error) {
    console.error("Complete failed:", error)
    return NextResponse.json(
      { error: "완료 처리에 실패했습니다." },
      { status: 500 }
    )
  }
}
