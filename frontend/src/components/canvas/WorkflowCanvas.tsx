/**
 * Workflow Canvas Component
 * React Flow 기반 워크플로우 에디터 캔버스
 */

import { useCallback, useMemo, useRef } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  Panel,
  addEdge,
  useNodesState,
  useEdgesState,
  type Connection,
  type Edge,
  type Node,
  type NodeTypes,
  type OnConnect,
  type ReactFlowInstance,
} from 'reactflow';
import 'reactflow/dist/style.css';

import { nodeTypes } from '@/components/nodes';
import { useEditorStore } from '@/stores/editorStore';
import type { NodeData, EdgeData } from '@/types';

// Node type colors for MiniMap
const nodeColor = (node: Node) => {
  switch (node.type) {
    case 'agent':
      return '#3B82F6';
    case 'mcp':
      return '#8B5CF6';
    case 'tool':
      return '#22C55E';
    case 'prompt':
      return '#F59E0B';
    default:
      return '#6B7280';
  }
};

// Convert internal NodeData to React Flow Node
const toReactFlowNode = (node: NodeData): Node => ({
  id: node.id,
  type: node.type,
  position: node.position,
  data: node.data,
});

// Convert internal EdgeData to React Flow Edge
const toReactFlowEdge = (edge: EdgeData): Edge => ({
  id: edge.id,
  source: edge.source,
  target: edge.target,
  type: edge.type || 'default',
  label: edge.label,
  animated: true,
});

export default function WorkflowCanvas() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const reactFlowInstance = useRef<ReactFlowInstance | null>(null);

  // Editor store
  const {
    nodes: storeNodes,
    edges: storeEdges,
    addNode,
    addEdge: addStoreEdge,
    selectNode,
  } = useEditorStore();

  // Convert store data to React Flow format
  const initialNodes = useMemo(
    () => storeNodes.map(toReactFlowNode),
    [storeNodes]
  );
  const initialEdges = useMemo(
    () => storeEdges.map(toReactFlowEdge),
    [storeEdges]
  );

  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Handle connection
  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      if (connection.source && connection.target) {
        const newEdge: EdgeData = {
          id: `e${connection.source}-${connection.target}`,
          source: connection.source,
          target: connection.target,
        };
        addStoreEdge(newEdge);
        setEdges((eds) => addEdge(connection, eds));
      }
    },
    [addStoreEdge, setEdges]
  );

  // Handle node click
  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      selectNode(node.id);
    },
    [selectNode]
  );

  // Handle pane click (deselect)
  const onPaneClick = useCallback(() => {
    selectNode(null);
  }, [selectNode]);

  // Handle drag over for drop zone
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  // Handle drop to add new node
  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const type = event.dataTransfer.getData('application/reactflow');
      if (!type || !reactFlowInstance.current || !reactFlowWrapper.current) {
        return;
      }

      const bounds = reactFlowWrapper.current.getBoundingClientRect();
      const position = reactFlowInstance.current.project({
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      });

      const newNode: NodeData = {
        id: `${type}-${Date.now()}`,
        type: type as NodeData['type'],
        position,
        data: getDefaultNodeData(type as NodeData['type']),
      };

      addNode(newNode);
      setNodes((nds) => [...nds, toReactFlowNode(newNode)]);
    },
    [addNode, setNodes]
  );

  // Store React Flow instance
  const onInit = useCallback((instance: ReactFlowInstance) => {
    reactFlowInstance.current = instance;
  }, []);

  return (
    <div ref={reactFlowWrapper} className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onInit={onInit}
        nodeTypes={nodeTypes as NodeTypes}
        fitView
        snapToGrid
        snapGrid={[15, 15]}
        defaultEdgeOptions={{
          animated: true,
          style: { stroke: '#6B7280', strokeWidth: 2 },
        }}
      >
        <Background color="#E5E7EB" gap={15} />
        <Controls />
        <MiniMap nodeColor={nodeColor} maskColor="rgba(0, 0, 0, 0.1)" />

        {/* Toolbar Panel */}
        <Panel position="top-left" className="bg-white rounded-lg shadow-md p-2">
          <div className="flex gap-2">
            <NodeButton type="agent" label="에이전트" color="blue" />
            <NodeButton type="mcp" label="MCP" color="purple" />
            <NodeButton type="tool" label="도구" color="green" />
            <NodeButton type="prompt" label="프롬프트" color="amber" />
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}

// Default data for new nodes
function getDefaultNodeData(type: NodeData['type']): NodeData['data'] {
  switch (type) {
    case 'agent':
      return {
        type: 'agent',
        name: '새 에이전트',
        description: '',
        prompt: '',
        tools: [],
        model: 'sonnet',
      };
    case 'mcp':
      return {
        type: 'mcp',
        name: '새 MCP 서버',
        serverUrl: '',
        tools: [],
      };
    case 'tool':
      return {
        type: 'tool',
        name: '새 도구',
        toolType: 'Read',
      };
    case 'prompt':
      return {
        type: 'prompt',
        name: '새 프롬프트',
        content: '',
        variables: [],
      };
  }
}

// Draggable Node Button Component
interface NodeButtonProps {
  type: string;
  label: string;
  color: string;
}

function NodeButton({ type, label, color }: NodeButtonProps) {
  const onDragStart = (event: React.DragEvent) => {
    event.dataTransfer.setData('application/reactflow', type);
    event.dataTransfer.effectAllowed = 'move';
  };

  const colorClasses: Record<string, string> = {
    blue: 'bg-blue-100 text-blue-700 hover:bg-blue-200',
    purple: 'bg-purple-100 text-purple-700 hover:bg-purple-200',
    green: 'bg-green-100 text-green-700 hover:bg-green-200',
    amber: 'bg-amber-100 text-amber-700 hover:bg-amber-200',
  };

  return (
    <div
      draggable
      onDragStart={onDragStart}
      className={`
        px-3 py-1.5 rounded-md cursor-grab text-sm font-medium
        transition-colors duration-150
        ${colorClasses[color] || 'bg-gray-100 text-gray-700'}
      `}
    >
      {label}
    </div>
  );
}
