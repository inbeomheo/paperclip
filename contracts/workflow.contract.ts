/**
 * ClaudeFlow - 워크플로우 API 계약
 */

import type {
  Workflow,
  WorkflowCreate,
  WorkflowUpdate,
  WorkflowSummary,
  PaginatedResponse,
  ExportResult,
} from './types';

// ============================================
// API 엔드포인트 계약
// ============================================

/**
 * GET /api/workflows
 *
 * 내 워크플로우 목록 조회
 *
 * Query Parameters:
 *   - page?: number (default: 1)
 *   - page_size?: number (default: 20, max: 100)
 *   - sort_by?: 'created_at' | 'updated_at' | 'name' (default: 'updated_at')
 *   - sort_order?: 'asc' | 'desc' (default: 'desc')
 *
 * Response:
 *   - PaginatedResponse<WorkflowSummary>
 */
export interface ListWorkflowsQuery {
  page?: number;
  page_size?: number;
  sort_by?: 'created_at' | 'updated_at' | 'name';
  sort_order?: 'asc' | 'desc';
}

export type ListWorkflowsResponse = PaginatedResponse<WorkflowSummary>;

/**
 * POST /api/workflows
 *
 * 새 워크플로우 생성
 *
 * Request:
 *   - WorkflowCreate
 *
 * Response:
 *   - Workflow
 */
export type CreateWorkflowRequest = WorkflowCreate;
export type CreateWorkflowResponse = Workflow;

/**
 * GET /api/workflows/:id
 *
 * 워크플로우 상세 조회
 *
 * Path Parameters:
 *   - id: UUID
 *
 * Response:
 *   - Workflow
 */
export type GetWorkflowResponse = Workflow;

/**
 * PATCH /api/workflows/:id
 *
 * 워크플로우 수정
 *
 * Path Parameters:
 *   - id: UUID
 *
 * Request:
 *   - WorkflowUpdate
 *
 * Response:
 *   - Workflow
 */
export type UpdateWorkflowRequest = WorkflowUpdate;
export type UpdateWorkflowResponse = Workflow;

/**
 * DELETE /api/workflows/:id
 *
 * 워크플로우 삭제
 *
 * Path Parameters:
 *   - id: UUID
 *
 * Response:
 *   - success: boolean
 */
export interface DeleteWorkflowResponse {
  success: boolean;
}

/**
 * POST /api/workflows/:id/export
 *
 * 워크플로우를 마크다운으로 Export
 *
 * Path Parameters:
 *   - id: UUID
 *
 * Request:
 *   - format?: 'markdown' | 'zip' (default: 'zip')
 *
 * Response:
 *   - ExportResult
 */
export interface ExportWorkflowRequest {
  format?: 'markdown' | 'zip';
}

export type ExportWorkflowResponse = ExportResult;

/**
 * POST /api/workflows/:id/duplicate
 *
 * 워크플로우 복제
 *
 * Path Parameters:
 *   - id: UUID
 *
 * Request:
 *   - name?: string (새 이름, 기본값: "{원본이름} (복사)")
 *
 * Response:
 *   - Workflow
 */
export interface DuplicateWorkflowRequest {
  name?: string;
}

export type DuplicateWorkflowResponse = Workflow;

/**
 * POST /api/workflows/validate
 *
 * 워크플로우 유효성 검사
 *
 * Request:
 *   - nodes: NodeData[]
 *   - edges: EdgeData[]
 *
 * Response:
 *   - valid: boolean
 *   - errors: ValidationError[]
 */
export interface ValidateWorkflowRequest {
  nodes: Workflow['nodes'];
  edges: Workflow['edges'];
}

export interface ValidationError {
  type: 'error' | 'warning';
  node_id?: string;
  edge_id?: string;
  message: string;
  field?: string;
}

export interface ValidateWorkflowResponse {
  valid: boolean;
  errors: ValidationError[];
}
