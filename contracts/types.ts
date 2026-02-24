/**
 * ClaudeFlow - 공통 타입 정의
 * 백엔드(Pydantic)와 프론트엔드(TypeScript)에서 공유하는 계약
 */

// ============================================
// 기본 타입
// ============================================

export type UUID = string;
export type ISODateTime = string;

// ============================================
// 사용자 (User)
// ============================================

export interface User {
  id: UUID;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

export interface UserCreate {
  email: string;
  display_name?: string;
  avatar_url?: string;
}

export interface UserUpdate {
  display_name?: string;
  avatar_url?: string;
}

// ============================================
// 워크플로우 (Workflow)
// ============================================

export interface Workflow {
  id: UUID;
  user_id: UUID;
  name: string;
  description: string | null;
  nodes: NodeData[];
  edges: EdgeData[];
  is_public: boolean;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

export interface WorkflowCreate {
  name?: string;
  description?: string;
  nodes?: NodeData[];
  edges?: EdgeData[];
  is_public?: boolean;
}

export interface WorkflowUpdate {
  name?: string;
  description?: string;
  nodes?: NodeData[];
  edges?: EdgeData[];
  is_public?: boolean;
}

export interface WorkflowSummary {
  id: UUID;
  name: string;
  description: string | null;
  node_count: number;
  is_public: boolean;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

// ============================================
// 노드 (Node)
// ============================================

export type NodeType = 'agent' | 'mcp' | 'tool' | 'prompt';

export interface Position {
  x: number;
  y: number;
}

export interface NodeData {
  id: string;
  type: NodeType;
  position: Position;
  data: AgentNodeData | McpNodeData | ToolNodeData | PromptNodeData;
}

export interface AgentNodeData {
  type: 'agent';
  name: string;
  description: string;
  prompt: string;
  tools: string[];
  model: 'sonnet' | 'opus' | 'haiku';
}

export interface McpNodeData {
  type: 'mcp';
  name: string;
  server_url: string;
  tools: string[];
}

export interface ToolNodeData {
  type: 'tool';
  name: string;
  tool_type: 'Read' | 'Edit' | 'Write' | 'Bash' | 'Grep' | 'Glob' | 'WebFetch' | 'WebSearch';
}

export interface PromptNodeData {
  type: 'prompt';
  name: string;
  content: string;
  variables: string[];
}

// ============================================
// 엣지 (Edge)
// ============================================

export interface EdgeData {
  id: string;
  source: string;
  target: string;
  source_handle?: string;
  target_handle?: string;
  label?: string;
}

// ============================================
// 템플릿 (Template)
// ============================================

export interface Template {
  id: UUID;
  name: string;
  description: string | null;
  category: string;
  nodes: NodeData[];
  edges: EdgeData[];
  usage_count: number;
  is_official: boolean;
  created_by: UUID | null;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

export interface TemplateCreate {
  name: string;
  description?: string;
  category?: string;
  nodes: NodeData[];
  edges: EdgeData[];
}

export interface TemplateSummary {
  id: UUID;
  name: string;
  description: string | null;
  category: string;
  node_count: number;
  usage_count: number;
  is_official: boolean;
}

// ============================================
// 프롬프트 템플릿 (Prompt Template)
// ============================================

export interface PromptTemplate {
  id: UUID;
  user_id: UUID | null;
  name: string;
  content: string;
  variables: string[];
  is_public: boolean;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

export interface PromptTemplateCreate {
  name: string;
  content: string;
  variables?: string[];
  is_public?: boolean;
}

export interface PromptTemplateUpdate {
  name?: string;
  content?: string;
  variables?: string[];
  is_public?: boolean;
}

// ============================================
// API 응답 타입
// ============================================

export interface ApiError {
  error: string;
  detail?: string;
  code?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// ============================================
// Export 타입
// ============================================

export interface ExportResult {
  filename: string;
  content: string;
  files: ExportFile[];
}

export interface ExportFile {
  path: string;
  content: string;
}
