"use client";

import { memo } from "react";
import { Handle, Position } from "@xyflow/react";
import { CONCEPT_STATUS } from "@/lib/constants";
import type { ConceptStatus, Concept } from "@/types";

interface ConceptNodeData {
  label: string;
  status: ConceptStatus;
  concept: Concept;
}

interface ConceptNodeProps {
  data: ConceptNodeData;
  selected?: boolean;
}

function ConceptNodeComponent({ data, selected }: ConceptNodeProps) {
  const statusInfo = CONCEPT_STATUS[data.status];

  return (
    <div
      className={`px-4 py-2 rounded-lg border-2 shadow-sm transition-all ${
        selected ? "border-blue-500 shadow-md" : "border-gray-200"
      } ${statusInfo.bgColor}`}
    >
      <Handle type="target" position={Position.Top} className="!bg-gray-400" />
      <div className="text-center">
        <p className={`font-medium ${statusInfo.textColor}`}>{data.label}</p>
        <p className="text-xs text-gray-500 mt-1">{statusInfo.label}</p>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-gray-400" />
    </div>
  );
}

export const ConceptNode = memo(ConceptNodeComponent);
