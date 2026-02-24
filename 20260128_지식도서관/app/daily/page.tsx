"use client"

import { format } from "date-fns"
import { ko } from "date-fns/locale"
import { DailyForm } from "@/components/daily/daily-form"

export default function DailyPage() {
  const today = new Date()
  const formattedDate = format(today, "yyyy년 M월 d일 EEEE", { locale: ko })

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">일간 노트</h1>
        <p className="text-muted-foreground">{formattedDate}</p>
      </div>
      <DailyForm />
    </div>
  )
}
