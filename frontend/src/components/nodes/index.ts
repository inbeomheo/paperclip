/**
 * Custom Node Components
 */

export { default as AgentNode } from './AgentNode';
export { default as McpNode } from './McpNode';
export { default as ToolNode } from './ToolNode';
export { default as PromptNode } from './PromptNode';

import AgentNode from './AgentNode';
import McpNode from './McpNode';
import ToolNode from './ToolNode';
import PromptNode from './PromptNode';

export const nodeTypes = {
  agent: AgentNode,
  mcp: McpNode,
  tool: ToolNode,
  prompt: PromptNode,
};
