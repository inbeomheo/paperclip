/**
 * Auth Store 테스트 (RED 상태 - Phase 1에서 구현)
 *
 * T0.5.2: 테스트 스켈레톤 작성
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useAuthStore } from '@/stores/authStore';

describe('AuthStore', () => {
  beforeEach(() => {
    // 각 테스트 전 스토어 초기화
    const { result } = renderHook(() => useAuthStore());
    act(() => {
      result.current.logout();
    });
  });

  describe('초기 상태', () => {
    it('user는 null이어야 함', () => {
      const { result } = renderHook(() => useAuthStore());
      expect(result.current.user).toBeNull();
    });

    it('isAuthenticated는 false여야 함', () => {
      const { result } = renderHook(() => useAuthStore());
      expect(result.current.isAuthenticated).toBe(false);
    });
  });

  describe('setUser', () => {
    it('유저 설정 시 isAuthenticated가 true가 됨', () => {
      const { result } = renderHook(() => useAuthStore());
      const mockUser = {
        id: 'user-1',
        email: 'test@example.com',
        display_name: '테스트 유저',
        avatar_url: null,
        provider: 'google' as const,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      act(() => {
        result.current.setUser(mockUser);
      });

      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isAuthenticated).toBe(true);
    });
  });

  describe('logout', () => {
    it('로그아웃 시 user가 null이 되고 isAuthenticated가 false가 됨', () => {
      const { result } = renderHook(() => useAuthStore());
      const mockUser = {
        id: 'user-1',
        email: 'test@example.com',
        display_name: '테스트 유저',
        avatar_url: null,
        provider: 'google' as const,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      act(() => {
        result.current.setUser(mockUser);
      });

      act(() => {
        result.current.logout();
      });

      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });
  });

  describe('accessToken', () => {
    it('토큰 설정 및 조회', () => {
      const { result } = renderHook(() => useAuthStore());

      act(() => {
        result.current.setAccessToken('test-token-123');
      });

      expect(result.current.accessToken).toBe('test-token-123');
    });

    it('로그아웃 시 토큰도 제거됨', () => {
      const { result } = renderHook(() => useAuthStore());

      act(() => {
        result.current.setAccessToken('test-token-123');
        result.current.logout();
      });

      expect(result.current.accessToken).toBeNull();
    });
  });
});
