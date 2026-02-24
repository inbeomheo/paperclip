"use client"

import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { PinButton } from "@/components/ui/pin-button"
import { CONCEPT_STATUS } from "@/lib/constants"
import { formatRelativeDate } from "@/lib/utils"
import type { Concept, ConceptStatus } from "@/types"

interface ConceptCardProps {
  concept: Concept & { isPinned?: boolean }
}

export function ConceptCard({ concept }: ConceptCardProps) {
  const status = CONCEPT_STATUS[concept.status as ConceptStatus]

  return (
    <Link href={`/concepts/${concept.id}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-lg line-clamp-1">
              {concept.title}
            </CardTitle>
            <div className="flex items-center gap-1">
              <PinButton
                conceptId={concept.id}
                isPinned={concept.isPinned ?? false}
              />
              <Badge variant={concept.status as ConceptStatus}>
                {status?.label}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {concept.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
              {concept.description}
            </p>
          )}
          {concept.definitionL5 && (
            <p className="text-sm italic text-muted-foreground line-clamp-2 mb-2">
              &ldquo;{concept.definitionL5}&rdquo;
            </p>
          )}
          <div className="flex items-center justify-between text-xs text-muted-foreground mt-3">
            {concept.domain && (
              <span className="bg-secondary px-2 py-0.5 rounded">
                {concept.domain}
              </span>
            )}
            <span>{formatRelativeDate(concept.updatedAt)}</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
