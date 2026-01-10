/**
 * ClaudeFlow Type Definitions
 */

// User types
export interface User {
  id: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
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
  name: string;
  description: string;
  prompt: string;
  tools: string[];
  model: 'sonnet' | 'opus' | 'haiku';
}

export interface McpNodeData {
  name: string;
  serverUrl: string;
  tools: string[];
}

export interface ToolNodeData {
  name: string;
  type: 'Read' | 'Edit' | 'Write' | 'Bash' | 'Grep' | 'Glob';
}

export interface PromptNodeData {
  name: string;
  content: string;
  variables: string[];
}

// Edge types
export interface EdgeData {
  id: string;
  source: string;
  target: string;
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
