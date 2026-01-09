import { logger } from './logger';

export async function tryCatch<T>(
  fn: () => Promise<T>,
  onError?: (e: Error) => void
): Promise<T | null> {
  try {
    return await fn();
  } catch (e) {
    const error = e instanceof Error ? e : new Error(String(e));
    onError?.(error);
    logger.error(error);
    return null;
  }
}

export function tryCatchSync<T>(
  fn: () => T,
  fallback: T
): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}
