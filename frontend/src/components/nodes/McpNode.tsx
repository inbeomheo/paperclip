/**
 * MCP Node Component
 * Model Context Protocol 서버를 나타내는 노드
 */

import { memo } from 'react';
import { Handle, Position, type NodeProps } from 'reactflow';
import type { McpNodeData } from '@/types';

interface McpNodeProps extends NodeProps {
  data: McpNodeData;
}

const McpNode = memo(({ data, selected }: McpNodeProps) => {
  return (
    <div
      className={`
        min-w-[180px] rounded-lg border-2 bg-white shadow-md
        ${selected ? 'border-purple-500 shadow-lg' : 'border-gray-200'}
      `}
    >
      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !bg-gray-400"
      />

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 bg-purple-50 rounded-t-lg border-b border-gray-200">
        <div className="w-6 h-6 rounded bg-purple-500 flex items-center justify-center">
          <svg
            className="w-4 h-4 text-white"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01"
            />
          </svg>
        </div>
        <span className="font-semibold text-gray-800 truncate">{data.name}</span>
      </div>

      {/* Body */}
      <div className="px-3 py-2 space-y-2">
        {/* Server URL */}
        <div className="flex items-center gap-1">
          <span className="text-xs text-gray-400">서버:</span>
          <span className="text-xs text-gray-600 truncate max-w-[120px]">
            {data.serverUrl || '미설정'}
          </span>
        </div>

        {/* Tools */}
        {data.tools && data.tools.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {data.tools.slice(0, 3).map((tool) => (
              <span
                key={tool}
                className="text-xs px-1.5 py-0.5 bg-purple-100 rounded text-purple-600"
              >
                {tool}
              </span>
            ))}
            {data.tools.length > 3 && (
              <span className="text-xs px-1.5 py-0.5 bg-purple-100 rounded text-purple-400">
                +{data.tools.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-3 !h-3 !bg-purple-500"
      />
    </div>
  );
});

McpNode.displayName = 'McpNode';

export default McpNode;
