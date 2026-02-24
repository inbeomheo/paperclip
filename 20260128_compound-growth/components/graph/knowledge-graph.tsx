"use client";

import { useCallback, useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ReactFlow,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  type Connection,
  type Edge,
  type Node,
  MarkerType,
  Panel,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Plus, Link as LinkIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { ConceptNode } from "./concept-node";
import { GraphFiltersPanel, DEFAULT_FILTERS, type GraphFilters } from "./graph-filters";
import { useConcepts, useRelations, useCreateRelation } from "@/hooks";
import { RELATION_TYPES } from "@/lib/constants";
import type { ConceptStatus, RelationType, Concept } from "@/types";

const nodeTypes = {
  concept: ConceptNode,
};

// 레이아웃 계산 함수
function calculateLayout(
  concepts: Concept[],
  layout: "grid" | "force" | "radial"
): { x: number; y: number }[] {
  const count = concepts.length;
  if (count === 0) return [];

  switch (layout) {
    case "grid": {
      const cols = Math.ceil(Math.sqrt(count));
      return concepts.map((_, index) => ({
        x: (index % cols) * 200 + 50,
        y: Math.floor(index / cols) * 120 + 50,
      }));
    }
    case "force": {
      // 간단한 원형 배치 (실제 포스 레이아웃은 더 복잡함)
      const radius = Math.max(200, count * 30);
      return concepts.map((_, index) => {
        const angle = (2 * Math.PI * index) / count;
        return {
          x: Math.cos(angle) * radius + radius + 100,
          y: Math.sin(angle) * radius + radius + 100,
        };
      });
    }
    case "radial": {
      // 중심에서 방사형 배치
      const centerX = 400;
      const centerY = 300;

      return concepts.map((_, index) => {
        const layer = Math.floor(Math.sqrt(index));
        const countInLayer = (layer + 1) * 4;
        const indexInLayer = index - layer * layer;
        const angle = (2 * Math.PI * indexInLayer) / countInLayer;
        const radius = (layer + 1) * 120;

        return {
          x: Math.cos(angle) * radius + centerX,
          y: Math.sin(angle) * radius + centerY,
        };
      });
    }
    default:
      return concepts.map(() => ({ x: 0, y: 0 }));
  }
}

export function KnowledgeGraph() {
  const router = useRouter();
  const { data: concepts } = useConcepts();
  const { data: relations } = useRelations();
  const createRelation = useCreateRelation();

  const [selectedNodes, setSelectedNodes] = useState<string[]>([]);
  const [relationType, setRelationType] = useState<RelationType>("is-a");
  const [filters, setFilters] = useState<GraphFilters>(DEFAULT_FILTERS);

  // 필터링된 개념 목록
  const filteredConcepts = useMemo(() => {
    if (!concepts) return [];

    return concepts.filter((concept) => {
      // 상태 필터
      if (filters.statuses.length > 0 && !filters.statuses.includes(concept.status as ConceptStatus)) {
        return false;
      }

      // 도메인 필터
      if (filters.domains.length > 0 && (!concept.domain || !filters.domains.includes(concept.domain))) {
        return false;
      }

      // 고아 노드 필터
      if (!filters.showOrphans && relations) {
        const hasRelation = relations.some(
          (r) => r.fromId === concept.id || r.toId === concept.id
        );
        if (!hasRelation) return false;
      }

      return true;
    });
  }, [concepts, relations, filters]);

  // 필터링된 관계 목록
  const filteredRelations = useMemo(() => {
    if (!relations) return [];

    const conceptIds = new Set(filteredConcepts.map((c) => c.id));

    return relations.filter((relation) => {
      // 관계 타입 필터
      if (
        filters.relationTypes.length > 0 &&
        !filters.relationTypes.includes(relation.relationType as RelationType)
      ) {
        return false;
      }

      // 양쪽 노드가 모두 표시되는 경우만
      return conceptIds.has(relation.fromId) && conceptIds.has(relation.toId);
    });
  }, [relations, filteredConcepts, filters]);

  const initialNodes: Node[] = useMemo(() => {
    if (!filteredConcepts.length) return [];

    const positions = calculateLayout(filteredConcepts, filters.layout);

    return filteredConcepts.map((concept, index) => ({
      id: concept.id,
      type: "concept",
      position: positions[index],
      data: {
        label: concept.title,
        status: concept.status as ConceptStatus,
        concept,
      },
    }));
  }, [filteredConcepts, filters.layout]);

  const initialEdges: Edge[] = useMemo(() => {
    if (!filteredRelations.length) return [];

    return filteredRelations.map((relation) => {
      const typeInfo = RELATION_TYPES[relation.relationType as RelationType];
      return {
        id: relation.id,
        source: relation.fromId,
        target: relation.toId,
        type: "smoothstep",
        label: relation.label || typeInfo.label,
        labelStyle: { fontSize: 10 },
        style: { stroke: typeInfo.color },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: typeInfo.color,
        },
      };
    });
  }, [filteredRelations]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // 필터 변경 시 노드/엣지 업데이트
  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  const onConnect = useCallback(
    (params: Connection) => {
      if (!params.source || !params.target) return;
      const typeInfo = RELATION_TYPES[relationType];

      createRelation.mutate(
        {
          fromId: params.source,
          toId: params.target,
          relationType,
        },
        {
          onSuccess: (newRelation) => {
            setEdges((eds) =>
              addEdge(
                {
                  ...params,
                  id: newRelation.id,
                  type: "smoothstep",
                  label: typeInfo.label,
                  labelStyle: { fontSize: 10 },
                  style: { stroke: typeInfo.color },
                  markerEnd: {
                    type: MarkerType.ArrowClosed,
                    color: typeInfo.color,
                  },
                },
                eds
              )
            );
          },
        }
      );
    },
    [relationType, createRelation, setEdges]
  );

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNodes((prev) => {
      if (prev.includes(node.id)) {
        return prev.filter((id) => id !== node.id);
      }
      return [...prev.slice(-1), node.id];
    });
  }, []);

  const onNodeDoubleClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      router.push(`/concepts/${node.id}`);
    },
    [router]
  );

  const handleCreateConnection = async () => {
    if (selectedNodes.length !== 2) return;

    await createRelation.mutateAsync({
      fromId: selectedNodes[0],
      toId: selectedNodes[1],
      relationType,
    });
    setSelectedNodes([]);
  };

  return (
    <div className="h-[calc(100vh-200px)] border rounded-lg bg-white dark:bg-gray-900">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onNodeDoubleClick={onNodeDoubleClick}
        nodeTypes={nodeTypes}
        fitView
        className="bg-gray-50 dark:bg-gray-900"
      >
        <Controls />
        <Background />
        <Panel position="top-left">
          <Card className="w-64 dark:bg-gray-800 dark:border-gray-700">
            <CardHeader className="py-3">
              <CardTitle className="text-sm dark:text-white">연결 만들기</CardTitle>
            </CardHeader>
            <CardContent className="py-2 space-y-2">
              <Select
                value={relationType}
                onChange={(e) => setRelationType(e.target.value as RelationType)}
              >
                {Object.entries(RELATION_TYPES).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value.label}
                  </option>
                ))}
              </Select>
              <p className="text-xs text-gray-500">
                {selectedNodes.length === 0 && "노드 2개를 선택하세요"}
                {selectedNodes.length === 1 && "노드 1개 더 선택하세요"}
                {selectedNodes.length === 2 && "연결 준비 완료!"}
              </p>
              <Button
                size="sm"
                className="w-full"
                disabled={selectedNodes.length !== 2 || createRelation.isPending}
                onClick={handleCreateConnection}
              >
                <LinkIcon className="h-4 w-4 mr-1" />
                연결
              </Button>
            </CardContent>
          </Card>
        </Panel>
        <Panel position="top-right" className="space-y-2">
          <Button onClick={() => router.push("/concepts")} size="sm">
            <Plus className="h-4 w-4 mr-1" />
            새 개념
          </Button>
          <GraphFiltersPanel filters={filters} onChange={setFilters} />
        </Panel>
      </ReactFlow>
    </div>
  );
}
