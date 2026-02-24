/**
 * ClaudeFlow - 템플릿 API 계약
 */

import type {
  Template,
  TemplateCreate,
  TemplateSummary,
  PaginatedResponse,
} from './types';

// ============================================
// API 엔드포인트 계약
// ============================================

/**
 * GET /api/templates
 *
 * 템플릿 갤러리 조회
 *
 * Query Parameters:
 *   - page?: number (default: 1)
 *   - page_size?: number (default: 20, max: 100)
 *   - category?: string (필터링)
 *   - search?: string (이름/설명 검색)
 *   - official_only?: boolean (공식 템플릿만)
 *   - sort_by?: 'created_at' | 'usage_count' | 'name' (default: 'usage_count')
 *   - sort_order?: 'asc' | 'desc' (default: 'desc')
 *
 * Response:
 *   - PaginatedResponse<TemplateSummary>
 */
export interface ListTemplatesQuery {
  page?: number;
  page_size?: number;
  category?: string;
  search?: string;
  official_only?: boolean;
  sort_by?: 'created_at' | 'usage_count' | 'name';
  sort_order?: 'asc' | 'desc';
}

export type ListTemplatesResponse = PaginatedResponse<TemplateSummary>;

/**
 * GET /api/templates/categories
 *
 * 템플릿 카테고리 목록 조회
 *
 * Response:
 *   - categories: string[]
 */
export interface ListCategoriesResponse {
  categories: string[];
}

/**
 * GET /api/templates/:id
 *
 * 템플릿 상세 조회
 *
 * Path Parameters:
 *   - id: UUID
 *
 * Response:
 *   - Template
 */
export type GetTemplateResponse = Template;

/**
 * POST /api/templates
 *
 * 새 템플릿 생성 (내 워크플로우를 템플릿으로 저장)
 *
 * Request:
 *   - TemplateCreate
 *
 * Response:
 *   - Template
 */
export type CreateTemplateRequest = TemplateCreate;
export type CreateTemplateResponse = Template;

/**
 * POST /api/templates/:id/use
 *
 * 템플릿으로 새 워크플로우 생성
 *
 * Path Parameters:
 *   - id: UUID
 *
 * Request:
 *   - name?: string (워크플로우 이름)
 *
 * Response:
 *   - workflow_id: UUID (생성된 워크플로우 ID)
 */
export interface UseTemplateRequest {
  name?: string;
}

export interface UseTemplateResponse {
  workflow_id: string;
}

/**
 * DELETE /api/templates/:id
 *
 * 내가 만든 템플릿 삭제
 *
 * Path Parameters:
 *   - id: UUID
 *
 * Response:
 *   - success: boolean
 */
export interface DeleteTemplateResponse {
  success: boolean;
}
