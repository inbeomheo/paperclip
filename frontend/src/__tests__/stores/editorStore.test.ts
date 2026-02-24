/**
 * Editor Store 테스트 (RED 상태 - Phase 2에서 구현)
 *
 * T0.5.2: 테스트 스켈레톤 작성
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useEditorStore } from '@/stores/editorStore';
import type { NodeData, EdgeData } from '@/types';

describe('EditorStore', () => {
  beforeEach(() => {
    const { result } = renderHook(() => useEditorStore());
    act(() => {
      result.current.reset();
    });
  });

  describe('초기 상태', () => {
    it('빈 노드/엣지 배열로 시작', () => {
      const { result } = renderHook(() => useEditorStore());
      expect(result.current.nodes).toEqual([]);
      expect(result.current.edges).toEqual([]);
    });

    it('기본 워크플로우 이름이 "새 워크플로우"', () => {
      const { result } = renderHook(() => useEditorStore());
      expect(result.current.workflowName).toBe('새 워크플로우');
    });

    it('isDirty는 false로 시작', () => {
      const { result } = renderHook(() => useEditorStore());
      expect(result.current.isDirty).toBe(false);
    });
  });

  describe('노드 관리', () => {
    const mockNode: NodeData = {
      id: 'node-1',
      type: 'agent',
      position: { x: 100, y: 100 },
      data: {
        type: 'agent',
        name: 'backend-specialist',
        description: '백엔드 전문가',
        prompt: '당신은 백엔드 전문가입니다.',
        tools: ['Read', 'Write', 'Bash'],
        model: 'sonnet',
      },
    };

    it('addNode로 노드 추가', () => {
      const { result } = renderHook(() => useEditorStore());

      act(() => {
        result.current.addNode(mockNode);
      });

      expect(result.current.nodes).toHaveLength(1);
      expect(result.current.nodes[0]).toEqual(mockNode);
      expect(result.current.isDirty).toBe(true);
    });

    it('updateNode로 노드 데이터 수정', () => {
      const { result } = renderHook(() => useEditorStore());

      act(() => {
        result.current.addNode(mockNode);
        result.current.updateNode('node-1', { name: 'frontend-specialist' });
      });

      expect(result.current.nodes[0].data.name).toBe('frontend-specialist');
    });

    it('removeNode로 노드 제거', () => {
      const { result } = renderHook(() => useEditorStore());

      act(() => {
        result.current.addNode(mockNode);
        result.current.removeNode('node-1');
      });

      expect(result.current.nodes).toHaveLength(0);
    });

    it('노드 제거 시 연결된 엣지도 제거', () => {
      const { result } = renderHook(() => useEditorStore());
      const mockEdge: EdgeData = {
        id: 'edge-1',
        source: 'node-1',
        target: 'node-2',
        type: 'default',
      };

      act(() => {
        result.current.addNode(mockNode);
        result.current.addEdge(mockEdge);
        result.current.removeNode('node-1');
      });

      expect(result.current.edges).toHaveLength(0);
    });
  });

  describe('엣지 관리', () => {
    it('addEdge로 엣지 추가', () => {
      const { result } = renderHook(() => useEditorStore());
      const mockEdge: EdgeData = {
        id: 'edge-1',
        source: 'node-1',
        target: 'node-2',
        type: 'default',
      };

      act(() => {
        result.current.addEdge(mockEdge);
      });

      expect(result.current.edges).toHaveLength(1);
      expect(result.current.isDirty).toBe(true);
    });

    it('removeEdge로 엣지 제거', () => {
      const { result } = renderHook(() => useEditorStore());
      const mockEdge: EdgeData = {
        id: 'edge-1',
        source: 'node-1',
        target: 'node-2',
        type: 'default',
      };

      act(() => {
        result.current.addEdge(mockEdge);
        result.current.removeEdge('edge-1');
      });

      expect(result.current.edges).toHaveLength(0);
    });
  });

  describe('선택 상태', () => {
    it('selectNode로 노드 선택 시 패널이 열림', () => {
      const { result } = renderHook(() => useEditorStore());

      act(() => {
        result.current.selectNode('node-1');
      });

      expect(result.current.selectedNodeId).toBe('node-1');
      expect(result.current.isPanelOpen).toBe(true);
    });

    it('selectNode(null)로 선택 해제', () => {
      const { result } = renderHook(() => useEditorStore());

      act(() => {
        result.current.selectNode('node-1');
        result.current.selectNode(null);
      });

      expect(result.current.selectedNodeId).toBeNull();
      expect(result.current.isPanelOpen).toBe(false);
    });
  });

  describe('워크플로우 설정', () => {
    it('setWorkflow로 워크플로우 ID와 이름 설정', () => {
      const { result } = renderHook(() => useEditorStore());

      act(() => {
        result.current.setWorkflow('workflow-123', '내 워크플로우');
      });

      expect(result.current.workflowId).toBe('workflow-123');
      expect(result.current.workflowName).toBe('내 워크플로우');
      expect(result.current.isDirty).toBe(false);
    });
  });

  describe('reset', () => {
    it('reset으로 모든 상태 초기화', () => {
      const { result } = renderHook(() => useEditorStore());

      act(() => {
        result.current.setWorkflow('workflow-123', '내 워크플로우');
        result.current.addNode({
          id: 'node-1',
          type: 'agent',
          position: { x: 0, y: 0 },
          data: {
            type: 'agent',
            name: 'test',
            description: 'test',
            prompt: 'test',
            tools: [],
            model: 'sonnet',
          },
        });
        result.current.reset();
      });

      expect(result.current.workflowId).toBeNull();
      expect(result.current.workflowName).toBe('새 워크플로우');
      expect(result.current.nodes).toEqual([]);
      expect(result.current.isDirty).toBe(false);
    });
  });
});
