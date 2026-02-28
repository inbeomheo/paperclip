import { showToast } from './toast';

export const storage = {
  get: <T>(key: string, fallback: T): T => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : fallback;
    } catch {
      return fallback;
    }
  },
  set: (key: string, value: unknown): void => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error(`Failed to save to localStorage:`, e);
      if (e instanceof DOMException && e.name === 'QuotaExceededError') {
        showToast.error(
          '저장 공간이 부족합니다. 설정 > 백업에서 오래된 데이터를 정리해주세요.'
        );
      }
    }
  },
  remove: (key: string): void => {
    localStorage.removeItem(key);
  },
};
