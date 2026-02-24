import { Readability } from "@mozilla/readability"
import { JSDOM } from "jsdom"

/**
 * 웹 페이지에서 추출된 콘텐츠
 */
export interface ClippedContent {
  title: string
  content: string // HTML 본문
  textContent: string // 텍스트만
  excerpt: string // 요약 (200자)
  siteName: string | null
  url: string
  byline: string | null // 작성자
}

/**
 * 웹 클리핑 옵션
 */
export interface ClipOptions {
  timeout?: number // fetch 타임아웃 (ms)
  userAgent?: string // 커스텀 User-Agent
}

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"

/**
 * URL에서 콘텐츠를 클리핑합니다.
 * 서버 사이드에서만 실행됩니다 (JSDOM은 Node.js 전용).
 *
 * @param url - 클리핑할 웹 페이지 URL
 * @param options - 클리핑 옵션
 * @returns 추출된 콘텐츠
 */
export async function clipUrl(
  url: string,
  options: ClipOptions = {}
): Promise<ClippedContent> {
  const { timeout = 10000, userAgent = DEFAULT_USER_AGENT } = options

  // URL 유효성 검사
  try {
    new URL(url)
  } catch {
    throw new Error("유효하지 않은 URL입니다.")
  }

  // AbortController로 타임아웃 처리
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeout)

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": userAgent,
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7",
      },
    })

    if (!response.ok) {
      throw new Error(`페이지를 가져올 수 없습니다. (상태: ${response.status})`)
    }

    const contentType = response.headers.get("content-type") || ""
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
      throw new Error("HTML 페이지가 아닙니다.")
    }

    const html = await response.text()

    // JSDOM으로 HTML 파싱
    const dom = new JSDOM(html, { url })
    const document = dom.window.document

    // Readability로 본문 추출
    const reader = new Readability(document)
    const article = reader.parse()

    if (!article) {
      throw new Error("페이지에서 콘텐츠를 추출할 수 없습니다.")
    }

    // 텍스트에서 불필요한 공백 제거
    const cleanTextContent = (article.textContent || "")
      .replace(/\s+/g, " ")
      .trim()

    // 요약 생성 (200자)
    const excerpt =
      article.excerpt?.trim() ||
      cleanTextContent.substring(0, 200) + (cleanTextContent.length > 200 ? "..." : "")

    return {
      title: article.title || "제목 없음",
      content: article.content || "",
      textContent: cleanTextContent,
      excerpt,
      siteName: article.siteName || null,
      url,
      byline: article.byline || null,
    }
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === "AbortError") {
        throw new Error("요청 시간이 초과되었습니다.")
      }
      throw error
    }
    throw new Error("알 수 없는 오류가 발생했습니다.")
  } finally {
    clearTimeout(timeoutId)
  }
}

/**
 * HTML을 Markdown으로 변환합니다 (간단 버전).
 * 복잡한 변환이 필요하면 turndown 라이브러리 사용을 권장합니다.
 */
export function htmlToSimpleMarkdown(html: string): string {
  // 기본적인 HTML -> Markdown 변환
  return html
    // 제목 태그
    .replace(/<h1[^>]*>(.*?)<\/h1>/gi, "# $1\n\n")
    .replace(/<h2[^>]*>(.*?)<\/h2>/gi, "## $1\n\n")
    .replace(/<h3[^>]*>(.*?)<\/h3>/gi, "### $1\n\n")
    .replace(/<h4[^>]*>(.*?)<\/h4>/gi, "#### $1\n\n")
    .replace(/<h5[^>]*>(.*?)<\/h5>/gi, "##### $1\n\n")
    .replace(/<h6[^>]*>(.*?)<\/h6>/gi, "###### $1\n\n")
    // 볼드/이탤릭
    .replace(/<(strong|b)[^>]*>(.*?)<\/(strong|b)>/gi, "**$2**")
    .replace(/<(em|i)[^>]*>(.*?)<\/(em|i)>/gi, "*$2*")
    // 링크
    .replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, "[$2]($1)")
    // 이미지
    .replace(/<img[^>]*src="([^"]*)"[^>]*alt="([^"]*)"[^>]*\/?>/gi, "![$2]($1)")
    .replace(/<img[^>]*src="([^"]*)"[^>]*\/?>/gi, "![]($1)")
    // 리스트
    .replace(/<li[^>]*>(.*?)<\/li>/gi, "- $1\n")
    .replace(/<\/?[ou]l[^>]*>/gi, "\n")
    // 코드
    .replace(/<code[^>]*>(.*?)<\/code>/gi, "`$1`")
    .replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, "```\n$1\n```\n\n")
    // 단락
    .replace(/<p[^>]*>(.*?)<\/p>/gi, "$1\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    // 인용
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, content) =>
      content
        .split("\n")
        .map((line: string) => `> ${line}`)
        .join("\n")
    )
    // 나머지 태그 제거
    .replace(/<[^>]+>/g, "")
    // 연속된 줄바꿈 정리
    .replace(/\n{3,}/g, "\n\n")
    // HTML 엔티티 디코딩
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
}
