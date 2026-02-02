import { NextRequest, NextResponse } from "next/server"
import {
  isAIConfigured,
  createQuizPrompt,
  createLocalQuiz,
  type QuizQuestion,
} from "@/lib/ai"

// POST /api/ai/quiz - 퀴즈 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { title, description } = body

    if (!title) {
      return NextResponse.json(
        { error: "제목이 필요합니다." },
        { status: 400 }
      )
    }

    let result: QuizQuestion

    // AI API 설정 확인
    if (isAIConfigured() && description) {
      // TODO: 실제 AI API 호출 구현
      // const response = await callAI(createQuizPrompt(title, description))
      // result = JSON.parse(response)

      // 현재는 로컬 퀴즈 사용
      result = createLocalQuiz(title)
    } else {
      // AI 미설정시 로컬 퀴즈
      result = createLocalQuiz(title)
    }

    return NextResponse.json({
      success: true,
      quiz: result,
      aiConfigured: isAIConfigured(),
    })
  } catch (error) {
    console.error("AI quiz error:", error)
    return NextResponse.json(
      { error: "퀴즈 생성에 실패했습니다." },
      { status: 500 }
    )
  }
}
