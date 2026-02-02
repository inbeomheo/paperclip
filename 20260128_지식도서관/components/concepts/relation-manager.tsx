"use client"

import { useState } from "react"
import Link from "next/link"
import { Plus, X, ArrowRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useConcepts } from "@/hooks/use-concepts"
import { useCreateRelation, useDeleteRelation } from "@/hooks/use-relations"
import { RELATION_TYPES } from "@/lib/constants"
import type { Concept, RelationType } from "@/types"

interface RelationData {
  id: string
  direction: "from" | "to"
  relationType: string
  target: Concept
}

interface RelationManagerProps {
  conceptId: string
  conceptTitle: string
  relations: RelationData[]
}

export function RelationManager({
  conceptId,
  conceptTitle,
  relations,
}: RelationManagerProps) {
  const [isAdding, setIsAdding] = useState(false)
  const [targetId, setTargetId] = useState("")
  const [relationType, setRelationType] = useState<RelationType>("is-a")

  const { data: allConcepts } = useConcepts()
  const createMutation = useCreateRelation()
  const deleteMutation = useDeleteRelation()

  // 현재 개념과 이미 연결된 개념 제외
  const availableConcepts = allConcepts?.filter(
    (c) =>
      c.id !== conceptId &&
      !relations.some((r) => r.target.id === c.id)
  ) || []

  const handleAdd = async () => {
    if (!targetId) return

    try {
      await createMutation.mutateAsync({
        fromId: conceptId,
        toId: targetId,
        relationType,
      })
      setIsAdding(false)
      setTargetId("")
      setRelationType("is-a")
    } catch (error) {
      console.error("Failed to create relation:", error)
    }
  }

  const handleDelete = async (relationId: string) => {
    if (!confirm("이 연결을 삭제하시겠습니까?")) return

    try {
      await deleteMutation.mutateAsync(relationId)
    } catch (error) {
      console.error("Failed to delete relation:", error)
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">연결된 개념</CardTitle>
        {!isAdding && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsAdding(true)}
            className="gap-1"
          >
            <Plus className="h-4 w-4" />
            연결 추가
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 새 연결 추가 폼 */}
        {isAdding && (
          <div className="p-4 border rounded-lg bg-muted/50 space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{conceptTitle}</span>
              <ArrowRight className="h-4 w-4" />
              <span>?</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">대상 개념</label>
                <Select
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                >
                  <option value="">선택하세요</option>
                  {availableConcepts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">관계 유형</label>
                <Select
                  value={relationType}
                  onChange={(e) => setRelationType(e.target.value as RelationType)}
                >
                  {Object.entries(RELATION_TYPES).map(([key, { label }]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsAdding(false)
                  setTargetId("")
                }}
              >
                취소
              </Button>
              <Button
                size="sm"
                onClick={handleAdd}
                disabled={!targetId || createMutation.isPending}
              >
                {createMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    추가 중...
                  </>
                ) : (
                  "추가"
                )}
              </Button>
            </div>
          </div>
        )}

        {/* 기존 연결 목록 */}
        {relations.length === 0 && !isAdding ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            아직 연결된 개념이 없습니다.
          </p>
        ) : (
          <ul className="space-y-2">
            {relations.map((rel) => (
              <li
                key={rel.id}
                className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 group"
              >
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground text-sm">
                    {rel.direction === "from" ? "→" : "←"}
                  </span>
                  <Link
                    href={`/concepts/${rel.target.id}`}
                    className="text-primary hover:underline"
                  >
                    {rel.target.title}
                  </Link>
                  <span className="text-xs text-muted-foreground px-2 py-0.5 bg-secondary rounded">
                    {RELATION_TYPES[rel.relationType as RelationType]?.label}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => handleDelete(rel.id)}
                  disabled={deleteMutation.isPending}
                >
                  <X className="h-4 w-4 text-destructive" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
