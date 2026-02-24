import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date
  return d.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

export function formatRelativeDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (days === 0) return "오늘"
  if (days === 1) return "어제"
  if (days < 7) return `${days}일 전`
  if (days < 30) return `${Math.floor(days / 7)}주 전`
  if (days < 365) return `${Math.floor(days / 30)}개월 전`
  return `${Math.floor(days / 365)}년 전`
}

export function getTodayDateString(): string {
  return new Date().toISOString().split("T")[0]
}

export function generateGraphLayout(
  concepts: { id: string }[],
  relations: { fromId: string; toId: string }[]
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>()

  // 간단한 그리드 레이아웃
  const cols = Math.ceil(Math.sqrt(concepts.length))
  const spacing = 200

  concepts.forEach((concept, index) => {
    const row = Math.floor(index / cols)
    const col = index % cols
    positions.set(concept.id, {
      x: col * spacing + Math.random() * 50,
      y: row * spacing + Math.random() * 50,
    })
  })

  return positions
}
