"use client"

import { memo } from "react"
import { Handle, Position } from "@xyflow/react"
import { CONCEPT_STATUS } from "@/lib/constants"
import type { Concept, ConceptStatus } from "@/types"

interface ConceptNodeData {
  concept: Concept
}

function ConceptNodeComponent({ data }: { data: ConceptNodeData }) {
  const { concept } = data
  const status = CONCEPT_STATUS[concept.status as ConceptStatus]

  return (
    <div
      className="px-4 py-2 rounded-lg border-2 bg-card shadow-sm min-w-[120px] max-w-[200px]"
      style={{ borderColor: status?.color }}
    >
      <Handle type="target" position={Position.Top} className="!bg-primary" />

      <div className="text-center">
        <div
          className="w-3 h-3 rounded-full mx-auto mb-1"
          style={{ backgroundColor: status?.color }}
        />
        <p className="font-medium text-sm truncate">{concept.title}</p>
        {concept.domain && (
          <p className="text-xs text-muted-foreground truncate">
            {concept.domain}
          </p>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-primary"
      />
    </div>
  )
}

export const ConceptNode = memo(ConceptNodeComponent)
