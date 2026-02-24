"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

interface WikiLinkProps {
  title: string
}

// 개념 존재 여부 캐시
const conceptCache = new Map<string, { id: string; exists: boolean }>()

export function WikiLink({ title }: WikiLinkProps) {
  const [conceptInfo, setConceptInfo] = useState<{ id: string; exists: boolean } | null>(
    conceptCache.get(title) || null
  )

  useEffect(() => {
    if (conceptCache.has(title)) {
      setConceptInfo(conceptCache.get(title)!)
      return
    }

    // 개념 검색
    const searchConcept = async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(title)}&exact=true`)
        if (res.ok) {
          const data = await res.json()
          const found = data.concepts?.find(
            (c: any) => c.title.toLowerCase() === title.toLowerCase()
          )
          const info = found
            ? { id: found.id, exists: true }
            : { id: "", exists: false }
          conceptCache.set(title, info)
          setConceptInfo(info)
        }
      } catch {
        setConceptInfo({ id: "", exists: false })
      }
    }

    searchConcept()
  }, [title])

  if (!conceptInfo) {
    // 로딩 중
    return (
      <span className="text-muted-foreground bg-secondary/50 px-1 rounded">
        {title}
      </span>
    )
  }

  if (conceptInfo.exists) {
    // 존재하는 개념 - 파란색 링크
    return (
      <Link
        href={`/concepts/${conceptInfo.id}`}
        className="text-blue-500 hover:text-blue-600 hover:underline font-medium"
      >
        {title}
      </Link>
    )
  }

  // 존재하지 않는 개념 - 빨간색, 클릭 시 생성 페이지로
  return (
    <Link
      href={`/concepts/new?title=${encodeURIComponent(title)}`}
      className="text-red-500 hover:text-red-600 hover:underline font-medium"
      title="클릭하여 새 개념 생성"
    >
      {title}
    </Link>
  )
}

// [[개념명]] 패턴을 WikiLink 컴포넌트로 변환
export function processWikiLinks(text: string): React.ReactNode[] {
  const wikiLinkPattern = /\[\[([^\]]+)\]\]/g
  const parts: React.ReactNode[] = []
  let lastIndex = 0
  let match

  while ((match = wikiLinkPattern.exec(text)) !== null) {
    // 매치 전 텍스트
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }

    // WikiLink 컴포넌트
    parts.push(<WikiLink key={match.index} title={match[1]} />)

    lastIndex = match.index + match[0].length
  }

  // 남은 텍스트
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return parts
}
