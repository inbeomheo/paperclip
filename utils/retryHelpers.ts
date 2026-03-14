/**
 * retryHelpers.ts - 재시도 관련 유틸리티 함수
 * AI API 호출 등 실패 가능성이 있는 작업에 사용
 */

export interface RetryOptions {
    maxRetries?: number;
    initialDelayMs?: number;
    maxDelayMs?: number;
    backoffMultiplier?: number;
    retryableErrors?: string[];
    onRetry?: (attempt: number, error: Error, nextDelayMs: number) => void;
}

const DEFAULT_OPTIONS: Required<Omit<RetryOptions, 'onRetry' | 'retryableErrors'>> = {
    maxRetries: 3,
    initialDelayMs: 1000,
    maxDelayMs: 10000,
    backoffMultiplier: 2,
};

// 재시도 가능한 에러 타입
const DEFAULT_RETRYABLE_ERRORS = [
    'NETWORK_ERROR',
    'TIMEOUT',
    'RATE_LIMIT',
    'SERVER_ERROR',
    'CORS_ERROR',
];

/**
 * 지수 백오프를 사용한 재시도 래퍼
 * @param fn 실행할 비동기 함수
 * @param options 재시도 옵션
 */
export async function withRetry<T>(
    fn: () => Promise<T>,
    options: RetryOptions = {}
): Promise<T> {
    const {
        maxRetries,
        initialDelayMs,
        maxDelayMs,
        backoffMultiplier,
    } = { ...DEFAULT_OPTIONS, ...options };

    const retryableErrors = options.retryableErrors || DEFAULT_RETRYABLE_ERRORS;

    let lastError: Error = new Error('Unknown error');
    let delayMs = initialDelayMs;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error instanceof Error ? error : new Error(String(error));

            // 마지막 시도였거나 재시도 불가능한 에러인 경우
            const isRetryable = retryableErrors.some(e =>
                lastError.message.includes(e) || lastError.name.includes(e)
            );

            if (attempt >= maxRetries || !isRetryable) {
                throw lastError;
            }

            // 재시도 콜백 호출
            if (options.onRetry) {
                options.onRetry(attempt + 1, lastError, delayMs);
            }

            // 지수 백오프 대기
            await sleep(delayMs);
            delayMs = Math.min(delayMs * backoffMultiplier, maxDelayMs);
        }
    }

    throw lastError;
}

/**
 * 지정된 시간만큼 대기
 */
export function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 에러 코드 → 사용자 친화적 한글 메시지 맵
 * 에러 코드 자체는 로깅/디버깅용으로 유지하고, 사용자 표시 메시지만 한글화
 */
export const ERROR_MESSAGES: Record<string, string> = {
    // AI 관련
    API_KEY_MISSING: 'AI 분석을 위해 API 키 설정이 필요합니다.\n설정 > API 키에서 Gemini API 키를 입력해주세요.',
    RATE_LIMIT: '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.',
    INVALID_RESPONSE: 'AI 응답을 처리할 수 없습니다. 파일 형식을 확인해주세요.',
    AI_PARSE_ERROR: 'AI 응답 형식이 올바르지 않습니다.',
    AI_EMPTY_RESPONSE: 'AI로부터 응답을 받지 못했습니다. 다시 시도해주세요.',
    // 파일/네트워크 관련
    CORS_ERROR: '파일 서버에 접근할 수 없습니다. 네트워크를 확인해주세요.',
    ACCESS_DENIED: '파일 접근이 거부되었습니다.\n파일 권한을 확인해주세요.',
    FILE_TOO_LARGE: '파일이 너무 큽니다 (최대 80MB).\n더 작은 파일을 사용해주세요.',
    NETWORK_ERROR: '네트워크 연결을 확인해주세요.',
    TIMEOUT: '요청 시간이 초과되었습니다. 다시 시도해주세요.',
    DOWNLOAD_FAILED: '파일 다운로드에 실패했습니다.',
    EMPTY_RESULT: '파일을 읽었지만 내용이 비어 있습니다.',
    READER_ERROR: '파일을 읽는 중 오류가 발생했습니다.',
    // 업로드 관련
    INVALID_TYPE: '지원하지 않는 파일 형식입니다.\nPDF 파일만 업로드 가능합니다.',
    // 백업 관련
    INVALID_BACKUP_FORMAT: '올바르지 않은 백업 파일 형식입니다. JSON 파일을 확인해주세요.',
    // Supabase 관련
    SUPABASE_NOT_INITIALIZED: '클라우드에 연결되어 있지 않습니다.\n설정에서 Supabase 연결을 먼저 설정해주세요.',
};

/**
 * 에러 메시지를 사용자 친화적으로 변환
 */
export function getErrorMessage(error: Error | string, context: 'ai' | 'upload' | 'network' = 'network'): string {
    const msg = typeof error === 'string' ? error : error.message;

    // AI 분석 관련 에러 (context 우선 매칭)
    if (context === 'ai') {
        if (msg.includes('API_KEY_MISSING')) return ERROR_MESSAGES.API_KEY_MISSING;
        if (msg.includes('RATE_LIMIT')) return ERROR_MESSAGES.RATE_LIMIT;
        if (msg.includes('INVALID_RESPONSE')) return ERROR_MESSAGES.INVALID_RESPONSE;
        if (msg.includes('AI_PARSE_ERROR')) return ERROR_MESSAGES.AI_PARSE_ERROR;
        if (msg.includes('AI_EMPTY_RESPONSE')) return ERROR_MESSAGES.AI_EMPTY_RESPONSE;
    }

    // 파일/네트워크 관련 에러
    if (msg.includes('CORS_ERROR') || msg.includes('Failed to fetch')) {
        return ERROR_MESSAGES.CORS_ERROR;
    }
    if (msg.includes('ACCESS_DENIED') || msg.includes('403')) {
        return ERROR_MESSAGES.ACCESS_DENIED;
    }
    if (msg.includes('FILE_TOO_LARGE')) return ERROR_MESSAGES.FILE_TOO_LARGE;
    if (msg.includes('NETWORK_ERROR') || msg.includes('NetworkError')) return ERROR_MESSAGES.NETWORK_ERROR;
    if (msg.includes('TIMEOUT')) return ERROR_MESSAGES.TIMEOUT;
    if (msg.includes('DOWNLOAD_FAILED')) return ERROR_MESSAGES.DOWNLOAD_FAILED;
    if (msg.includes('EMPTY_RESULT')) return ERROR_MESSAGES.EMPTY_RESULT;
    if (msg.includes('READER_ERROR')) return ERROR_MESSAGES.READER_ERROR;
    if (msg.includes('SUPABASE_NOT_INITIALIZED')) return ERROR_MESSAGES.SUPABASE_NOT_INITIALIZED;
    if (msg.includes('INVALID_BACKUP_FORMAT')) return ERROR_MESSAGES.INVALID_BACKUP_FORMAT;

    // 업로드 관련 에러
    if (context === 'upload') {
        if (msg.includes('INVALID_TYPE')) return ERROR_MESSAGES.INVALID_TYPE;
    }

    // 이미 한글 메시지인 경우 그대로 반환
    if (/[\uAC00-\uD7AF]/.test(msg)) {
        return msg;
    }

    // 기본 에러 메시지
    return `오류가 발생했습니다: ${msg}`;
}
