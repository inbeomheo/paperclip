/**
 * MSW Handlers - API Mock Handlers 통합
 *
 * T0.5.3: MSW 설정
 */

import { authHandlers } from './auth';
import { workflowHandlers, resetWorkflows } from './workflows';
import { templateHandlers } from './templates';

// 모든 핸들러 통합
export const handlers = [
  ...authHandlers,
  ...workflowHandlers,
  ...templateHandlers,
];

// 테스트 간 상태 리셋
export const resetMocks = () => {
  resetWorkflows();
};
