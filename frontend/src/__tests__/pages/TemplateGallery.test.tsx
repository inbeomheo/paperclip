/**
 * TemplateGallery 페이지 테스트 (RED 상태 - Phase 3에서 구현)
 *
 * T0.5.2: 테스트 스켈레톤 작성
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';

// Phase 3에서 구현할 페이지
// import { TemplateGallery } from '@/pages/TemplateGallery';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
  },
});

const renderWithProviders = (component: React.ReactNode) => {
  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        {component}
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('TemplateGallery (Phase 3 구현 예정)', () => {
  beforeEach(() => {
    queryClient.clear();
  });

  describe('템플릿 목록', () => {
    it.skip('템플릿 카드 목록 렌더링', async () => {
      // Phase 3에서 구현
      // renderWithProviders(<TemplateGallery />);
      // await waitFor(() => {
      //   expect(screen.getAllByTestId('template-card')).toHaveLength(greaterThan(0));
      // });
    });

    it.skip('공식 템플릿 뱃지 표시', async () => {
      // Phase 3에서 구현
    });

    it.skip('사용 횟수 표시', async () => {
      // Phase 3에서 구현
    });
  });

  describe('필터링', () => {
    it.skip('카테고리별 필터링', async () => {
      // Phase 3에서 구현
      // const user = userEvent.setup();
      // renderWithProviders(<TemplateGallery />);
      // await user.click(screen.getByRole('button', { name: /backend/i }));
      // await waitFor(() => {
      //   const cards = screen.getAllByTestId('template-card');
      //   cards.forEach(card => expect(card).toHaveAttribute('data-category', 'backend'));
      // });
    });

    it.skip('검색어로 필터링', async () => {
      // Phase 3에서 구현
    });

    it.skip('공식 템플릿만 필터링', async () => {
      // Phase 3에서 구현
    });
  });

  describe('정렬', () => {
    it.skip('사용 횟수순 정렬', async () => {
      // Phase 3에서 구현
    });

    it.skip('최신순 정렬', async () => {
      // Phase 3에서 구현
    });

    it.skip('이름순 정렬', async () => {
      // Phase 3에서 구현
    });
  });

  describe('템플릿 사용', () => {
    it.skip('템플릿 클릭 시 상세 모달 표시', async () => {
      // Phase 3에서 구현
    });

    it.skip('로그인 상태에서 "이 템플릿 사용" 버튼 활성화', async () => {
      // Phase 3에서 구현
    });

    it.skip('비로그인 상태에서 로그인 유도 메시지', async () => {
      // Phase 3에서 구현
    });

    it.skip('템플릿 사용 시 새 워크플로우 생성 및 에디터로 이동', async () => {
      // Phase 3에서 구현
    });
  });

  describe('페이지네이션', () => {
    it.skip('다음 페이지 버튼', async () => {
      // Phase 3에서 구현
    });

    it.skip('무한 스크롤 (선택사항)', async () => {
      // Phase 3에서 구현
    });
  });

  describe('로딩 상태', () => {
    it.skip('로딩 중 스켈레톤 표시', async () => {
      // Phase 3에서 구현
    });

    it.skip('에러 발생 시 에러 메시지 표시', async () => {
      // Phase 3에서 구현
    });
  });
});
