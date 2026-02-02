// Zettelkasten ID 생성 유틸리티
// 형식: YYYYMMDDHHmm + 순번(a-z)

/**
 * 타임스탬프 기반 Zettelkasten ID 생성
 * @returns 예: "202602021430a"
 */
export function generateZettelId(): string {
  const now = new Date()
  const timestamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
  ].join("")

  // 같은 분에 여러 노트 생성 시 순번 추가 (a-z)
  const suffix = "a"
  return `${timestamp}${suffix}`
}

/**
 * 기존 ID들을 확인하고 충돌 방지
 * @param existingIds 기존 Zettel ID 목록
 * @returns 유니크한 Zettel ID
 */
export function generateUniqueZettelId(existingIds: string[]): string {
  const now = new Date()
  const timestamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
  ].join("")

  // 같은 타임스탬프의 기존 ID 찾기
  const sameTimestampIds = existingIds.filter((id) => id.startsWith(timestamp))

  if (sameTimestampIds.length === 0) {
    return `${timestamp}a`
  }

  // 마지막 suffix 찾아서 다음 문자 사용
  const suffixes = sameTimestampIds.map((id) => id.slice(-1))
  const lastSuffix = suffixes.sort().pop() || "a"
  const nextSuffix = String.fromCharCode(lastSuffix.charCodeAt(0) + 1)

  return `${timestamp}${nextSuffix}`
}

/**
 * Zettel ID 파싱
 * @param zettelId Zettelkasten ID
 * @returns { timestamp: Date, suffix: string } | null
 */
export function parseZettelId(zettelId: string): { timestamp: Date; suffix: string } | null {
  if (!zettelId || zettelId.length < 13) return null

  const year = parseInt(zettelId.slice(0, 4))
  const month = parseInt(zettelId.slice(4, 6)) - 1
  const day = parseInt(zettelId.slice(6, 8))
  const hour = parseInt(zettelId.slice(8, 10))
  const minute = parseInt(zettelId.slice(10, 12))
  const suffix = zettelId.slice(12)

  const timestamp = new Date(year, month, day, hour, minute)

  if (isNaN(timestamp.getTime())) return null

  return { timestamp, suffix }
}

/**
 * Zettel ID를 읽기 쉬운 형식으로 변환
 * @param zettelId Zettelkasten ID
 * @returns "2026-02-02 14:30 (a)"
 */
export function formatZettelId(zettelId: string): string {
  const parsed = parseZettelId(zettelId)
  if (!parsed) return zettelId

  const { timestamp, suffix } = parsed
  const dateStr = timestamp.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
  const timeStr = timestamp.toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })

  return `${dateStr} ${timeStr} (${suffix})`
}
