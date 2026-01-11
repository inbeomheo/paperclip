/**
 * Workflow Hook
 * 워크플로우 CRUD 작업을 위한 훅
 */

import { useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { useEditorStore } from '@/stores/editorStore';
import type { Workflow, NodeData, EdgeData, PaginatedResponse } from '@/types';

interface WorkflowSummary {
  id: string;
  name: string;
  description: string | null;
  node_count: number;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

interface UseWorkflowReturn {
  // State
  loading: boolean;
  error: string | null;

  // Actions
  listWorkflows: (page?: number, pageSize?: number) => Promise<PaginatedResponse<WorkflowSummary>>;
  getWorkflow: (id: string) => Promise<Workflow | null>;
  createWorkflow: (name?: string, description?: string) => Promise<Workflow | null>;
  saveWorkflow: () => Promise<Workflow | null>;
  deleteWorkflow: (id: string) => Promise<boolean>;
  exportWorkflow: (id: string, format?: string) => Promise<ExportResult | null>;
  validateWorkflow: (id: string) => Promise<ValidationResult | null>;
}

interface ExportResult {
  filename: string;
  files: Array<{ path: string; content: string }>;
}

interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

// Convert snake_case API response to camelCase
function toWorkflow(data: Record<string, unknown>): Workflow {
  return {
    id: data.id as string,
    userId: data.user_id as string,
    name: data.name as string,
    description: data.description as string | null,
    nodes: (data.nodes as NodeData[]) || [],
    edges: (data.edges as EdgeData[]) || [],
    isPublic: data.is_public as boolean,
    createdAt: data.created_at as string,
    updatedAt: data.updated_at as string,
  };
}

export function useWorkflow(): UseWorkflowReturn {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    workflowId,
    workflowName,
    nodes,
    edges,
    setWorkflow,
    setNodes,
    setEdges,
    setDirty,
  } = useEditorStore();

  // List all workflows
  const listWorkflows = useCallback(
    async (page = 1, pageSize = 20): Promise<PaginatedResponse<WorkflowSummary>> => {
      setLoading(true);
      setError(null);

      try {
        const response = await api.get<PaginatedResponse<WorkflowSummary>>(
          `/workflows?page=${page}&page_size=${pageSize}`
        );
        return response;
      } catch (err) {
        const message = err instanceof Error ? err.message : '목록을 불러오는데 실패했습니다';
        setError(message);
        return { items: [], total: 0, page, pageSize, totalPages: 0 };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Get a single workflow and load into editor
  const getWorkflow = useCallback(
    async (id: string): Promise<Workflow | null> => {
      setLoading(true);
      setError(null);

      try {
        const data = await api.get<Record<string, unknown>>(`/workflows/${id}`);
        const workflow = toWorkflow(data);

        // Load into editor store
        setWorkflow(workflow.id, workflow.name);
        setNodes(workflow.nodes);
        setEdges(workflow.edges);
        setDirty(false);

        return workflow;
      } catch (err) {
        const message = err instanceof Error ? err.message : '워크플로우를 불러오는데 실패했습니다';
        setError(message);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [setWorkflow, setNodes, setEdges, setDirty]
  );

  // Create a new workflow
  const createWorkflow = useCallback(
    async (name?: string, description?: string): Promise<Workflow | null> => {
      setLoading(true);
      setError(null);

      try {
        const data = await api.post<Record<string, unknown>>('/workflows', {
          name,
          description,
        });
        const workflow = toWorkflow(data);

        // Load into editor store
        setWorkflow(workflow.id, workflow.name);
        setNodes(workflow.nodes);
        setEdges(workflow.edges);
        setDirty(false);

        return workflow;
      } catch (err) {
        const message = err instanceof Error ? err.message : '워크플로우 생성에 실패했습니다';
        setError(message);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [setWorkflow, setNodes, setEdges, setDirty]
  );

  // Save current workflow state
  const saveWorkflow = useCallback(async (): Promise<Workflow | null> => {
    if (!workflowId) {
      // Create new if no ID
      return createWorkflow(workflowName);
    }

    setLoading(true);
    setError(null);

    try {
      const data = await api.patch<Record<string, unknown>>(`/workflows/${workflowId}`, {
        name: workflowName,
        nodes,
        edges,
      });
      const workflow = toWorkflow(data);
      setDirty(false);
      return workflow;
    } catch (err) {
      const message = err instanceof Error ? err.message : '저장에 실패했습니다';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [workflowId, workflowName, nodes, edges, setDirty, createWorkflow]);

  // Delete a workflow
  const deleteWorkflow = useCallback(async (id: string): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      await api.delete(`/workflows/${id}`);
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : '삭제에 실패했습니다';
      setError(message);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  // Export workflow
  const exportWorkflow = useCallback(
    async (id: string, format = 'markdown'): Promise<ExportResult | null> => {
      setLoading(true);
      setError(null);

      try {
        const result = await api.post<ExportResult>(`/workflows/${id}/export`, {
          format,
        });
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : '내보내기에 실패했습니다';
        setError(message);
        return null;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Validate workflow
  const validateWorkflow = useCallback(
    async (id: string): Promise<ValidationResult | null> => {
      setLoading(true);
      setError(null);

      try {
        const result = await api.post<ValidationResult>(`/workflows/${id}/validate`);
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : '유효성 검사에 실패했습니다';
        setError(message);
        return null;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return {
    loading,
    error,
    listWorkflows,
    getWorkflow,
    createWorkflow,
    saveWorkflow,
    deleteWorkflow,
    exportWorkflow,
    validateWorkflow,
  };
}
