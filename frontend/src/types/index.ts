/**
 * ClaudeFlow Type Definitions
 */

// User types
export interface User {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  provider: 'google' | 'github';
  created_at: string;
  updated_at: string;
}

// Workflow types
export interface Workflow {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  nodes: NodeData[];
  edges: EdgeData[];
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

// Node types for React Flow
export interface NodeData {
  id: string;
  type: 'agent' | 'mcp' | 'tool' | 'prompt';
  position: { x: number; y: number };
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
  serverUrl: string;
  tools: string[];
}

export interface ToolNodeData {
  type: 'tool';
  name: string;
  toolType: 'Read' | 'Edit' | 'Write' | 'Bash' | 'Grep' | 'Glob';
}

export interface PromptNodeData {
  type: 'prompt';
  name: string;
  content: string;
  variables: string[];
}

// Edge types
export interface EdgeData {
  id: string;
  source: string;
  target: string;
  type?: string;
  label?: string;
}

// Template types
export interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  nodes: NodeData[];
  edges: EdgeData[];
  usageCount: number;
  createdAt: string;
}

// API Response types
export interface ApiResponse<T> {
  data: T;
  error: string | null;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
