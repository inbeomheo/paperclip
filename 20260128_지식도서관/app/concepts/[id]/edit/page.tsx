"use client"

import { useParams } from "next/navigation"
import { useConcept } from "@/hooks/use-concepts"
import { ConceptForm } from "@/components/concepts/concept-form"

export default function EditConceptPage() {
  const params = useParams()
  const id = params.id as string
  const { data: concept, isLoading } = useConcept(id)

  if (isLoading) {
    return <div className="text-center py-10">로딩 중...</div>
  }

  if (!concept) {
    return <div className="text-center py-10">개념을 찾을 수 없습니다.</div>
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">개념 수정</h1>
        <p className="text-muted-foreground">
          &quot;{concept.title}&quot; 수정하기
        </p>
      </div>
      <ConceptForm concept={concept} />
    </div>
  )
}
