"use client"

import { KnowledgeGraph } from "@/components/graph/knowledge-graph"

export default function GraphPage() {
  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      <div className="mb-4">
        <h1 className="text-3xl font-bold tracking-tight">지식 그래프</h1>
        <p className="text-muted-foreground">
          노드를 드래그하여 연결하고, 지식의 네트워크를 확장하세요
        </p>
      </div>
      <div className="flex-1">
        <KnowledgeGraph />
      </div>
    </div>
  )
}
