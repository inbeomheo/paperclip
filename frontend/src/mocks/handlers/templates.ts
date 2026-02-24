/**
 * Template API Mock Handlers
 *
 * T0.5.3: MSW 설정
 */

import { http, HttpResponse } from 'msw';
import type { Template, NodeData, EdgeData } from '@/types';

const API_BASE = '/api';

// Mock templates data
const mockTemplates: Template[] = [
  {
    id: 'template-1',
    name: '백엔드 API 팀',
    description: 'FastAPI + PostgreSQL 백엔드 개발을 위한 에이전트 팀',
    category: 'backend',
    nodes: [
      {
        id: 'agent-1',
        type: 'agent',
        position: { x: 100, y: 100 },
        data: {
          type: 'agent',
          name: 'backend-specialist',
          description: '백엔드 전문가',
          prompt: '당신은 FastAPI 백엔드 전문가입니다.',
          tools: ['Read', 'Write', 'Bash'],
          model: 'sonnet',
        },
      },
    ],
    edges: [],
    usageCount: 150,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'template-2',
    name: '프론트엔드 React 팀',
    description: 'React + TypeScript 프론트엔드 개발을 위한 에이전트 팀',
    category: 'frontend',
    nodes: [
      {
        id: 'agent-1',
        type: 'agent',
        position: { x: 100, y: 100 },
        data: {
          type: 'agent',
          name: 'frontend-specialist',
          description: '프론트엔드 전문가',
          prompt: '당신은 React/TypeScript 프론트엔드 전문가입니다.',
          tools: ['Read', 'Write', 'Bash'],
          model: 'sonnet',
        },
      },
    ],
    edges: [],
    usageCount: 120,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'template-3',
    name: '풀스택 개발 팀',
    description: '풀스택 웹 애플리케이션 개발을 위한 종합 에이전트 팀',
    category: 'fullstack',
    nodes: [],
    edges: [],
    usageCount: 200,
    createdAt: new Date().toISOString(),
  },
];

const categories = ['backend', 'frontend', 'fullstack', 'devops', 'data', 'custom'];

// Helper function to check auth
const checkAuth = (request: Request) => {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  return true;
};

export const templateHandlers = [
  // GET /api/templates - 템플릿 갤러리
  http.get(`${API_BASE}/templates`, ({ request }) => {
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const pageSize = parseInt(url.searchParams.get('page_size') || '20');
    const category = url.searchParams.get('category');
    const search = url.searchParams.get('search');
    // officialOnly 필터는 Phase 3에서 구현 예정
    url.searchParams.get('official_only');
    const sortBy = url.searchParams.get('sort_by') || 'usage_count';
    const sortOrder = url.searchParams.get('sort_order') || 'desc';

    let filtered = [...mockTemplates];

    // Filter by category
    if (category) {
      filtered = filtered.filter((t) => t.category === category);
    }

    // Filter by search
    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.name.toLowerCase().includes(searchLower) ||
          t.description.toLowerCase().includes(searchLower)
      );
    }

    // Sort
    filtered.sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'usage_count') {
        comparison = a.usageCount - b.usageCount;
      } else if (sortBy === 'created_at') {
        comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      } else if (sortBy === 'name') {
        comparison = a.name.localeCompare(b.name);
      }
      return sortOrder === 'desc' ? -comparison : comparison;
    });

    // Paginate
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    const items = filtered.slice(start, end);

    return HttpResponse.json({
      items,
      total: filtered.length,
      page,
      page_size: pageSize,
      total_pages: Math.ceil(filtered.length / pageSize),
    });
  }),

  // GET /api/templates/categories - 카테고리 목록
  http.get(`${API_BASE}/templates/categories`, () => {
    return HttpResponse.json({ categories });
  }),

  // GET /api/templates/:id - 템플릿 상세
  http.get(`${API_BASE}/templates/:id`, ({ params }) => {
    const { id } = params;
    const template = mockTemplates.find((t) => t.id === id);

    if (!template) {
      return HttpResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return HttpResponse.json(template);
  }),

  // POST /api/templates - 템플릿 생성
  http.post(`${API_BASE}/templates`, async ({ request }) => {
    if (!checkAuth(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json() as {
      name: string;
      description?: string;
      category: string;
      nodes: NodeData[];
      edges: EdgeData[];
    };

    const newTemplate: Template = {
      id: `template-${Date.now()}`,
      name: body.name,
      description: body.description || '',
      category: body.category,
      nodes: body.nodes,
      edges: body.edges,
      usageCount: 0,
      createdAt: new Date().toISOString(),
    };

    return HttpResponse.json(
      { ...newTemplate, is_official: false },
      { status: 201 }
    );
  }),

  // POST /api/templates/:id/use - 템플릿 사용
  http.post(`${API_BASE}/templates/:id/use`, async ({ request, params }) => {
    if (!checkAuth(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const template = mockTemplates.find((t) => t.id === id);

    if (!template) {
      return HttpResponse.json({ error: 'Not found' }, { status: 404 });
    }

    // Return new workflow ID
    return HttpResponse.json({
      workflow_id: `workflow-from-template-${Date.now()}`,
    });
  }),

  // DELETE /api/templates/:id - 템플릿 삭제
  http.delete(`${API_BASE}/templates/:id`, ({ request, params }) => {
    if (!checkAuth(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const template = mockTemplates.find((t) => t.id === id);

    if (!template) {
      return HttpResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return HttpResponse.json({ success: true });
  }),
];
