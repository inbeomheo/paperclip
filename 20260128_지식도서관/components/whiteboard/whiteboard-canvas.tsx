"use client"

import { useCallback, useState, useRef } from "react"
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Panel,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  ReactFlowProvider,
  NodeTypes,
  useReactFlow,
  MarkerType,
  Edge,
  Node,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import {
  Plus,
  Type,
  StickyNote,
  Image,
  Link as LinkIcon,
  Trash2,
  Save,
  Download,
} from "lucide-react"
import { Button } from "@/components/ui/button"

// 노드 타입 정의
interface TextNodeData {
  text: string
  color: string
}

interface NoteNodeData {
  content: string
  color: string
}

// 텍스트 노드 컴포넌트
function TextNode({ data, selected }: { data: TextNodeData; selected: boolean }) {
  const [isEditing, setIsEditing] = useState(false)
  const [text, setText] = useState(data.text)

  return (
    <div
      className={`px-4 py-2 rounded border-2 bg-background ${
        selected ? "border-primary" : "border-transparent"
      }`}
      onDoubleClick={() => setIsEditing(true)}
    >
      {isEditing ? (
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => {
            setIsEditing(false)
            data.text = text
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              setIsEditing(false)
              data.text = text
            }
          }}
          className="bg-transparent border-none outline-none text-lg font-medium"
          autoFocus
        />
      ) : (
        <span className="text-lg font-medium">{text || "텍스트 입력"}</span>
      )}
    </div>
  )
}

// 스티키 노트 컴포넌트
function StickyNoteNode({ data, selected }: { data: NoteNodeData; selected: boolean }) {
  const [isEditing, setIsEditing] = useState(false)
  const [content, setContent] = useState(data.content)

  const colors: Record<string, string> = {
    yellow: "bg-yellow-200 dark:bg-yellow-900/50",
    green: "bg-green-200 dark:bg-green-900/50",
    blue: "bg-blue-200 dark:bg-blue-900/50",
    pink: "bg-pink-200 dark:bg-pink-900/50",
    purple: "bg-purple-200 dark:bg-purple-900/50",
  }

  return (
    <div
      className={`w-48 h-48 p-3 rounded-lg shadow-md ${colors[data.color] || colors.yellow} ${
        selected ? "ring-2 ring-primary" : ""
      }`}
      onDoubleClick={() => setIsEditing(true)}
    >
      {isEditing ? (
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onBlur={() => {
            setIsEditing(false)
            data.content = content
          }}
          className="w-full h-full bg-transparent border-none outline-none resize-none text-sm"
          autoFocus
        />
      ) : (
        <p className="text-sm whitespace-pre-wrap">{content || "메모를 입력하세요"}</p>
      )}
    </div>
  )
}

const nodeTypes: NodeTypes = {
  text: TextNode,
  sticky: StickyNoteNode,
}

const NOTE_COLORS = ["yellow", "green", "blue", "pink", "purple"]

function WhiteboardInner() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [selectedColor, setSelectedColor] = useState("yellow")
  const reactFlowInstance = useReactFlow()
  const idCounter = useRef(1)

  const generateId = () => `node-${idCounter.current++}`

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            type: "smoothstep",
            animated: true,
            markerEnd: { type: MarkerType.ArrowClosed },
          },
          eds
        )
      )
    },
    [setEdges]
  )

  const addTextNode = useCallback(() => {
    const { x, y } = reactFlowInstance.screenToFlowPosition({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    })

    setNodes((nds) => [
      ...nds,
      {
        id: generateId(),
        type: "text",
        position: { x, y },
        data: { text: "새 텍스트", color: "#000" },
      },
    ])
  }, [reactFlowInstance, setNodes])

  const addStickyNote = useCallback(() => {
    const { x, y } = reactFlowInstance.screenToFlowPosition({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    })

    setNodes((nds) => [
      ...nds,
      {
        id: generateId(),
        type: "sticky",
        position: { x, y },
        data: { content: "", color: selectedColor },
      },
    ])
  }, [reactFlowInstance, setNodes, selectedColor])

  const deleteSelected = useCallback(() => {
    setNodes((nds) => nds.filter((n) => !n.selected))
    setEdges((eds) => eds.filter((e) => !e.selected))
  }, [setNodes, setEdges])

  const exportCanvas = useCallback(() => {
    const data = { nodes, edges }
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `whiteboard-${new Date().toISOString().split("T")[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
  }, [nodes, edges])

  return (
    <div className="h-full flex flex-col">
      {/* 툴바 */}
      <div className="flex items-center gap-4 p-2 bg-card rounded-lg border mb-4">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">추가:</span>
          <Button variant="outline" size="sm" onClick={addTextNode}>
            <Type className="h-4 w-4 mr-1" />
            텍스트
          </Button>
          <Button variant="outline" size="sm" onClick={addStickyNote}>
            <StickyNote className="h-4 w-4 mr-1" />
            메모
          </Button>
        </div>

        <div className="h-6 w-px bg-border" />

        {/* 색상 선택 */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">색상:</span>
          {NOTE_COLORS.map((color) => (
            <button
              key={color}
              onClick={() => setSelectedColor(color)}
              className={`w-6 h-6 rounded-full border-2 ${
                selectedColor === color ? "border-primary" : "border-transparent"
              }`}
              style={{
                backgroundColor:
                  color === "yellow"
                    ? "#fef08a"
                    : color === "green"
                    ? "#bbf7d0"
                    : color === "blue"
                    ? "#bfdbfe"
                    : color === "pink"
                    ? "#fbcfe8"
                    : "#e9d5ff",
              }}
            />
          ))}
        </div>

        <div className="h-6 w-px bg-border" />

        <Button variant="outline" size="sm" onClick={deleteSelected}>
          <Trash2 className="h-4 w-4 mr-1" />
          삭제
        </Button>

        <div className="flex-1" />

        <Button variant="outline" size="sm" onClick={exportCanvas}>
          <Download className="h-4 w-4 mr-1" />
          내보내기
        </Button>
      </div>

      {/* 캔버스 */}
      <div className="flex-1 rounded-lg border bg-card overflow-hidden">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
          snapToGrid
          snapGrid={[20, 20]}
        >
          <Background gap={20} />
          <Controls />
          <MiniMap />
          <Panel position="top-center" className="bg-muted/50 px-3 py-1 rounded-full">
            <span className="text-xs text-muted-foreground">
              더블클릭으로 편집 • 드래그로 연결 • Del로 삭제
            </span>
          </Panel>
        </ReactFlow>
      </div>
    </div>
  )
}

export function WhiteboardCanvas() {
  return (
    <ReactFlowProvider>
      <WhiteboardInner />
    </ReactFlowProvider>
  )
}
