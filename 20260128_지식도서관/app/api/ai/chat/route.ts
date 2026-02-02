import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

const OPENAI_API_KEY = process.env.OPENAI_API_KEY

interface Message {
  role: "user" | "assistant" | "system"
  content: string
}

export async function POST(request: NextRequest) {
  if (!OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "OpenAI API 키가 설정되지 않았습니다." },
      { status: 500 }
    )
  }

  const { message, conversationHistory = [], conceptIds = [] } = await request.json()

  if (!message) {
    return NextResponse.json({ error: "메시지가 필요합니다." }, { status: 400 })
  }

  // 컨텍스트: 연관된 개념 정보 로드
  let contextInfo = ""
  if (conceptIds.length > 0) {
    const concepts = await prisma.concept.findMany({
      where: { id: { in: conceptIds } },
      select: {
        title: true,
        description: true,
        definitionL5: true,
        domain: true,
        status: true,
      },
    })
    contextInfo = concepts
      .map(
        (c) =>
          `- **${c.title}** (${c.domain || "도메인 없음"}, ${c.status})\n  설명: ${c.description || "없음"}\n  쉬운 설명: ${c.definitionL5 || "없음"}`
      )
      .join("\n\n")
  } else {
    // 전체 개념 요약 제공
    const concepts = await prisma.concept.findMany({
      take: 50,
      orderBy: { updatedAt: "desc" },
      select: { title: true, domain: true },
    })
    contextInfo = `사용자의 지식 베이스에는 ${concepts.length}개 이상의 개념이 있습니다:\n${concepts.map((c) => `- ${c.title}${c.domain ? ` (${c.domain})` : ""}`).join("\n")}`
  }

  const systemPrompt = `당신은 사용자의 개인 지식 관리(PKM) 시스템의 AI 학습 도우미입니다.
사용자의 지식 베이스를 기반으로 질문에 답하고, 학습을 도와주세요.

## 당신의 역할:
1. 사용자의 개념 노트를 기반으로 질문에 답변
2. 개념 간 연결 관계 설명
3. 학습 방향 제안
4. 복습할 개념 추천
5. 새로운 개념 제안

## 사용자의 지식 베이스 컨텍스트:
${contextInfo}

## 응답 가이드라인:
- 한국어로 응답하세요
- 사용자의 기존 개념과 연결지어 설명하세요
- 구체적이고 실용적인 조언을 제공하세요
- 마크다운 형식을 사용하세요`

  const messages: Message[] = [
    { role: "system", content: systemPrompt },
    ...conversationHistory.slice(-10), // 최근 10개 대화만 유지
    { role: "user", content: message },
  ]

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages,
        temperature: 0.7,
        max_tokens: 1000,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error?.message || "OpenAI API 오류")
    }

    const data = await response.json()
    const reply = data.choices[0]?.message?.content || "응답을 생성할 수 없습니다."

    return NextResponse.json({
      reply,
      usage: data.usage,
    })
  } catch (error: any) {
    console.error("AI Chat Error:", error)
    return NextResponse.json(
      { error: error.message || "AI 응답 생성 실패" },
      { status: 500 }
    )
  }
}
