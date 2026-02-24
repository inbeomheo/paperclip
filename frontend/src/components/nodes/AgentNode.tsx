/**
 * Agent Node Component
 * Claude Code 서브 에이전트를 나타내는 노드
 */

import { memo } from 'react';
import { Handle, Position, type NodeProps } from 'reactflow';
import type { AgentNodeData } from '@/types';

interface AgentNodeProps extends NodeProps {
  data: AgentNodeData;
}

const AgentNode = memo(({ data, selected }: AgentNodeProps) => {
  const modelColors = {
    sonnet: 'bg-blue-500',
    opus: 'bg-purple-500',
    haiku: 'bg-green-500',
  };

  return (
    <div
      className={`
        min-w-[200px] rounded-lg border-2 bg-white shadow-md
        ${selected ? 'border-blue-500 shadow-lg' : 'border-gray-200'}
      `}
    >
      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !bg-gray-400"
      />

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 rounded-t-lg border-b border-gray-200">
        <div className="w-6 h-6 rounded bg-blue-500 flex items-center justify-center">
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
              d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
        </div>
        <span className="font-semibold text-gray-800 truncate">{data.name}</span>
      </div>

      {/* Body */}
      <div className="px-3 py-2 space-y-2">
        {/* Description */}
        {data.description && (
          <p className="text-xs text-gray-500 line-clamp-2">{data.description}</p>
        )}

        {/* Model Badge */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">모델:</span>
          <span
            className={`
              text-xs px-2 py-0.5 rounded-full text-white
              ${modelColors[data.model] || 'bg-gray-500'}
            `}
          >
            {data.model}
          </span>
        </div>

        {/* Tools */}
        {data.tools && data.tools.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {data.tools.slice(0, 3).map((tool) => (
              <span
                key={tool}
                className="text-xs px-1.5 py-0.5 bg-gray-100 rounded text-gray-600"
              >
                {tool}
              </span>
            ))}
            {data.tools.length > 3 && (
              <span className="text-xs px-1.5 py-0.5 bg-gray-100 rounded text-gray-400">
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
        className="!w-3 !h-3 !bg-blue-500"
      />
    </div>
  );
});

AgentNode.displayName = 'AgentNode';

export default AgentNode;
