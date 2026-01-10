/**
 * useWorkflow Hook 테스트 (RED 상태 - Phase 2에서 구현)
 *
 * T0.5.2: 테스트 스켈레톤 작성
 * 이 훅은 아직 구현되지 않음 - Phase 2에서 구현 예정
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';

// Phase 2에서 구현할 훅
// import { useWorkflows, useWorkflow, useCreateWorkflow, useUpdateWorkflow, useDeleteWorkflow } from '@/hooks/useWorkflow';

describe('useWorkflow Hooks (Phase 2 구현 예정)', () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  const wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);

  beforeEach(() => {
    queryClient.clear();
  });

  describe('useWorkflows', () => {
    it.skip('워크플로우 목록을 가져옴', async () => {
      // Phase 2에서 구현
      // const { result } = renderHook(() => useWorkflows(), { wrapper });
      // await waitFor(() => expect(result.current.isSuccess).toBe(true));
      // expect(result.current.data?.items).toBeDefined();
    });

    it.skip('페이지네이션 파라미터 동작', async () => {
      // Phase 2에서 구현
      // const { result } = renderHook(() => useWorkflows({ page: 2, page_size: 10 }), { wrapper });
      // await waitFor(() => expect(result.current.isSuccess).toBe(true));
    });
  });

  describe('useWorkflow', () => {
    it.skip('단일 워크플로우를 가져옴', async () => {
      // Phase 2에서 구현
      // const { result } = renderHook(() => useWorkflow('workflow-123'), { wrapper });
      // await waitFor(() => expect(result.current.isSuccess).toBe(true));
    });

    it.skip('존재하지 않는 워크플로우는 404 에러', async () => {
      // Phase 2에서 구현
    });
  });

  describe('useCreateWorkflow', () => {
    it.skip('새 워크플로우 생성', async () => {
      // Phase 2에서 구현
    });

    it.skip('기본 이름으로 생성', async () => {
      // Phase 2에서 구현
    });
  });

  describe('useUpdateWorkflow', () => {
    it.skip('워크플로우 이름 수정', async () => {
      // Phase 2에서 구현
    });

    it.skip('노드/엣지 수정', async () => {
      // Phase 2에서 구현
    });
  });

  describe('useDeleteWorkflow', () => {
    it.skip('워크플로우 삭제', async () => {
      // Phase 2에서 구현
    });

    it.skip('삭제 후 목록에서 제거됨', async () => {
      // Phase 2에서 구현
    });
  });
});
