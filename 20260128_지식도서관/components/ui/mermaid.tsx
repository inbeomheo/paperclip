"use client"

import { useEffect, useRef, useState } from "react"
import mermaid from "mermaid"

// Mermaid 초기화
mermaid.initialize({
  startOnLoad: false,
  theme: "neutral",
  securityLevel: "loose",
  fontFamily: "inherit",
})

interface MermaidProps {
  chart: string
}

export function Mermaid({ chart }: MermaidProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [svg, setSvg] = useState<string>("")
  const [error, setError] = useState<string>("")

  useEffect(() => {
    const renderChart = async () => {
      if (!chart.trim()) return

      try {
        const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`
        const { svg } = await mermaid.render(id, chart)
        setSvg(svg)
        setError("")
      } catch (err: any) {
        console.error("Mermaid render error:", err)
        setError(err.message || "다이어그램 렌더링 오류")
        setSvg("")
      }
    }

    renderChart()
  }, [chart])

  if (error) {
    return (
      <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
        <p className="font-medium mb-1">다이어그램 오류</p>
        <p className="text-xs opacity-80">{error}</p>
      </div>
    )
  }

  if (!svg) {
    return (
      <div className="p-4 rounded-lg bg-secondary text-muted-foreground text-sm">
        로딩 중...
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className="my-4 p-4 rounded-lg bg-secondary/50 overflow-x-auto"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}
