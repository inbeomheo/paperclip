"use client"

import dynamic from "next/dynamic"
import { useTheme } from "next-themes"
import { useRouter } from "next/navigation"
import { useEffect, useCallback } from "react"
import "@uiw/react-md-editor/markdown-editor.css"
import "@uiw/react-markdown-preview/markdown.css"
import "katex/dist/katex.min.css"
import "highlight.js/styles/github-dark.css"

// rehype/remark 플러그인
import remarkMath from "remark-math"
import rehypeKatex from "rehype-katex"
import rehypeHighlight from "rehype-highlight"
import { remarkWikiLink } from "@/lib/remark-wikilink"

// Mermaid 컴포넌트
import { Mermaid } from "./mermaid"

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), { ssr: false })

interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  height?: number
}

// 코드 블록 커스텀 렌더러
const CodeBlock = ({ children, className }: { children: string; className?: string }) => {
  const language = className?.replace("language-", "")

  // Mermaid 다이어그램
  if (language === "mermaid") {
    return <Mermaid chart={children} />
  }

  // 일반 코드 블록 (highlight.js가 처리)
  return (
    <code className={className}>
      {children}
    </code>
  )
}

export function MarkdownEditor({
  value,
  onChange,
  placeholder = "마크다운으로 작성하세요...",
  height = 200,
}: MarkdownEditorProps) {
  const { theme } = useTheme()

  return (
    <div data-color-mode={theme === "dark" ? "dark" : "light"}>
      <MDEditor
        value={value}
        onChange={(val) => onChange(val || "")}
        preview="edit"
        height={height}
        textareaProps={{
          placeholder,
        }}
        previewOptions={{
          remarkPlugins: [remarkMath, remarkWikiLink],
          rehypePlugins: [
            rehypeKatex,
            rehypeHighlight,
          ],
          components: {
            code: CodeBlock as any,
          },
        }}
      />
    </div>
  )
}

// 마크다운 미리보기 전용 컴포넌트
const MDPreview = dynamic(
  () => import("@uiw/react-markdown-preview").then((mod) => mod.default),
  { ssr: false }
)

interface MarkdownPreviewProps {
  content: string
}

export function MarkdownPreview({ content }: MarkdownPreviewProps) {
  const { theme } = useTheme()
  const router = useRouter()

  // WikiLink 클릭 처리
  const handleWikiLinkClick = useCallback(
    async (e: MouseEvent) => {
      const target = e.target as HTMLElement
      const link = target.closest("a.wikilink") as HTMLAnchorElement

      if (link) {
        e.preventDefault()
        const title = link.dataset.wikilink || link.textContent

        if (!title) return

        try {
          // 개념 검색
          const res = await fetch(`/api/search?q=${encodeURIComponent(title)}`)
          if (res.ok) {
            const data = await res.json()
            const found = data.concepts?.find(
              (c: any) => c.title.toLowerCase() === title.toLowerCase()
            )

            if (found) {
              router.push(`/concepts/${found.id}`)
            } else {
              router.push(`/concepts/new?title=${encodeURIComponent(title)}`)
            }
          }
        } catch {
          router.push(`/concepts/new?title=${encodeURIComponent(title)}`)
        }
      }
    },
    [router]
  )

  useEffect(() => {
    document.addEventListener("click", handleWikiLinkClick)
    return () => document.removeEventListener("click", handleWikiLinkClick)
  }, [handleWikiLinkClick])

  return (
    <div data-color-mode={theme === "dark" ? "dark" : "light"}>
      <style jsx global>{`
        a.wikilink {
          color: #3b82f6;
          font-weight: 500;
          text-decoration: none;
          background: rgba(59, 130, 246, 0.1);
          padding: 0.1em 0.3em;
          border-radius: 0.25em;
          cursor: pointer;
        }
        a.wikilink:hover {
          text-decoration: underline;
          background: rgba(59, 130, 246, 0.2);
        }
      `}</style>
      <MDPreview
        source={content}
        remarkPlugins={[remarkMath, remarkWikiLink]}
        rehypePlugins={[
          rehypeKatex,
          rehypeHighlight,
        ]}
        components={{
          code: CodeBlock as any,
        }}
      />
    </div>
  )
}
