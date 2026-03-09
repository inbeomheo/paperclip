import { describe, it, expect, beforeEach, vi } from 'vitest';
import { storage } from '@/utils/storage';

vi.mock('@/utils/toast', () => ({
  showToast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
}));

// Import after mock
import { showToast } from '@/utils/toast';

describe('storage utility', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('get', () => {
    it('fallback 값을 반환해야 함 (키가 없을 때)', () => {
      const result = storage.get('nonexistent', 'default');
      expect(result).toBe('default');
    });

    it('저장된 문자열 값을 반환해야 함', () => {
      localStorage.setItem('testKey', JSON.stringify('testValue'));
      const result = storage.get('testKey', 'default');
      expect(result).toBe('testValue');
    });

    it('저장된 객체를 반환해야 함', () => {
      const obj = { name: 'test', value: 123 };
      localStorage.setItem('objKey', JSON.stringify(obj));
      const result = storage.get('objKey', {});
      expect(result).toEqual(obj);
    });

    it('저장된 배열을 반환해야 함', () => {
      const arr = [1, 2, 3, 4, 5];
      localStorage.setItem('arrKey', JSON.stringify(arr));
      const result = storage.get<number[]>('arrKey', []);
      expect(result).toEqual(arr);
    });

    it('잘못된 JSON일 때 fallback을 반환해야 함', () => {
      localStorage.setItem('invalidKey', 'not valid json {');
      const result = storage.get('invalidKey', 'fallback');
      expect(result).toBe('fallback');
    });
  });

  describe('set', () => {
    it('문자열을 저장해야 함', () => {
      storage.set('strKey', 'value');
      expect(localStorage.getItem('strKey')).toBe(JSON.stringify('value'));
    });

    it('객체를 저장해야 함', () => {
      const obj = { id: '1', name: 'Test' };
      storage.set('objKey', obj);
      expect(JSON.parse(localStorage.getItem('objKey')!)).toEqual(obj);
    });

    it('배열을 저장해야 함', () => {
      const arr = ['a', 'b', 'c'];
      storage.set('arrKey', arr);
      expect(JSON.parse(localStorage.getItem('arrKey')!)).toEqual(arr);
    });

    it('숫자를 저장해야 함', () => {
      storage.set('numKey', 42);
      expect(JSON.parse(localStorage.getItem('numKey')!)).toBe(42);
    });

    it('불리언을 저장해야 함', () => {
      storage.set('boolKey', true);
      expect(JSON.parse(localStorage.getItem('boolKey')!)).toBe(true);
    });

    it('null을 저장해야 함', () => {
      storage.set('nullKey', null);
      expect(JSON.parse(localStorage.getItem('nullKey')!)).toBeNull();
    });

    it('QuotaExceededError 발생 시 토스트 에러를 표시해야 함', () => {
      const origSetItem = localStorage.setItem.bind(localStorage);
      localStorage.setItem = vi.fn(() => {
        throw new DOMException('quota exceeded', 'QuotaExceededError');
      });

      storage.set('overflowKey', 'data');

      expect(showToast.error).toHaveBeenCalledWith(
        expect.stringContaining('저장 공간이 부족합니다')
      );
      localStorage.setItem = origSetItem;
    });

    it('일반 에러 발생 시 토스트는 표시하지 않아야 함', () => {
      vi.mocked(showToast.error).mockClear();
      const origSetItem = localStorage.setItem.bind(localStorage);
      localStorage.setItem = vi.fn(() => {
        throw new Error('some error');
      });

      storage.set('errorKey', 'data');

      expect(showToast.error).not.toHaveBeenCalled();
      localStorage.setItem = origSetItem;
    });
  });

  describe('remove', () => {
    it('키를 삭제해야 함', () => {
      localStorage.setItem('toRemove', JSON.stringify('value'));
      storage.remove('toRemove');
      expect(localStorage.getItem('toRemove')).toBeNull();
    });

    it('존재하지 않는 키 삭제 시 에러가 발생하지 않아야 함', () => {
      expect(() => storage.remove('nonexistent')).not.toThrow();
    });
  });

  describe('타입 안정성', () => {
    it('제네릭 타입이 올바르게 추론되어야 함', () => {
      interface TestData {
        id: string;
        items: number[];
      }

      const data: TestData = { id: 'test', items: [1, 2, 3] };
      storage.set('typedKey', data);

      const result = storage.get<TestData>('typedKey', { id: '', items: [] });
      expect(result.id).toBe('test');
      expect(result.items).toEqual([1, 2, 3]);
    });
  });
});
