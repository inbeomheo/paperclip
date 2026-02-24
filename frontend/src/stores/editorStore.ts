import { create } from 'zustand';
import type { NodeData, EdgeData } from '@/types';

interface EditorState {
  // Workflow data
  workflowId: string | null;
  workflowName: string;
  nodes: NodeData[];
  edges: EdgeData[];

  // UI state
  selectedNodeId: string | null;
  isPanelOpen: boolean;
  isDirty: boolean;

  // Actions
  setWorkflow: (id: string | null, name: string) => void;
  setNodes: (nodes: NodeData[]) => void;
  setEdges: (edges: EdgeData[]) => void;
  addNode: (node: NodeData) => void;
  updateNode: (nodeId: string, data: Partial<NodeData['data']>) => void;
  removeNode: (nodeId: string) => void;
  addEdge: (edge: EdgeData) => void;
  removeEdge: (edgeId: string) => void;
  selectNode: (nodeId: string | null) => void;
  togglePanel: () => void;
  setDirty: (dirty: boolean) => void;
  reset: () => void;
}

const initialState = {
  workflowId: null,
  workflowName: '새 워크플로우',
  nodes: [],
  edges: [],
  selectedNodeId: null,
  isPanelOpen: false,
  isDirty: false,
};

export const useEditorStore = create<EditorState>((set) => ({
  ...initialState,

  setWorkflow: (workflowId, workflowName) =>
    set({ workflowId, workflowName, isDirty: false }),

  setNodes: (nodes) => set({ nodes, isDirty: true }),

  setEdges: (edges) => set({ edges, isDirty: true }),

  addNode: (node) =>
    set((state) => ({
      nodes: [...state.nodes, node],
      isDirty: true,
    })),

  updateNode: (nodeId, data) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === nodeId
          ? { ...node, data: { ...node.data, ...data } as typeof node.data }
          : node
      ),
      isDirty: true,
    })),

  removeNode: (nodeId) =>
    set((state) => ({
      nodes: state.nodes.filter((node) => node.id !== nodeId),
      edges: state.edges.filter(
        (edge) => edge.source !== nodeId && edge.target !== nodeId
      ),
      selectedNodeId:
        state.selectedNodeId === nodeId ? null : state.selectedNodeId,
      isDirty: true,
    })),

  addEdge: (edge) =>
    set((state) => ({
      edges: [...state.edges, edge],
      isDirty: true,
    })),

  removeEdge: (edgeId) =>
    set((state) => ({
      edges: state.edges.filter((edge) => edge.id !== edgeId),
      isDirty: true,
    })),

  selectNode: (selectedNodeId) =>
    set({ selectedNodeId, isPanelOpen: !!selectedNodeId }),

  togglePanel: () => set((state) => ({ isPanelOpen: !state.isPanelOpen })),

  setDirty: (isDirty) => set({ isDirty }),

  reset: () => set(initialState),
}));
