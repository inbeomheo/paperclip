"use client"

import { useState } from "react"
import { HelpCircle, X } from "lucide-react"
import { Button } from "./button"

export function MarkdownHelp() {
  const [isOpen, setIsOpen] = useState(false)

  if (!isOpen) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="text-muted-foreground"
        onClick={() => setIsOpen(true)}
      >
        <HelpCircle className="h-4 w-4 mr-1" />
        마크다운 도움말
      </Button>
    )
  }

  return (
    <div className="p-4 rounded-lg border bg-card text-card-foreground">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-medium">마크다운 문법</h4>
        <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid gap-4 text-sm">
        {/* 기본 문법 */}
        <div>
          <h5 className="font-medium text-muted-foreground mb-2">기본</h5>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <code className="bg-secondary p-1 rounded">**굵게**</code>
            <span className="font-bold">굵게</span>
            <code className="bg-secondary p-1 rounded">*기울임*</code>
            <span className="italic">기울임</span>
            <code className="bg-secondary p-1 rounded">`인라인 코드`</code>
            <code className="bg-secondary p-1 rounded">인라인 코드</code>
          </div>
        </div>

        {/* 코드 블록 */}
        <div>
          <h5 className="font-medium text-muted-foreground mb-2">코드 블록</h5>
          <pre className="bg-secondary p-2 rounded text-xs overflow-x-auto">
{`\`\`\`javascript
const hello = "world";
console.log(hello);
\`\`\``}
          </pre>
        </div>

        {/* 수학 수식 */}
        <div>
          <h5 className="font-medium text-muted-foreground mb-2">수학 수식 (KaTeX)</h5>
          <div className="space-y-1 text-xs">
            <div>
              <code className="bg-secondary p-1 rounded">$E = mc^2$</code>
              <span className="ml-2">인라인 수식</span>
            </div>
            <pre className="bg-secondary p-2 rounded overflow-x-auto">
{`$$
\\sum_{i=1}^{n} x_i = x_1 + x_2 + ... + x_n
$$`}
            </pre>
          </div>
        </div>

        {/* Mermaid */}
        <div>
          <h5 className="font-medium text-muted-foreground mb-2">다이어그램 (Mermaid)</h5>
          <pre className="bg-secondary p-2 rounded text-xs overflow-x-auto">
{`\`\`\`mermaid
graph TD
    A[시작] --> B{조건}
    B -->|Yes| C[결과1]
    B -->|No| D[결과2]
\`\`\``}
          </pre>
          <p className="text-xs text-muted-foreground mt-1">
            flowchart, sequence, class, state, er 등 지원
          </p>
        </div>
      </div>
    </div>
  )
}
