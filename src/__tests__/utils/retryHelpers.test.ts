import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { withRetry, sleep, getErrorMessage, ERROR_MESSAGES } from '@/utils/retryHelpers';

describe('sleep', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('지정된 시간 후 resolve되어야 함', async () => {
    const promise = sleep(1000);
    vi.advanceTimersByTime(1000);
    await expect(promise).resolves.toBeUndefined();
  });

  it('지정 시간 전에는 resolve되지 않아야 함', async () => {
    let resolved = false;
    sleep(1000).then(() => { resolved = true; });
    vi.advanceTimersByTime(500);
    // microtask만 flush하여 500ms 시점의 상태 확인
    await Promise.resolve();
    expect(resolved).toBe(false);
  });
});


describe('withRetry', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('첫 번째 시도에 성공하면 결과를 반환해야 함', async () => {
    const fn = vi.fn().mockResolvedValue('success');
    const promise = withRetry(fn);
    const result = await promise;
    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('재시도 후 성공하면 결과를 반환해야 함', async () => {
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error('NETWORK_ERROR'))
      .mockResolvedValue('recovered');

    const promise = withRetry(fn, {
      maxRetries: 3,
      initialDelayMs: 100,
    });

    // 첫 번째 실패 후 대기 시간 진행
    await vi.advanceTimersByTimeAsync(100);
    const result = await promise;

    expect(result).toBe('recovered');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('최대 재시도 횟수를 초과하면 마지막 에러를 throw해야 함', async () => {
    const fn = vi.fn().mockImplementation(() => { throw new Error('NETWORK_ERROR'); });

    let caughtError: Error | null = null;
    const promise = withRetry(fn, {
      maxRetries: 2,
      initialDelayMs: 100,
      maxDelayMs: 500,
    }).catch((e: Error) => { caughtError = e; });

    // 총 2번의 재시도 대기 시간 진행
    await vi.advanceTimersByTimeAsync(100); // 첫 번째 재시도 대기
    await vi.advanceTimersByTimeAsync(200); // 두 번째 재시도 대기 (100*2)

    await promise;
    expect(caughtError?.message).toBe('NETWORK_ERROR');
    expect(fn).toHaveBeenCalledTimes(3); // 초기 1회 + 재시도 2회
  });

  it('재시도 불가능한 에러는 즉시 throw해야 함', async () => {
    const fn = vi.fn().mockImplementation(() => { throw new Error('UNKNOWN_CUSTOM_ERROR'); });

    let caughtError: Error | null = null;
    const promise = withRetry(fn, { maxRetries: 3 }).catch((e: Error) => { caughtError = e; });

    await promise;
    expect(caughtError?.message).toBe('UNKNOWN_CUSTOM_ERROR');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('기본값 사용 시 maxRetries는 3이어야 함', async () => {
    const fn = vi.fn().mockImplementation(() => { throw new Error('NETWORK_ERROR'); });

    let caughtError: Error | null = null;
    const promise = withRetry(fn).catch((e: Error) => { caughtError = e; });

    // 기본 지수 백오프: 1000, 2000, 4000
    await vi.advanceTimersByTimeAsync(1000);
    await vi.advanceTimersByTimeAsync(2000);
    await vi.advanceTimersByTimeAsync(4000);

    await promise;
    expect(caughtError?.message).toBe('NETWORK_ERROR');
    expect(fn).toHaveBeenCalledTimes(4); // 초기 1회 + 재시도 3회
  });

  it('onRetry 콜백이 재시도 시 호출되어야 함', async () => {
    const onRetry = vi.fn();
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error('TIMEOUT'))
      .mockResolvedValue('ok');

    const promise = withRetry(fn, {
      maxRetries: 3,
      initialDelayMs: 100,
      onRetry,
    });

    await vi.advanceTimersByTimeAsync(100);
    await promise;

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onRetry).toHaveBeenCalledWith(1, expect.any(Error), 100);
  });

  it('커스텀 retryableErrors 목록을 사용해야 함', async () => {
    const fn = vi.fn().mockImplementation(() => { throw new Error('CUSTOM_ERROR'); });

    let caughtError: Error | null = null;
    const promise = withRetry(fn, {
      maxRetries: 1,
      initialDelayMs: 100,
      retryableErrors: ['CUSTOM_ERROR'],
    }).catch((e: Error) => { caughtError = e; });

    await vi.advanceTimersByTimeAsync(100);
    await promise;
    expect(caughtError?.message).toBe('CUSTOM_ERROR');
    expect(fn).toHaveBeenCalledTimes(2); // 초기 + 재시도 1회
  });

  it('Error가 아닌 값이 throw되면 Error로 래핑해야 함', async () => {
    const fn = vi.fn().mockImplementation(() => { throw 'string error'; });

    let caughtError: Error | null = null;
    const promise = withRetry(fn, { maxRetries: 0 }).catch((e: Error) => { caughtError = e; });
    await promise;
    expect(caughtError?.message).toBe('string error');
  });

  it('지수 백오프로 대기 시간이 증가해야 함', async () => {
    const onRetry = vi.fn();
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error('NETWORK_ERROR'))
      .mockRejectedValueOnce(new Error('NETWORK_ERROR'))
      .mockResolvedValue('ok');

    const promise = withRetry(fn, {
      maxRetries: 3,
      initialDelayMs: 100,
      backoffMultiplier: 2,
      maxDelayMs: 10000,
      onRetry,
    });

    await vi.advanceTimersByTimeAsync(100);  // 첫 번째 재시도
    await vi.advanceTimersByTimeAsync(200);  // 두 번째 재시도 (100*2)
    await promise;

    expect(onRetry).toHaveBeenCalledTimes(2);
    expect(onRetry).toHaveBeenNthCalledWith(1, 1, expect.any(Error), 100);
    expect(onRetry).toHaveBeenNthCalledWith(2, 2, expect.any(Error), 200);
  });

  it('maxDelayMs를 초과하지 않아야 함', async () => {
    const onRetry = vi.fn();
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error('NETWORK_ERROR'))
      .mockRejectedValueOnce(new Error('NETWORK_ERROR'))
      .mockRejectedValueOnce(new Error('NETWORK_ERROR'))
      .mockResolvedValue('ok');

    const promise = withRetry(fn, {
      maxRetries: 3,
      initialDelayMs: 500,
      backoffMultiplier: 10,
      maxDelayMs: 1000,
      onRetry,
    });

    await vi.advanceTimersByTimeAsync(500);   // 1차: 500ms
    await vi.advanceTimersByTimeAsync(1000);  // 2차: min(5000, 1000) = 1000ms
    await vi.advanceTimersByTimeAsync(1000);  // 3차: min(10000, 1000) = 1000ms
    await promise;

    // 2번째와 3번째 재시도 시 nextDelayMs가 maxDelayMs(1000)를 초과하지 않아야 함
    expect(onRetry).toHaveBeenNthCalledWith(1, 1, expect.any(Error), 500);
    expect(onRetry).toHaveBeenNthCalledWith(2, 2, expect.any(Error), 1000);
    expect(onRetry).toHaveBeenNthCalledWith(3, 3, expect.any(Error), 1000);
  });
});


describe('getErrorMessage', () => {
  describe('AI 컨텍스트 (context = "ai")', () => {
    it('API_KEY_MISSING 에러 메시지를 변환해야 함', () => {
      const result = getErrorMessage(new Error('API_KEY_MISSING'), 'ai');
      expect(result).toContain('API 키');
    });

    it('RATE_LIMIT 에러 메시지를 변환해야 함', () => {
      const result = getErrorMessage(new Error('RATE_LIMIT'), 'ai');
      expect(result).toContain('요청이 너무 많습니다');
    });

    it('INVALID_RESPONSE 에러 메시지를 변환해야 함', () => {
      const result = getErrorMessage(new Error('INVALID_RESPONSE'), 'ai');
      expect(result).toContain('AI 응답');
    });
  });

  describe('네트워크 에러', () => {
    it('CORS_ERROR를 사용자 친화적으로 변환해야 함', () => {
      const result = getErrorMessage(new Error('CORS_ERROR'));
      expect(result).toContain('파일 서버에 접근할 수 없습니다');
    });

    it('Failed to fetch를 변환해야 함', () => {
      const result = getErrorMessage(new Error('Failed to fetch'));
      expect(result).toContain('파일 서버에 접근할 수 없습니다');
    });

    it('ACCESS_DENIED를 변환해야 함', () => {
      const result = getErrorMessage(new Error('ACCESS_DENIED'));
      expect(result).toContain('접근이 거부');
    });

    it('403 에러를 변환해야 함', () => {
      const result = getErrorMessage(new Error('HTTP 403 Forbidden'));
      expect(result).toContain('접근이 거부');
    });

    it('FILE_TOO_LARGE를 변환해야 함', () => {
      const result = getErrorMessage(new Error('FILE_TOO_LARGE'));
      expect(result).toContain('파일이 너무 큽니다');
    });

    it('NETWORK_ERROR를 변환해야 함', () => {
      const result = getErrorMessage(new Error('NETWORK_ERROR'));
      expect(result).toContain('네트워크');
    });

    it('NetworkError를 변환해야 함', () => {
      const result = getErrorMessage(new Error('NetworkError when attempting'));
      expect(result).toContain('네트워크');
    });

    it('TIMEOUT을 변환해야 함', () => {
      const result = getErrorMessage(new Error('TIMEOUT'));
      expect(result).toContain('시간이 초과');
    });
  });

  describe('업로드 컨텍스트 (context = "upload")', () => {
    it('INVALID_TYPE 에러를 변환해야 함', () => {
      const result = getErrorMessage(new Error('INVALID_TYPE'), 'upload');
      expect(result).toContain('지원하지 않는 파일 형식');
    });

    it('네트워크 에러는 upload 컨텍스트에서도 동작해야 함', () => {
      const result = getErrorMessage(new Error('NETWORK_ERROR'), 'upload');
      expect(result).toContain('네트워크');
    });
  });

  describe('문자열 에러 입력', () => {
    it('문자열을 직접 전달할 수 있어야 함', () => {
      const result = getErrorMessage('TIMEOUT');
      expect(result).toContain('시간이 초과');
    });

    it('한글 문자열 에러는 그대로 반환해야 함', () => {
      const result = getErrorMessage('알 수 없는 에러');
      expect(result).toBe('알 수 없는 에러');
    });
  });

  describe('기본 에러 메시지', () => {
    it('매칭되지 않는 에러는 원본 메시지를 포함한 기본 에러를 반환해야 함', () => {
      const result = getErrorMessage(new Error('Something unexpected'));
      expect(result).toContain('오류가 발생했습니다');
      expect(result).toContain('Something unexpected');
    });
  });

  describe('기본 context', () => {
    it('context를 지정하지 않으면 network로 동작해야 함', () => {
      // AI 전용 에러는 network 컨텍스트에서 기본 메시지로 처리됨
      const result = getErrorMessage(new Error('API_KEY_MISSING'));
      expect(result).toContain('오류가 발생했습니다');
    });
  });

  describe('추가 에러 코드', () => {
    it('DOWNLOAD_FAILED를 변환해야 함', () => {
      const result = getErrorMessage(new Error('DOWNLOAD_FAILED'));
      expect(result).toBe(ERROR_MESSAGES.DOWNLOAD_FAILED);
    });

    it('SUPABASE_NOT_INITIALIZED를 변환해야 함', () => {
      const result = getErrorMessage(new Error('SUPABASE_NOT_INITIALIZED'));
      expect(result).toBe(ERROR_MESSAGES.SUPABASE_NOT_INITIALIZED);
    });

    it('INVALID_BACKUP_FORMAT를 변환해야 함', () => {
      const result = getErrorMessage(new Error('INVALID_BACKUP_FORMAT'));
      expect(result).toBe(ERROR_MESSAGES.INVALID_BACKUP_FORMAT);
    });

    it('AI_EMPTY_RESPONSE를 AI 컨텍스트에서 변환해야 함', () => {
      const result = getErrorMessage(new Error('AI_EMPTY_RESPONSE'), 'ai');
      expect(result).toBe(ERROR_MESSAGES.AI_EMPTY_RESPONSE);
    });

    it('AI_PARSE_ERROR를 AI 컨텍스트에서 변환해야 함', () => {
      const result = getErrorMessage(new Error('AI_PARSE_ERROR'), 'ai');
      expect(result).toBe(ERROR_MESSAGES.AI_PARSE_ERROR);
    });
  });

  describe('ERROR_MESSAGES 맵', () => {
    it('모든 에러 코드에 한글 메시지가 있어야 함', () => {
      for (const [code, message] of Object.entries(ERROR_MESSAGES)) {
        expect(message).toBeTruthy();
        // 에러 메시지는 한글을 포함해야 함
        expect(/[\uAC00-\uD7AF]/.test(message)).toBe(true);
      }
    });
  });
});
