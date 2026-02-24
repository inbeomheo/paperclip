"use client"

import { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { ConceptForm } from "@/components/concepts/concept-form"

function NewConceptContent() {
  const searchParams = useSearchParams()
  const initialTitle = searchParams.get("title") || ""

  return <ConceptForm initialTitle={initialTitle} />
}

export default function NewConceptPage() {
  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">새 개념</h1>
        <p className="text-muted-foreground">
          새로운 지식의 씨앗을 심어보세요
        </p>
      </div>
      <Suspense fallback={<div className="animate-pulse h-96 bg-muted rounded-lg" />}>
        <NewConceptContent />
      </Suspense>
    </div>
  )
}
