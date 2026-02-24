/**
 * Anki Connect 클라이언트
 * Anki 데스크탑 앱의 AnkiConnect 플러그인과 통신
 *
 * 요구사항:
 * - Anki 데스크탑이 실행 중이어야 함
 * - AnkiConnect 플러그인 설치 필요 (코드 2055492159)
 */

import type { Concept } from "@/types"

const ANKI_CONNECT_URL = "http://127.0.0.1:8765"
const ANKI_CONNECT_VERSION = 6

interface AnkiConnectRequest {
  action: string
  version: number
  params?: Record<string, unknown>
}

interface AnkiConnectResponse<T = unknown> {
  result: T
  error: string | null
}

/**
 * AnkiConnect API 호출
 */
export async function ankiConnect<T>(
  action: string,
  params?: Record<string, unknown>
): Promise<T> {
  const request: AnkiConnectRequest = {
    action,
    version: ANKI_CONNECT_VERSION,
    params,
  }

  const response = await fetch(ANKI_CONNECT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    throw new Error(`AnkiConnect HTTP error: ${response.status}`)
  }

  const data: AnkiConnectResponse<T> = await response.json()

  if (data.error) {
    throw new Error(`AnkiConnect error: ${data.error}`)
  }

  return data.result
}

/**
 * AnkiConnect 연결 테스트
 */
export async function testConnection(): Promise<boolean> {
  try {
    const version = await ankiConnect<number>("version")
    return version >= ANKI_CONNECT_VERSION
  } catch {
    return false
  }
}

/**
 * 덱 생성 (이미 존재하면 기존 덱 ID 반환)
 */
export async function createDeck(deckName: string): Promise<number> {
  return ankiConnect<number>("createDeck", { deck: deckName })
}

/**
 * 노트 추가 (개별)
 * @returns 노트 ID, 중복 시 null
 */
export async function addNote(
  deckName: string,
  front: string,
  back: string,
  tags?: string[]
): Promise<number | null> {
  try {
    return await ankiConnect<number>("addNote", {
      note: {
        deckName,
        modelName: "Basic",
        fields: {
          Front: front,
          Back: back,
        },
        tags: tags || [],
        options: {
          allowDuplicate: false,
          duplicateScope: "deck",
        },
      },
    })
  } catch (error) {
    // 중복 카드인 경우 null 반환
    if (
      error instanceof Error &&
      error.message.includes("duplicate")
    ) {
      return null
    }
    throw error
  }
}

/**
 * Markdown을 HTML로 변환 (간단한 변환)
 */
function markdownToHtml(markdown: string): string {
  if (!markdown) return ""

  return (
    markdown
      // 코드 블록 (```...```)
      .replace(/```(\w*)\n([\s\S]*?)```/g, "<pre><code>$2</code></pre>")
      // 인라인 코드 (`...`)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      // 굵게 (**...** 또는 __...__))
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/__(.+?)__/g, "<strong>$1</strong>")
      // 기울임 (*...* 또는 _..._)
      .replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "<em>$1</em>")
      .replace(/(?<!_)_([^_]+)_(?!_)/g, "<em>$1</em>")
      // 링크 [text](url)
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
      // 줄바꿈
      .replace(/\n/g, "<br>")
  )
}

/**
 * 개념의 Anki 카드 태그 생성
 */
function getConceptTags(concept: Concept): string[] {
  const tags: string[] = ["복리성장"]

  if (concept.domain) {
    // 공백을 언더스코어로 대체 (Anki 태그 규칙)
    tags.push(concept.domain.replace(/\s+/g, "_"))
  }

  if (concept.status) {
    tags.push(concept.status)
  }

  return tags
}

/**
 * 개념의 카드 뒷면 내용 생성
 */
function generateCardBack(concept: Concept): string {
  const parts: string[] = []

  // 5살 정의가 있으면 먼저 표시
  if (concept.definitionL5) {
    parts.push(`<div style="font-size: 1.1em; margin-bottom: 10px;">${markdownToHtml(concept.definitionL5)}</div>`)
  }

  // 설명이 있으면 추가
  if (concept.description) {
    parts.push(`<div style="color: #666;">${markdownToHtml(concept.description)}</div>`)
  }

  // 둘 다 없으면 기본 메시지
  if (parts.length === 0) {
    parts.push("<em>설명이 아직 없습니다.</em>")
  }

  return parts.join("<hr style='margin: 10px 0;'>")
}

export interface SyncResult {
  added: number
  failed: number
  skipped: number
  errors: string[]
}

/**
 * 개념들을 Anki 카드로 동기화
 */
export async function syncConcepts(
  concepts: Concept[],
  deckName: string = "복리성장::개념"
): Promise<SyncResult> {
  const result: SyncResult = {
    added: 0,
    failed: 0,
    skipped: 0,
    errors: [],
  }

  // 덱 생성 (없으면)
  await createDeck(deckName)

  for (const concept of concepts) {
    try {
      const noteId = await addNote(
        deckName,
        concept.title,
        generateCardBack(concept),
        getConceptTags(concept)
      )

      if (noteId === null) {
        // 중복
        result.skipped++
      } else {
        result.added++
      }
    } catch (error) {
      result.failed++
      result.errors.push(
        `"${concept.title}": ${error instanceof Error ? error.message : "알 수 없는 오류"}`
      )
    }
  }

  return result
}

/**
 * 덱 목록 조회
 */
export async function getDeckNames(): Promise<string[]> {
  return ankiConnect<string[]>("deckNames")
}

/**
 * 덱 내 카드 수 조회
 */
export async function getDeckStats(deckName: string): Promise<{
  total: number
  new: number
  learning: number
  review: number
}> {
  const result = await ankiConnect<Record<string, { new_count: number; learn_count: number; review_count: number }>>(
    "getDeckStats",
    { decks: [deckName] }
  )

  const stats = Object.values(result)[0]
  if (!stats) {
    return { total: 0, new: 0, learning: 0, review: 0 }
  }

  return {
    total: stats.new_count + stats.learn_count + stats.review_count,
    new: stats.new_count,
    learning: stats.learn_count,
    review: stats.review_count,
  }
}
