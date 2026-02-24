/**
 * MSW API 핸들러 테스트
 *
 * T0.5.3: MSW 설정 검증
 */

import { describe, it, expect } from 'vitest';

const API_BASE = '/api';

describe('MSW API Handlers', () => {
  describe('Auth API', () => {
    it('POST /api/auth/login - Google OAuth URL 반환', async () => {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'google' }),
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.url).toContain('accounts.google.com');
    });

    it('POST /api/auth/login - GitHub OAuth URL 반환', async () => {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'github' }),
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.url).toContain('github.com');
    });

    it('GET /api/auth/me - 토큰 없이 요청 시 401', async () => {
      const response = await fetch(`${API_BASE}/auth/me`);
      expect(response.status).toBe(401);
    });

    it('GET /api/auth/me - 유효한 토큰으로 요청', async () => {
      const response = await fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: 'Bearer test-token' },
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.email).toBe('test@example.com');
    });
  });

  describe('Workflows API', () => {
    it('GET /api/workflows - 토큰 없이 요청 시 401', async () => {
      const response = await fetch(`${API_BASE}/workflows`);
      expect(response.status).toBe(401);
    });

    it('GET /api/workflows - 워크플로우 목록 조회', async () => {
      const response = await fetch(`${API_BASE}/workflows`, {
        headers: { Authorization: 'Bearer test-token' },
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.items).toBeDefined();
      expect(data.total).toBeDefined();
      expect(data.page).toBe(1);
    });

    it('POST /api/workflows - 워크플로우 생성', async () => {
      const response = await fetch(`${API_BASE}/workflows`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
        body: JSON.stringify({ name: '테스트 워크플로우' }),
      });

      expect(response.status).toBe(201);
      const data = await response.json();
      expect(data.name).toBe('테스트 워크플로우');
      expect(data.id).toBeDefined();
    });

    it('POST /api/workflows - 기본 이름으로 생성', async () => {
      const response = await fetch(`${API_BASE}/workflows`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
        body: JSON.stringify({}),
      });

      expect(response.status).toBe(201);
      const data = await response.json();
      expect(data.name).toBe('새 워크플로우');
    });
  });

  describe('Templates API', () => {
    it('GET /api/templates - 템플릿 갤러리 (비로그인 가능)', async () => {
      const response = await fetch(`${API_BASE}/templates`);

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.items).toBeDefined();
      expect(data.items.length).toBeGreaterThan(0);
    });

    it('GET /api/templates - 카테고리 필터링', async () => {
      const response = await fetch(`${API_BASE}/templates?category=backend`);

      expect(response.status).toBe(200);
      const data = await response.json();
      data.items.forEach((item: { category: string }) => {
        expect(item.category).toBe('backend');
      });
    });

    it('GET /api/templates/categories - 카테고리 목록', async () => {
      const response = await fetch(`${API_BASE}/templates/categories`);

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.categories).toContain('backend');
      expect(data.categories).toContain('frontend');
    });

    it('POST /api/templates/:id/use - 토큰 없이 요청 시 401', async () => {
      const response = await fetch(`${API_BASE}/templates/template-1/use`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      expect(response.status).toBe(401);
    });

    it('POST /api/templates/:id/use - 템플릿 사용', async () => {
      const response = await fetch(`${API_BASE}/templates/template-1/use`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
        body: JSON.stringify({}),
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.workflow_id).toBeDefined();
    });
  });
});
