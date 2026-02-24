import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import {
  isAIConfigured,
  createSummaryPrompt,
  createLocalSummary,
  type SummaryResponse,
} from "@/lib/ai"

// POST /api/ai/summarize - 개념 요약 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { conceptId, title, description } = body

    if (!title || !description) {
      return NextResponse.json(
        { error: "제목과 설명이 필요합니다." },
        { status: 400 }
      )
    }

    let result: SummaryResponse

    // AI API 설정 확인
    if (isAIConfigured()) {
      // TODO: 실제 AI API 호출 구현
      // OpenAI, Anthropic, 또는 다른 AI API 사용
      // const response = await callAI(createSummaryPrompt(title, description))
      // result = JSON.parse(response)

      // 현재는 로컬 요약 사용
      result = createLocalSummary(title, description)
    } else {
      // AI 미설정시 로컬 요약
      result = createLocalSummary(title, description)
    }

    // 결과를 개념에 자동 적용 (요청시)
    if (conceptId && result.definitionL5) {
      const concept = await prisma.concept.findUnique({
        where: { id: conceptId },
        select: { definitionL5: true },
      })

      // 기존 정의가 없을 때만 자동 적용
      if (concept && !concept.definitionL5) {
        await prisma.concept.update({
          where: { id: conceptId },
          data: { definitionL5: result.definitionL5 },
        })
      }
    }

    return NextResponse.json({
      success: true,
      ...result,
      aiConfigured: isAIConfigured(),
    })
  } catch (error) {
    console.error("AI summarize error:", error)
    return NextResponse.json(
      { error: "요약 생성에 실패했습니다." },
      { status: 500 }
    )
  }
}
