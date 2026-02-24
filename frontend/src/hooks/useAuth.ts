/**
 * Authentication Hook
 *
 * Supabase Auth와 백엔드 API를 통한 인증 관리
 */

import { useEffect, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/api';

// Supabase 클라이언트 초기화
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseAnonKey);

export function useAuth() {
  const {
    user,
    accessToken,
    isLoading,
    isAuthenticated,
    setUser,
    setAccessToken,
    setLoading,
    logout: clearAuth,
  } = useAuthStore();

  // 초기 세션 복원
  useEffect(() => {
    const initAuth = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session) {
          setAccessToken(session.access_token);
          apiClient.setAccessToken(session.access_token);

          // 백엔드에서 사용자 정보 가져오기
          try {
            const userData = await apiClient.getMe();
            setUser({
              id: userData.id,
              email: userData.email,
              display_name: userData.display_name,
              avatar_url: userData.avatar_url,
              provider: userData.provider as 'google' | 'github',
              created_at: userData.created_at,
              updated_at: userData.updated_at,
            });
          } catch {
            // 백엔드 에러 시 Supabase 사용자 정보 사용
            const supabaseUser = session.user;
            setUser({
              id: supabaseUser.id,
              email: supabaseUser.email || '',
              display_name: supabaseUser.user_metadata?.full_name || null,
              avatar_url: supabaseUser.user_metadata?.avatar_url || null,
              provider: (supabaseUser.app_metadata?.provider as 'google' | 'github') || 'google',
              created_at: supabaseUser.created_at || new Date().toISOString(),
              updated_at: new Date().toISOString(),
            });
          }
        }
      } catch (error) {
        console.error('Auth init error:', error);
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    // Auth 상태 변경 리스너
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session) {
        setAccessToken(session.access_token);
        apiClient.setAccessToken(session.access_token);

        try {
          const userData = await apiClient.getMe();
          setUser({
            id: userData.id,
            email: userData.email,
            display_name: userData.display_name,
            avatar_url: userData.avatar_url,
            provider: userData.provider as 'google' | 'github',
            created_at: userData.created_at,
            updated_at: userData.updated_at,
          });
        } catch {
          const supabaseUser = session.user;
          setUser({
            id: supabaseUser.id,
            email: supabaseUser.email || '',
            display_name: supabaseUser.user_metadata?.full_name || null,
            avatar_url: supabaseUser.user_metadata?.avatar_url || null,
            provider: (supabaseUser.app_metadata?.provider as 'google' | 'github') || 'google',
            created_at: supabaseUser.created_at || new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        }
      } else if (event === 'SIGNED_OUT') {
        clearAuth();
        apiClient.setAccessToken(null);
      } else if (event === 'TOKEN_REFRESHED' && session) {
        setAccessToken(session.access_token);
        apiClient.setAccessToken(session.access_token);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [setUser, setAccessToken, setLoading, clearAuth]);

  // 소셜 로그인
  const loginWithProvider = useCallback(async (provider: 'google' | 'github') => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      throw error;
    }
  }, []);

  // 로그아웃
  const logout = useCallback(async () => {
    try {
      await apiClient.logout();
    } catch {
      // 백엔드 로그아웃 실패해도 계속 진행
    }

    await supabase.auth.signOut();
    clearAuth();
    apiClient.setAccessToken(null);
  }, [clearAuth]);

  // 프로필 업데이트
  const updateProfile = useCallback(
    async (data: { display_name?: string; avatar_url?: string }) => {
      const updated = await apiClient.updateProfile(data);
      setUser({
        ...user!,
        display_name: updated.display_name,
        avatar_url: updated.avatar_url,
        updated_at: updated.updated_at,
      });
      return updated;
    },
    [user, setUser]
  );

  return {
    user,
    accessToken,
    isLoading,
    isAuthenticated,
    loginWithProvider,
    logout,
    updateProfile,
  };
}
