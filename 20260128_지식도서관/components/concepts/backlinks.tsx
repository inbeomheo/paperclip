"use client"

import Link from "next/link"
import { ArrowLeft, Link2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CONCEPT_STATUS, RELATION_TYPES } from "@/lib/constants"
import type { ConceptStatus, RelationType } from "@/types"

interface BacklinkRelation {
  id: string
  relationType: string
  from: {
    id: string
    title: string
    status: string
    domain: string | null
  }
}

interface BacklinksProps {
  relations: BacklinkRelation[]
  currentTitle: string
}

export function Backlinks({ relations, currentTitle }: BacklinksProps) {
  if (relations.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <ArrowLeft className="h-5 w-5" />
            백링크
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            이 개념을 참조하는 다른 개념이 없습니다.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <ArrowLeft className="h-5 w-5" />
          백링크
          <span className="text-sm font-normal text-muted-foreground">
            ({relations.length}개)
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {relations.map((relation) => {
            const relationType = RELATION_TYPES[relation.relationType as RelationType]
            const status = CONCEPT_STATUS[relation.from.status as ConceptStatus]

            return (
              <li key={relation.id}>
                <Link
                  href={`/concepts/${relation.from.id}`}
                  className="flex items-center justify-between p-2 -mx-2 rounded-lg hover:bg-accent group"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Badge variant={relation.from.status as ConceptStatus} className="shrink-0">
                      {status?.label}
                    </Badge>
                    <span className="font-medium truncate">{relation.from.title}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
                    <Link2 className="h-3 w-3" />
                    <span>{relationType?.label || relation.relationType}</span>
                    <span>→ {currentTitle}</span>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
