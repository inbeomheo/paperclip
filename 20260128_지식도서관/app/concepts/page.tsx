"use client"

import { Suspense, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Plus, Filter } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { ConceptCard } from "@/components/concepts/concept-card"
import { useConcepts } from "@/hooks/use-concepts"
import { CONCEPT_STATUS, COMMON_DOMAINS } from "@/lib/constants"

function ConceptsContent() {
  const searchParams = useSearchParams()
  const searchQuery = searchParams.get("search") || ""

  const [statusFilter, setStatusFilter] = useState("")
  const [domainFilter, setDomainFilter] = useState("")

  const { data: concepts, isLoading } = useConcepts({
    search: searchQuery,
    status: statusFilter,
    domain: domainFilter,
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">개념 노트</h1>
          <p className="text-muted-foreground">
            지식의 씨앗을 심고 키워보세요
          </p>
        </div>
        <Link href="/concepts/new">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            새 개념
          </Button>
        </Link>
      </div>

      {/* 필터 */}
      <div className="flex items-center gap-4">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-32"
        >
          <option value="">모든 상태</option>
          {Object.entries(CONCEPT_STATUS).map(([key, { label }]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </Select>
        <Select
          value={domainFilter}
          onChange={(e) => setDomainFilter(e.target.value)}
          className="w-32"
        >
          <option value="">모든 도메인</option>
          {COMMON_DOMAINS.map((domain) => (
            <option key={domain} value={domain}>
              {domain}
            </option>
          ))}
        </Select>
        {searchQuery && (
          <span className="text-sm text-muted-foreground">
            &quot;{searchQuery}&quot; 검색 결과
          </span>
        )}
      </div>

      {/* 목록 */}
      {isLoading ? (
        <div className="text-center py-10 text-muted-foreground">
          로딩 중...
        </div>
      ) : concepts?.length === 0 ? (
        <div className="text-center py-10">
          <p className="text-muted-foreground mb-4">
            아직 등록된 개념이 없습니다.
          </p>
          <Link href="/concepts/new">
            <Button variant="outline">첫 번째 개념 추가하기</Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {concepts?.map((concept) => (
            <ConceptCard key={concept.id} concept={concept} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function ConceptsPage() {
  return (
    <Suspense fallback={<div className="text-center py-10">로딩 중...</div>}>
      <ConceptsContent />
    </Suspense>
  )
}
