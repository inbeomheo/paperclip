/**
 * Auth API Mock Handlers
 *
 * T0.5.3: MSW 설정
 */

import { http, HttpResponse } from 'msw';

const API_BASE = '/api';

// Mock user data
const mockUser = {
  id: 'user-mock-123',
  email: 'test@example.com',
  display_name: '테스트 유저',
  avatar_url: null,
  provider: 'google' as const,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

// Mock token
const mockAccessToken = 'mock-access-token-123';
const mockRefreshToken = 'mock-refresh-token-456';

export const authHandlers = [
  // POST /api/auth/login - 소셜 로그인 URL 생성
  http.post(`${API_BASE}/auth/login`, async ({ request }) => {
    const body = await request.json() as { provider: string };
    const { provider } = body;

    if (provider === 'google') {
      return HttpResponse.json({
        url: 'https://accounts.google.com/o/oauth2/v2/auth?client_id=mock&redirect_uri=mock',
      });
    }

    if (provider === 'github') {
      return HttpResponse.json({
        url: 'https://github.com/login/oauth/authorize?client_id=mock&redirect_uri=mock',
      });
    }

    return HttpResponse.json(
      { error: 'Invalid provider' },
      { status: 400 }
    );
  }),

  // GET /api/auth/me - 현재 사용자 정보
  http.get(`${API_BASE}/auth/me`, ({ request }) => {
    const authHeader = request.headers.get('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return HttpResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    if (token !== mockAccessToken && token !== 'test-token') {
      return HttpResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    return HttpResponse.json(mockUser);
  }),

  // PATCH /api/auth/me - 프로필 수정
  http.patch(`${API_BASE}/auth/me`, async ({ request }) => {
    const authHeader = request.headers.get('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return HttpResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json() as { display_name?: string };
    return HttpResponse.json({
      ...mockUser,
      ...body,
      updated_at: new Date().toISOString(),
    });
  }),

  // POST /api/auth/logout - 로그아웃
  http.post(`${API_BASE}/auth/logout`, ({ request }) => {
    const authHeader = request.headers.get('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return HttpResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    return HttpResponse.json({ success: true });
  }),

  // POST /api/auth/refresh - 토큰 갱신
  http.post(`${API_BASE}/auth/refresh`, async ({ request }) => {
    const body = await request.json() as { refresh_token: string };

    if (body.refresh_token !== mockRefreshToken) {
      return HttpResponse.json(
        { error: 'Invalid refresh token' },
        { status: 401 }
      );
    }

    return HttpResponse.json({
      access_token: mockAccessToken,
      refresh_token: mockRefreshToken,
      token_type: 'bearer',
      expires_in: 3600,
    });
  }),
];
