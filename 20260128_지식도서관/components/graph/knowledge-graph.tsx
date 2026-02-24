"use client"

import { useCallback, useMemo, useState, useEffect, useRef } from "react"
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Panel,
  useNodesState,
  useEdgesState,
  useReactFlow,
  Connection,
  MarkerType,
  ReactFlowProvider,
  NodeChange,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { Save, RotateCcw, Grid, Lock, Unlock, Search, Filter, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ConceptNode } from "./concept-node"
import { useConcepts } from "@/hooks/use-concepts"
import { useRelations, useCreateRelation } from "@/hooks/use-relations"
import { useCanvasLayout, useSaveCanvasLayout } from "@/hooks/use-canvas"
import { CONCEPT_STATUS, RELATION_TYPES } from "@/lib/constants"
import { generateGraphLayout } from "@/lib/utils"
import type { Concept, ConceptStatus, RelationType } from "@/types"

const nodeTypes = {
  concept: ConceptNode,
}

function KnowledgeGraphInner() {
  const { data: concepts = [] } = useConcepts()
  const { data: relations = [] } = useRelations()
  const { data: canvasLayout } = useCanvasLayout()
  const saveLayout = useSaveCanvasLayout()
  const createRelation = useCreateRelation()
  const reactFlowInstance = useReactFlow()

  const [selectedRelationType, setSelectedRelationType] =
    useState<RelationType>("is-a")
  const [canvasMode, setCanvasMode] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)

  // 필터/검색 상태
  const [searchQuery, setSearchQuery] = useState("")
  const [showFilters, setShowFilters] = useState(false)
  const [statusFilters, setStatusFilters] = useState<ConceptStatus[]>([])
  const [domainFilter, setDomainFilter] = useState<string>("")
  const searchRef = useRef<HTMLDivElement>(null)

  // 검색 드롭다운 외부 클릭 시 닫기
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchQuery("")
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // 고유 도메인 목록 추출
  const uniqueDomains = useMemo(() => {
    const domains = new Set<string>()
    concepts.forEach((c) => {
      if (c.domain) domains.add(c.domain)
    })
    return Array.from(domains).sort()
  }, [concepts])

  // 필터링된 개념
  const filteredConcepts = useMemo(() => {
    return concepts.filter((concept) => {
      // 상태 필터
      if (statusFilters.length > 0 && !statusFilters.includes(concept.status as ConceptStatus)) {
        return false
      }
      // 도메인 필터
      if (domainFilter && concept.domain !== domainFilter) {
        return false
      }
      return true
    })
  }, [concepts, statusFilters, domainFilter])

  // 필터링된 개념 ID 세트
  const filteredConceptIds = useMemo(
    () => new Set(filteredConcepts.map((c) => c.id)),
    [filteredConcepts]
  )

  // 검색 결과
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return []
    const query = searchQuery.toLowerCase()
    return filteredConcepts.filter((c) =>
      c.title.toLowerCase().includes(query)
    )
  }, [filteredConcepts, searchQuery])

  // 검색 결과 노드로 이동
  const handleSearchSelect = useCallback(
    (conceptId: string) => {
      const node = reactFlowInstance.getNode(conceptId)
      if (node) {
        reactFlowInstance.setCenter(node.position.x + 75, node.position.y + 40, {
          zoom: 1.5,
          duration: 500,
        })
      }
      setSearchQuery("")
    },
    [reactFlowInstance]
  )

  // 필터 초기화
  const handleClearFilters = useCallback(() => {
    setStatusFilters([])
    setDomainFilter("")
  }, [])

  // 상태 필터 토글
  const toggleStatusFilter = useCallback((status: ConceptStatus) => {
    setStatusFilters((prev) =>
      prev.includes(status)
        ? prev.filter((s) => s !== status)
        : [...prev, status]
    )
  }, [])

  // 노드 생성 (캔버스 레이아웃 또는 자동 레이아웃) - 필터링 적용
  const initialNodes = useMemo(() => {
    const savedPositions = canvasLayout?.positions || {}
    const autoPositions = generateGraphLayout(concepts, relations)

    return filteredConcepts.map((concept) => {
      // 저장된 위치가 있으면 사용, 없으면 자동 레이아웃
      const savedPos = savedPositions[concept.id]
      const autoPos = autoPositions.get(concept.id) || { x: 0, y: 0 }

      return {
        id: concept.id,
        type: "concept" as const,
        position: savedPos || autoPos,
        data: { concept },
      }
    })
  }, [concepts, filteredConcepts, relations, canvasLayout?.positions])

  // 엣지 생성 - 필터링된 노드 간의 관계만 표시
  const initialEdges = useMemo(() => {
    return relations
      .filter(
        (r) => filteredConceptIds.has(r.fromId) && filteredConceptIds.has(r.toId)
      )
      .map((relation) => ({
        id: relation.id,
        source: relation.fromId,
        target: relation.toId,
        type: "smoothstep" as const,
        animated: false,
        label: RELATION_TYPES[relation.relationType as RelationType]?.label,
        labelStyle: { fontSize: 10 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 15,
          height: 15,
        },
        style: { strokeWidth: 2 },
      }))
  }, [relations, filteredConceptIds])

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)

  // 노드/엣지 동기화
  useEffect(() => {
    setNodes(initialNodes)
    setHasChanges(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [concepts.length, relations.length, canvasLayout?.id, statusFilters, domainFilter])

  useEffect(() => {
    setEdges(initialEdges)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [relations.length, statusFilters, domainFilter])

  // 노드 드래그 완료시 변경 감지
  const handleNodesChange = useCallback(
    (changes: NodeChange<(typeof initialNodes)[number]>[]) => {
      onNodesChange(changes)
      // 드래그 종료시 변경 플래그
      const hasDrag = changes.some(
        (c) => c.type === "position" && "dragging" in c && c.dragging === false
      )
      if (hasDrag && canvasMode) {
        setHasChanges(true)
      }
    },
    [onNodesChange, canvasMode]
  )

  // 레이아웃 저장
  const handleSaveLayout = useCallback(async () => {
    const positions: Record<string, { x: number; y: number }> = {}
    nodes.forEach((node) => {
      positions[node.id] = {
        x: Math.round(node.position.x),
        y: Math.round(node.position.y),
      }
    })

    try {
      await saveLayout.mutateAsync({ positions })
      setHasChanges(false)
    } catch (error) {
      console.error("Failed to save layout:", error)
    }
  }, [nodes, saveLayout])

  // 레이아웃 초기화 - 필터링된 개념만 대상으로
  const handleResetLayout = useCallback(() => {
    const autoPositions = generateGraphLayout(filteredConcepts, relations)
    setNodes(
      filteredConcepts.map((concept) => ({
        id: concept.id,
        type: "concept" as const,
        position: autoPositions.get(concept.id) || { x: 0, y: 0 },
        data: { concept },
      }))
    )
    setHasChanges(true)
  }, [filteredConcepts, relations, setNodes])

  // 새 연결 생성
  const onConnect = useCallback(
    async (connection: Connection) => {
      if (!connection.source || !connection.target) return
      if (connection.source === connection.target) return

      try {
        await createRelation.mutateAsync({
          fromId: connection.source,
          toId: connection.target,
          relationType: selectedRelationType,
        })
      } catch (error) {
        console.error("Failed to create relation:", error)
      }
    },
    [createRelation, selectedRelationType]
  )

  const hasActiveFilters = statusFilters.length > 0 || domainFilter !== ""

  return (
    <div className="h-full flex flex-col">
      {/* 컨트롤 바 */}
      <div className="space-y-2 mb-4">
        {/* 상단: 검색 + 필터 + 캔버스 모드 */}
        <div className="flex items-center gap-4 p-2 bg-card rounded-lg border">
          {/* 검색 */}
          <div ref={searchRef} className="relative flex-1 max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="노드 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8"
            />
            {searchQuery && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-popover border rounded-md shadow-md z-50 max-h-48 overflow-auto">
                {searchResults.map((concept) => (
                  <button
                    key={concept.id}
                    onClick={() => handleSearchSelect(concept.id)}
                    className="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2"
                  >
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{
                        backgroundColor:
                          CONCEPT_STATUS[concept.status as ConceptStatus]?.color,
                      }}
                    />
                    <span>{concept.title}</span>
                    {concept.domain && (
                      <span className="text-xs text-muted-foreground ml-auto">
                        {concept.domain}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 필터 토글 */}
          <Button
            variant={showFilters ? "default" : "outline"}
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className="gap-1"
          >
            <Filter className="h-4 w-4" />
            필터
            {hasActiveFilters && (
              <span className="ml-1 px-1.5 py-0.5 text-xs bg-primary-foreground text-primary rounded-full">
                {statusFilters.length + (domainFilter ? 1 : 0)}
              </span>
            )}
          </Button>

          <div className="h-6 w-px bg-border" />

          {/* 캔버스 모드 컨트롤 */}
          <div className="flex items-center gap-2">
            <Button
              variant={canvasMode ? "default" : "outline"}
              size="sm"
              onClick={() => setCanvasMode(!canvasMode)}
            >
              {canvasMode ? (
                <Unlock className="h-4 w-4 mr-1" />
              ) : (
                <Lock className="h-4 w-4 mr-1" />
              )}
              {canvasMode ? "캔버스 모드" : "고정 모드"}
            </Button>

            {canvasMode && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleResetLayout}
                >
                  <RotateCcw className="h-4 w-4 mr-1" />
                  자동 배치
                </Button>
                <Button
                  variant={hasChanges ? "default" : "outline"}
                  size="sm"
                  onClick={handleSaveLayout}
                  disabled={!hasChanges || saveLayout.isPending}
                >
                  <Save className="h-4 w-4 mr-1" />
                  {saveLayout.isPending ? "저장 중..." : "저장"}
                </Button>
              </>
            )}
          </div>

          {/* 노드 수 표시 */}
          <span className="text-sm text-muted-foreground ml-auto">
            {filteredConcepts.length}/{concepts.length} 노드
          </span>
        </div>

        {/* 필터 패널 */}
        {showFilters && (
          <div className="flex items-center gap-4 p-3 bg-card rounded-lg border">
            {/* 상태 필터 */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">상태:</span>
              {Object.entries(CONCEPT_STATUS).map(([key, { label, color }]) => (
                <button
                  key={key}
                  onClick={() => toggleStatusFilter(key as ConceptStatus)}
                  className={`flex items-center gap-1.5 px-2 py-1 text-sm rounded-md border transition-colors ${
                    statusFilters.includes(key as ConceptStatus)
                      ? "border-primary bg-primary/10"
                      : "border-transparent hover:bg-secondary"
                  }`}
                >
                  <div
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  {label}
                </button>
              ))}
            </div>

            <div className="h-6 w-px bg-border" />

            {/* 도메인 필터 */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">도메인:</span>
              <select
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value)}
                className="h-8 px-2 text-sm rounded-md border bg-background"
              >
                <option value="">전체</option>
                {uniqueDomains.map((domain) => (
                  <option key={domain} value={domain}>
                    {domain}
                  </option>
                ))}
              </select>
            </div>

            {/* 필터 초기화 */}
            {hasActiveFilters && (
              <>
                <div className="h-6 w-px bg-border" />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearFilters}
                  className="text-muted-foreground"
                >
                  <X className="h-4 w-4 mr-1" />
                  초기화
                </Button>
              </>
            )}
          </div>
        )}

        {/* 하단: 관계 타입 선택 */}
        <div className="flex items-center gap-4 p-2 bg-card rounded-lg border">
          <span className="text-sm font-medium">연결 타입:</span>
          {Object.entries(RELATION_TYPES).map(([key, { label }]) => (
            <button
              key={key}
              onClick={() => setSelectedRelationType(key as RelationType)}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                selectedRelationType === key
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary hover:bg-secondary/80"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 그래프 */}
      <div className="flex-1 rounded-lg border bg-card overflow-hidden">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={handleNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          nodesDraggable={canvasMode}
          fitView
          attributionPosition="bottom-left"
        >
          <Background gap={canvasMode ? 20 : 40} />
          <Controls />
          <MiniMap
            nodeColor={(node) => {
              const concept = node.data?.concept as Concept | undefined
              if (!concept) return "#ccc"
              return CONCEPT_STATUS[concept.status as ConceptStatus]?.color || "#ccc"
            }}
            maskColor="rgba(0, 0, 0, 0.1)"
          />

          {/* 캔버스 모드 표시 */}
          {canvasMode && (
            <Panel position="top-center" className="bg-primary/10 px-3 py-1 rounded-full">
              <span className="text-xs text-primary font-medium flex items-center gap-1">
                <Grid className="h-3 w-3" />
                노드를 자유롭게 드래그하여 배치하세요
              </span>
            </Panel>
          )}
        </ReactFlow>
      </div>

      {/* 범례 */}
      <div className="flex items-center gap-4 mt-4 text-sm">
        <span className="text-muted-foreground">상태:</span>
        {Object.entries(CONCEPT_STATUS).map(([key, { label, color }]) => (
          <div key={key} className="flex items-center gap-1">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: color }}
            />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ReactFlowProvider로 감싸는 wrapper 컴포넌트
export function KnowledgeGraph() {
  return (
    <ReactFlowProvider>
      <KnowledgeGraphInner />
    </ReactFlowProvider>
  )
}
