"use client"

import { ChatAssistant } from "@/components/ai/chat-assistant"

export default function AssistantPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">AI 학습 어시스턴트</h1>
        <p className="text-muted-foreground">
          지식 베이스를 기반으로 질문하고 학습 도움을 받으세요
        </p>
      </div>
      <div className="max-w-3xl">
        <ChatAssistant />
      </div>
    </div>
  )
}
