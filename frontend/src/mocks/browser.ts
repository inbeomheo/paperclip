/**
 * MSW Browser - 브라우저 환경용 (개발)
 *
 * T0.5.3: MSW 설정
 */

import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

// 브라우저 환경용 워커 (개발 중 API 모킹)
export const worker = setupWorker(...handlers);
