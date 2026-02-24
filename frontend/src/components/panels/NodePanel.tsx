/**
 * Node Panel Component
 * 선택된 노드의 속성을 편집하는 사이드 패널
 */

import { useEffect, useState } from 'react';
import { useEditorStore } from '@/stores/editorStore';
import type { AgentNodeData, McpNodeData, ToolNodeData, PromptNodeData } from '@/types';

export default function NodePanel() {
  const { nodes, selectedNodeId, isPanelOpen, updateNode, removeNode, selectNode } =
    useEditorStore();

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  if (!isPanelOpen || !selectedNode) {
    return null;
  }

  return (
    <div className="w-80 h-full bg-white border-l border-gray-200 flex flex-col shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <h3 className="font-semibold text-gray-800">노드 편집</h3>
        <button
          onClick={() => selectNode(null)}
          className="p-1 hover:bg-gray-100 rounded"
        >
          <svg
            className="w-5 h-5 text-gray-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {selectedNode.type === 'agent' && (
          <AgentNodeForm
            data={selectedNode.data as AgentNodeData}
            onUpdate={(data) => updateNode(selectedNode.id, data)}
          />
        )}
        {selectedNode.type === 'mcp' && (
          <McpNodeForm
            data={selectedNode.data as McpNodeData}
            onUpdate={(data) => updateNode(selectedNode.id, data)}
          />
        )}
        {selectedNode.type === 'tool' && (
          <ToolNodeForm
            data={selectedNode.data as ToolNodeData}
            onUpdate={(data) => updateNode(selectedNode.id, data)}
          />
        )}
        {selectedNode.type === 'prompt' && (
          <PromptNodeForm
            data={selectedNode.data as PromptNodeData}
            onUpdate={(data) => updateNode(selectedNode.id, data)}
          />
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-gray-200">
        <button
          onClick={() => {
            removeNode(selectedNode.id);
          }}
          className="w-full px-4 py-2 text-sm text-red-600 border border-red-200 rounded-md hover:bg-red-50 transition-colors"
        >
          노드 삭제
        </button>
      </div>
    </div>
  );
}

// Agent Node Form
interface AgentNodeFormProps {
  data: AgentNodeData;
  onUpdate: (data: Partial<AgentNodeData>) => void;
}

function AgentNodeForm({ data, onUpdate }: AgentNodeFormProps) {
  const [localData, setLocalData] = useState(data);

  useEffect(() => {
    setLocalData(data);
  }, [data]);

  const handleChange = (field: keyof AgentNodeData, value: unknown) => {
    setLocalData((prev) => ({ ...prev, [field]: value }));
    onUpdate({ [field]: value });
  };

  const availableTools = ['Read', 'Edit', 'Write', 'Bash', 'Grep', 'Glob', 'Task', 'WebFetch'];

  return (
    <div className="space-y-4">
      {/* Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">이름</label>
        <input
          type="text"
          value={localData.name}
          onChange={(e) => handleChange('name', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">설명</label>
        <textarea
          value={localData.description}
          onChange={(e) => handleChange('description', e.target.value)}
          rows={2}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Model */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">모델</label>
        <select
          value={localData.model}
          onChange={(e) => handleChange('model', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="sonnet">Sonnet (균형)</option>
          <option value="opus">Opus (최고 성능)</option>
          <option value="haiku">Haiku (빠른 속도)</option>
        </select>
      </div>

      {/* Tools */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">도구</label>
        <div className="flex flex-wrap gap-2">
          {availableTools.map((tool) => (
            <label
              key={tool}
              className={`
                px-2 py-1 text-xs rounded cursor-pointer transition-colors
                ${
                  localData.tools.includes(tool)
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }
              `}
            >
              <input
                type="checkbox"
                checked={localData.tools.includes(tool)}
                onChange={(e) => {
                  const newTools = e.target.checked
                    ? [...localData.tools, tool]
                    : localData.tools.filter((t) => t !== tool);
                  handleChange('tools', newTools);
                }}
                className="sr-only"
              />
              {tool}
            </label>
          ))}
        </div>
      </div>

      {/* Prompt */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">프롬프트</label>
        <textarea
          value={localData.prompt}
          onChange={(e) => handleChange('prompt', e.target.value)}
          rows={6}
          placeholder="에이전트의 시스템 프롬프트를 입력하세요..."
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
        />
      </div>
    </div>
  );
}

// MCP Node Form
interface McpNodeFormProps {
  data: McpNodeData;
  onUpdate: (data: Partial<McpNodeData>) => void;
}

function McpNodeForm({ data, onUpdate }: McpNodeFormProps) {
  const [localData, setLocalData] = useState(data);
  const [toolInput, setToolInput] = useState('');

  useEffect(() => {
    setLocalData(data);
  }, [data]);

  const handleChange = (field: keyof McpNodeData, value: unknown) => {
    setLocalData((prev) => ({ ...prev, [field]: value }));
    onUpdate({ [field]: value });
  };

  const addTool = () => {
    if (toolInput.trim() && !localData.tools.includes(toolInput.trim())) {
      handleChange('tools', [...localData.tools, toolInput.trim()]);
      setToolInput('');
    }
  };

  return (
    <div className="space-y-4">
      {/* Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">이름</label>
        <input
          type="text"
          value={localData.name}
          onChange={(e) => handleChange('name', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
      </div>

      {/* Server URL */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">서버 URL</label>
        <input
          type="text"
          value={localData.serverUrl}
          onChange={(e) => handleChange('serverUrl', e.target.value)}
          placeholder="https://example.com/mcp"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
      </div>

      {/* Tools */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">도구</label>
        <div className="flex gap-2 mb-2">
          <input
            type="text"
            value={toolInput}
            onChange={(e) => setToolInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addTool()}
            placeholder="도구 이름 입력"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          <button
            onClick={addTool}
            className="px-3 py-2 bg-purple-500 text-white rounded-md hover:bg-purple-600"
          >
            추가
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {localData.tools.map((tool) => (
            <span
              key={tool}
              className="px-2 py-1 text-xs bg-purple-100 text-purple-700 rounded flex items-center gap-1"
            >
              {tool}
              <button
                onClick={() =>
                  handleChange(
                    'tools',
                    localData.tools.filter((t) => t !== tool)
                  )
                }
                className="hover:text-purple-900"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// Tool Node Form
interface ToolNodeFormProps {
  data: ToolNodeData;
  onUpdate: (data: Partial<ToolNodeData>) => void;
}

function ToolNodeForm({ data, onUpdate }: ToolNodeFormProps) {
  const [localData, setLocalData] = useState(data);

  useEffect(() => {
    setLocalData(data);
  }, [data]);

  const handleChange = (field: keyof ToolNodeData, value: unknown) => {
    setLocalData((prev) => ({ ...prev, [field]: value }));
    onUpdate({ [field]: value });
  };

  const toolTypes = ['Read', 'Edit', 'Write', 'Bash', 'Grep', 'Glob'] as const;

  return (
    <div className="space-y-4">
      {/* Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">이름</label>
        <input
          type="text"
          value={localData.name}
          onChange={(e) => handleChange('name', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
        />
      </div>

      {/* Tool Type */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">도구 타입</label>
        <select
          value={localData.toolType}
          onChange={(e) => handleChange('toolType', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          {toolTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

// Prompt Node Form
interface PromptNodeFormProps {
  data: PromptNodeData;
  onUpdate: (data: Partial<PromptNodeData>) => void;
}

function PromptNodeForm({ data, onUpdate }: PromptNodeFormProps) {
  const [localData, setLocalData] = useState(data);
  const [variableInput, setVariableInput] = useState('');

  useEffect(() => {
    setLocalData(data);
  }, [data]);

  const handleChange = (field: keyof PromptNodeData, value: unknown) => {
    setLocalData((prev) => ({ ...prev, [field]: value }));
    onUpdate({ [field]: value });
  };

  const addVariable = () => {
    if (variableInput.trim() && !localData.variables.includes(variableInput.trim())) {
      handleChange('variables', [...localData.variables, variableInput.trim()]);
      setVariableInput('');
    }
  };

  return (
    <div className="space-y-4">
      {/* Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">이름</label>
        <input
          type="text"
          value={localData.name}
          onChange={(e) => handleChange('name', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>

      {/* Content */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">프롬프트 내용</label>
        <textarea
          value={localData.content}
          onChange={(e) => handleChange('content', e.target.value)}
          rows={6}
          placeholder="{{변수}} 형식으로 변수를 사용할 수 있습니다."
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono text-sm"
        />
      </div>

      {/* Variables */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">변수</label>
        <div className="flex gap-2 mb-2">
          <input
            type="text"
            value={variableInput}
            onChange={(e) => setVariableInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addVariable()}
            placeholder="변수 이름 입력"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <button
            onClick={addVariable}
            className="px-3 py-2 bg-amber-500 text-white rounded-md hover:bg-amber-600"
          >
            추가
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {localData.variables.map((variable) => (
            <span
              key={variable}
              className="px-2 py-1 text-xs bg-amber-100 text-amber-700 rounded font-mono flex items-center gap-1"
            >
              {`{{${variable}}}`}
              <button
                onClick={() =>
                  handleChange(
                    'variables',
                    localData.variables.filter((v) => v !== variable)
                  )
                }
                className="hover:text-amber-900"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
