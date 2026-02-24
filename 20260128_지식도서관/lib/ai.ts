/**
 * AI 기능 유틸리티
 *
 * 지원 기능:
 * 1. 개념 요약 생성
 * 2. 5살 설명 생성
 * 3. 퀴즈 질문 생성
 * 4. 관련 개념 추천
 */

// AI 응답 타입
export interface AIResponse<T> {
  success: boolean
  data?: T
  error?: string
}

// AI 요약 요청
export interface SummaryRequest {
  title: string
  description: string
}

// AI 요약 응답
export interface SummaryResponse {
  summary: string
  definitionL5: string
  keyPoints: string[]
}

// 퀴즈 질문
export interface QuizQuestion {
  question: string
  options: string[]
  correctIndex: number
  explanation: string
}

// AI 설정 확인
export function isAIConfigured(): boolean {
  return !!(
    process.env.OPENAI_API_KEY ||
    process.env.ANTHROPIC_API_KEY ||
    process.env.AI_API_KEY
  )
}

// 프롬프트 생성 유틸리티
export function createSummaryPrompt(title: string, description: string): string {
  return `다음 개념에 대해 분석해주세요:

제목: ${title}

설명:
${description}

다음 형식으로 응답해주세요:
1. 한 줄 요약 (50자 이내)
2. 5살 아이에게 설명 (100자 이내, 비유 사용)
3. 핵심 포인트 3가지 (각 30자 이내)

JSON 형식으로 응답:
{
  "summary": "한 줄 요약",
  "definitionL5": "5살 설명",
  "keyPoints": ["포인트1", "포인트2", "포인트3"]
}`
}

export function createQuizPrompt(title: string, description: string): string {
  return `다음 개념에 대한 복습 퀴즈 문제를 만들어주세요:

제목: ${title}

설명:
${description}

객관식 문제 1개를 만들어주세요.
- 선택지 4개
- 정답 표시
- 정답 설명

JSON 형식으로 응답:
{
  "question": "질문 내용",
  "options": ["선택지1", "선택지2", "선택지3", "선택지4"],
  "correctIndex": 0,
  "explanation": "정답 설명"
}`
}

// 간단한 로컬 요약 (AI 없이 동작)
export function createLocalSummary(
  title: string,
  description: string
): SummaryResponse {
  const sentences = description
    .split(/[.!?]/)
    .filter((s) => s.trim().length > 10)
    .slice(0, 3)

  return {
    summary: sentences[0]?.trim().slice(0, 50) + "..." || `${title}에 대한 개념입니다.`,
    definitionL5: `${title}은(는) 중요한 개념이에요!`,
    keyPoints: sentences.slice(0, 3).map((s) => s.trim().slice(0, 30) + "..."),
  }
}

// 간단한 로컬 퀴즈 (AI 없이 동작)
export function createLocalQuiz(title: string): QuizQuestion {
  return {
    question: `"${title}"에 대해 배웠던 내용 중 기억나는 것은?`,
    options: [
      "완벽하게 기억난다",
      "대부분 기억난다",
      "일부만 기억난다",
      "거의 기억나지 않는다",
    ],
    correctIndex: 0,
    explanation: "이 질문은 자기 평가용입니다. 모든 답변이 유효합니다.",
  }
}

// 태그 추천 프롬프트 생성
export function createTagPrompt(
  title: string,
  description?: string | null,
  existingTags?: string[]
): string {
  return `다음 개념에 적합한 태그를 3-5개 추천해주세요.

제목: ${title}
설명: ${description || "없음"}
기존 태그: ${existingTags?.join(", ") || "없음"}

규칙:
1. 한글 태그 사용 (영어 기술 용어는 영어 허용)
2. 2-4글자의 짧은 태그
3. 주제, 분야, 난이도, 상태 등 다양한 관점
4. 기존 태그와 중복 금지

JSON 배열 형식으로만 응답:
["태그1", "태그2", "태그3"]`
}

// 로컬 태그 추천 (AI 없이 동작)
export function createLocalTags(
  title: string,
  description?: string | null,
  existingTags?: string[]
): string[] {
  const existingSet = new Set(existingTags || [])
  const suggestions: string[] = []

  // 제목에서 키워드 추출
  const titleWords = title.split(/\s+/).filter((w) => w.length >= 2)
  for (const word of titleWords.slice(0, 2)) {
    if (!existingSet.has(word) && word.length <= 10) {
      suggestions.push(word)
    }
  }

  // 기본 태그 추천
  const defaultTags = ["학습중", "중요", "복습필요", "기초", "심화"]
  for (const tag of defaultTags) {
    if (!existingSet.has(tag) && suggestions.length < 5) {
      suggestions.push(tag)
    }
  }

  return suggestions.slice(0, 5)
}

// OpenAI API를 통한 태그 추천
export async function suggestTags(
  title: string,
  description?: string | null,
  existingTags?: string[]
): Promise<string[]> {
  // AI 설정 확인
  if (!isAIConfigured()) {
    return createLocalTags(title, description, existingTags)
  }

  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey) {
    return createLocalTags(title, description, existingTags)
  }

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "당신은 지식 관리 시스템의 태그 추천 전문가입니다. 주어진 개념에 적합한 태그만 JSON 배열로 반환합니다.",
          },
          {
            role: "user",
            content: createTagPrompt(title, description, existingTags),
          },
        ],
        temperature: 0.7,
        max_tokens: 150,
      }),
    })

    if (!response.ok) {
      console.error("OpenAI API error:", response.status)
      return createLocalTags(title, description, existingTags)
    }

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content?.trim()

    if (!content) {
      return createLocalTags(title, description, existingTags)
    }

    // JSON 파싱 시도
    try {
      // JSON 배열 부분만 추출
      const jsonMatch = content.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        const tags = JSON.parse(jsonMatch[0]) as string[]

        // 기존 태그와 중복 제거
        const existingSet = new Set(existingTags || [])
        const filteredTags = tags
          .filter((tag) => typeof tag === "string" && !existingSet.has(tag))
          .slice(0, 5)

        return filteredTags.length > 0
          ? filteredTags
          : createLocalTags(title, description, existingTags)
      }
    } catch {
      console.error("Failed to parse AI response:", content)
    }

    return createLocalTags(title, description, existingTags)
  } catch (error) {
    console.error("AI tag suggestion error:", error)
    return createLocalTags(title, description, existingTags)
  }
}
