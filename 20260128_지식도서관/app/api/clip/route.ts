import { NextRequest, NextResponse } from "next/server"
import { clipUrl, htmlToSimpleMarkdown } from "@/lib/web-clipper"
import { prisma } from "@/lib/prisma"

/**
 * POST /api/clip
 * 웹 페이지를 클리핑합니다.
 *
 * Body:
 * - url: string (필수) - 클리핑할 URL
 * - createConcept: boolean (선택) - true면 바로 개념 생성
 * - convertToMarkdown: boolean (선택) - true면 HTML을 Markdown으로 변환
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { url, createConcept = false, convertToMarkdown = true } = body

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "URL이 필요합니다." },
        { status: 400 }
      )
    }

    // 웹 클리핑 수행
    const clipped = await clipUrl(url)

    // Markdown 변환 (옵션)
    const description = convertToMarkdown
      ? htmlToSimpleMarkdown(clipped.content)
      : clipped.textContent

    // 개념 생성 (옵션)
    if (createConcept) {
      const concept = await prisma.concept.create({
        data: {
          title: clipped.title,
          description: description,
          definitionL5: clipped.excerpt,
          type: "concept",
          status: "seedling",
          domain: clipped.siteName || null,
        },
      })

      // 히스토리 생성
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

      return NextResponse.json({
        clipped: {
          title: clipped.title,
          excerpt: clipped.excerpt,
          content: description,
          siteName: clipped.siteName,
          byline: clipped.byline,
          url: clipped.url,
        },
        concept,
      })
    }

    return NextResponse.json({
      title: clipped.title,
      excerpt: clipped.excerpt,
      content: description,
      siteName: clipped.siteName,
      byline: clipped.byline,
      url: clipped.url,
    })
  } catch (error) {
    console.error("웹 클리핑 오류:", error)

    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: "웹 클리핑 중 오류가 발생했습니다." },
      { status: 500 }
    )
  }
}
