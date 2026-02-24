/**
 * Vitest Test Setup
 *
 * T0.5.3: MSW 설정 추가
 */

import '@testing-library/jest-dom';
import { afterEach, afterAll, beforeAll } from 'vitest';
import { cleanup } from '@testing-library/react';
import { server } from '@/mocks/server';
import { resetMocks } from '@/mocks/handlers';

// MSW 서버 설정
beforeAll(() => {
  server.listen({ onUnhandledRequest: 'warn' });
});

afterAll(() => {
  server.close();
});

// 각 테스트 후 정리
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetMocks();
});
