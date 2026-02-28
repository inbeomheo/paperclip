import { useEffect, useRef } from 'react';

/**
 * Debounced localStorage write hook.
 * Writes value to localStorage after a delay, skipping the initial mount
 * to prevent overwriting loaded data with empty/default state.
 *
 * @param key - localStorage key
 * @param value - value to persist (will be JSON.stringify'd)
 * @param enabled - whether persistence is active (false when cloud-connected)
 * @param delay - debounce delay in ms (default 500)
 */
export const useDebouncedLocalStorage = (
  key: string,
  value: unknown,
  enabled: boolean,
  delay: number = 500
): void => {
  const isInitialMount = useRef(true);
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    // Skip the very first render to avoid overwriting loaded data
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    if (!enabled) return;

    const timer = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(valueRef.current));
      } catch (e) {
        console.error(`Failed to save ${key} to localStorage:`, e);
        if (e instanceof DOMException && e.name === 'QuotaExceededError') {
          import('../utils/toast').then(({ showToast }) => {
            showToast.error(
              '저장 공간이 부족합니다. 설정 > 백업에서 오래된 데이터를 정리해주세요.'
            );
          });
        }
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [key, value, enabled, delay]);
};
