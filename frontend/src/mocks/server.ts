/**
 * MSW Server - Node.js 환경용 (테스트)
 *
 * T0.5.3: MSW 설정
 */

import { setupServer } from 'msw/node';
import { handlers } from './handlers';

// Node.js 환경용 서버 (Vitest 테스트에서 사용)
export const server = setupServer(...handlers);
