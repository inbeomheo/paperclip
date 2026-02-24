/**
 * Prompt Node Component
 * 프롬프트 템플릿을 나타내는 노드
 */

import { memo } from 'react';
import { Handle, Position, type NodeProps } from 'reactflow';
import type { PromptNodeData } from '@/types';

interface PromptNodeProps extends NodeProps {
  data: PromptNodeData;
}

const PromptNode = memo(({ data, selected }: PromptNodeProps) => {
  return (
    <div
      className={`
        min-w-[180px] rounded-lg border-2 bg-white shadow-md
        ${selected ? 'border-amber-500 shadow-lg' : 'border-gray-200'}
      `}
    >
      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !bg-gray-400"
      />

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 rounded-t-lg border-b border-gray-200">
        <div className="w-6 h-6 rounded bg-amber-500 flex items-center justify-center">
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
              d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
            />
          </svg>
        </div>
        <span className="font-semibold text-gray-800 truncate">{data.name}</span>
      </div>

      {/* Body */}
      <div className="px-3 py-2 space-y-2">
        {/* Content Preview */}
        {data.content && (
          <p className="text-xs text-gray-500 line-clamp-2 font-mono bg-gray-50 p-1 rounded">
            {data.content}
          </p>
        )}

        {/* Variables */}
        {data.variables && data.variables.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {data.variables.map((variable) => (
              <span
                key={variable}
                className="text-xs px-1.5 py-0.5 bg-amber-100 rounded text-amber-700 font-mono"
              >
                {`{{${variable}}}`}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-3 !h-3 !bg-amber-500"
      />
    </div>
  );
});

PromptNode.displayName = 'PromptNode';

export default PromptNode;
