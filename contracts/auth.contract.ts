/**
 * ClaudeFlow - 인증 API 계약
 */

import type { User, ApiError } from './types';

// ============================================
// 인증 요청/응답 타입
// ============================================

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at: number;
  token_type: 'bearer';
  user: User;
}

export interface AuthResponse {
  session: AuthSession | null;
  user: User | null;
  error: ApiError | null;
}

export interface OAuthProvider {
  provider: 'google' | 'github';
  redirect_url: string;
}

// ============================================
// API 엔드포인트 계약
// ============================================

/**
 * POST /api/auth/login
 *
 * 소셜 로그인 URL 생성
 *
 * Request:
 *   - provider: 'google' | 'github'
 *   - redirect_to: string (로그인 후 리다이렉트 URL)
 *
 * Response:
 *   - url: string (OAuth 리다이렉트 URL)
 */
export interface LoginRequest {
  provider: 'google' | 'github';
  redirect_to?: string;
}

export interface LoginResponse {
  url: string;
}

/**
 * POST /api/auth/callback
 *
 * OAuth 콜백 처리
 *
 * Request:
 *   - code: string (OAuth authorization code)
 *
 * Response:
 *   - AuthResponse
 */
export interface CallbackRequest {
  code: string;
}

/**
 * POST /api/auth/refresh
 *
 * 토큰 갱신
 *
 * Request:
 *   - refresh_token: string
 *
 * Response:
 *   - AuthResponse
 */
export interface RefreshRequest {
  refresh_token: string;
}

/**
 * POST /api/auth/logout
 *
 * 로그아웃
 *
 * Request:
 *   - (Authorization header required)
 *
 * Response:
 *   - success: boolean
 */
export interface LogoutResponse {
  success: boolean;
}

/**
 * GET /api/auth/me
 *
 * 현재 사용자 정보 조회
 *
 * Request:
 *   - (Authorization header required)
 *
 * Response:
 *   - User
 */

/**
 * PATCH /api/auth/me
 *
 * 현재 사용자 정보 수정
 *
 * Request:
 *   - display_name?: string
 *   - avatar_url?: string
 *
 * Response:
 *   - User
 */
export interface UpdateProfileRequest {
  display_name?: string;
  avatar_url?: string;
}
