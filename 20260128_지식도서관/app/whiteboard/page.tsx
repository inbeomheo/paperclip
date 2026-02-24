"use client"

import { WhiteboardCanvas } from "@/components/whiteboard/whiteboard-canvas"

export default function WhiteboardPage() {
  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      <div className="mb-4">
        <h1 className="text-3xl font-bold tracking-tight">화이트보드</h1>
        <p className="text-muted-foreground">
          자유롭게 아이디어를 정리하고 연결하세요
        </p>
      </div>
      <div className="flex-1">
        <WhiteboardCanvas />
      </div>
    </div>
  )
}
