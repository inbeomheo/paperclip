/**
 * Workflow API Mock Handlers
 *
 * T0.5.3: MSW 설정
 */

import { http, HttpResponse } from 'msw';
import type { Workflow, NodeData, EdgeData } from '@/types';

const API_BASE = '/api';

// In-memory storage for workflows
let mockWorkflows: Workflow[] = [
  {
    id: 'workflow-1',
    userId: 'user-mock-123',
    name: '샘플 워크플로우',
    description: '기본 워크플로우',
    nodes: [],
    edges: [],
    isPublic: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

let nextWorkflowId = 2;

// Helper function to check auth
const checkAuth = (request: Request) => {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  return true;
};

export const workflowHandlers = [
  // GET /api/workflows - 워크플로우 목록
  http.get(`${API_BASE}/workflows`, ({ request }) => {
    if (!checkAuth(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const pageSize = parseInt(url.searchParams.get('page_size') || '20');

    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    const items = mockWorkflows.slice(start, end);

    return HttpResponse.json({
      items,
      total: mockWorkflows.length,
      page,
      page_size: pageSize,
      total_pages: Math.ceil(mockWorkflows.length / pageSize),
    });
  }),

  // POST /api/workflows - 워크플로우 생성
  http.post(`${API_BASE}/workflows`, async ({ request }) => {
    if (!checkAuth(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json() as {
      name?: string;
      description?: string;
      nodes?: NodeData[];
      edges?: EdgeData[];
    };

    const newWorkflow: Workflow = {
      id: `workflow-${nextWorkflowId++}`,
      userId: 'user-mock-123',
      name: body.name || '새 워크플로우',
      description: body.description || null,
      nodes: body.nodes || [],
      edges: body.edges || [],
      isPublic: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    mockWorkflows.push(newWorkflow);
    return HttpResponse.json(newWorkflow, { status: 201 });
  }),

  // GET /api/workflows/:id - 워크플로우 상세
  http.get(`${API_BASE}/workflows/:id`, ({ request, params }) => {
    if (!checkAuth(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const workflow = mockWorkflows.find((w) => w.id === id);

    if (!workflow) {
      return HttpResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return HttpResponse.json(workflow);
  }),

  // PATCH /api/workflows/:id - 워크플로우 수정
  http.patch(`${API_BASE}/workflows/:id`, async ({ request, params }) => {
    if (!checkAuth(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const index = mockWorkflows.findIndex((w) => w.id === id);

    if (index === -1) {
      return HttpResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const body = await request.json() as Partial<Workflow>;
    mockWorkflows[index] = {
      ...mockWorkflows[index],
      ...body,
      updatedAt: new Date().toISOString(),
    };

    return HttpResponse.json(mockWorkflows[index]);
  }),

  // DELETE /api/workflows/:id - 워크플로우 삭제
  http.delete(`${API_BASE}/workflows/:id`, ({ request, params }) => {
    if (!checkAuth(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const index = mockWorkflows.findIndex((w) => w.id === id);

    if (index === -1) {
      return HttpResponse.json({ error: 'Not found' }, { status: 404 });
    }

    mockWorkflows.splice(index, 1);
    return HttpResponse.json({ success: true });
  }),

  // POST /api/workflows/:id/export - 워크플로우 내보내기
  http.post(`${API_BASE}/workflows/:id/export`, async ({ request, params }) => {
    if (!checkAuth(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const workflow = mockWorkflows.find((w) => w.id === id);

    if (!workflow) {
      return HttpResponse.json({ error: 'Not found' }, { status: 404 });
    }

    // format 옵션은 Phase 2에서 구현 예정
    await request.json();

    // Generate mock export files
    const files = workflow.nodes.map((node) => ({
      path: `.claude/agents/${node.data.name}.md`,
      content: `# ${node.data.name}\n\n${'description' in node.data ? node.data.description : ''}\n`,
    }));

    return HttpResponse.json({
      filename: `${workflow.name}.zip`,
      files,
    });
  }),

  // POST /api/workflows/:id/validate - 워크플로우 유효성 검사
  http.post(`${API_BASE}/workflows/:id/validate`, ({ request, params }) => {
    if (!checkAuth(request)) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const workflow = mockWorkflows.find((w) => w.id === id);

    if (!workflow) {
      return HttpResponse.json({ error: 'Not found' }, { status: 404 });
    }

    // Mock validation - always valid for now
    return HttpResponse.json({
      valid: true,
      errors: [],
      warnings: [],
    });
  }),
];

// Export reset function for tests
export const resetWorkflows = () => {
  mockWorkflows = [
    {
      id: 'workflow-1',
      userId: 'user-mock-123',
      name: '샘플 워크플로우',
      description: '기본 워크플로우',
      nodes: [],
      edges: [],
      isPublic: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
  nextWorkflowId = 2;
};
