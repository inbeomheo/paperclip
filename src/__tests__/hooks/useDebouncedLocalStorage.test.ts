import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDebouncedLocalStorage } from '@/hooks/useDebouncedLocalStorage';

// toast 모듈 모킹 (QuotaExceededError 테스트용)
const mockShowToastError = vi.fn();
vi.mock('@/utils/toast', () => ({
  showToast: {
    error: mockShowToastError,
  },
}));

describe('useDebouncedLocalStorage', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('초기 마운트 스킵', () => {
    it('초기 렌더링 시 localStorage에 쓰지 않아야 함', () => {
      renderHook(() =>
        useDebouncedLocalStorage('testKey', { data: 'initial' }, true)
      );

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(localStorage.setItem).not.toHaveBeenCalled();
    });
  });

  describe('디바운싱 동작', () => {
    it('기본 500ms 후에 localStorage에 저장해야 함', () => {
      const { rerender } = renderHook(
        ({ value }) => useDebouncedLocalStorage('testKey', value, true),
        { initialProps: { value: 'initial' } }
      );

      // 값 변경 (두 번째 렌더 → isInitialMount 넘김)
      rerender({ value: 'updated' });

      // 499ms에는 아직 저장되면 안 됨
      act(() => {
        vi.advanceTimersByTime(499);
      });
      expect(localStorage.setItem).not.toHaveBeenCalled();

      // 500ms에 저장됨
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'testKey',
        JSON.stringify('updated')
      );
    });

    it('커스텀 delay를 사용할 수 있어야 함', () => {
      const { rerender } = renderHook(
        ({ value }) =>
          useDebouncedLocalStorage('testKey', value, true, 1000),
        { initialProps: { value: 'initial' } }
      );

      rerender({ value: 'updated' });

      act(() => {
        vi.advanceTimersByTime(999);
      });
      expect(localStorage.setItem).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'testKey',
        JSON.stringify('updated')
      );
    });

    it('빠르게 연속 변경 시 마지막 값만 저장해야 함', () => {
      const { rerender } = renderHook(
        ({ value }) => useDebouncedLocalStorage('testKey', value, true),
        { initialProps: { value: 'v0' } }
      );

      rerender({ value: 'v1' });
      act(() => {
        vi.advanceTimersByTime(200);
      });

      rerender({ value: 'v2' });
      act(() => {
        vi.advanceTimersByTime(200);
      });

      rerender({ value: 'v3' });
      act(() => {
        vi.advanceTimersByTime(500);
      });

      // v3만 저장되어야 함 (valueRef.current 사용으로)
      const calls = (localStorage.setItem as ReturnType<typeof vi.fn>).mock.calls;
      const lastCall = calls[calls.length - 1];
      expect(lastCall).toEqual(['testKey', JSON.stringify('v3')]);
    });
  });

  describe('enabled/disabled', () => {
    it('enabled=false일 때 localStorage에 쓰지 않아야 함', () => {
      const { rerender } = renderHook(
        ({ value, enabled }) =>
          useDebouncedLocalStorage('testKey', value, enabled),
        { initialProps: { value: 'initial', enabled: false } }
      );

      rerender({ value: 'updated', enabled: false });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(localStorage.setItem).not.toHaveBeenCalled();
    });

    it('enabled가 false에서 true로 변경되면 저장을 시작해야 함', () => {
      const { rerender } = renderHook(
        ({ value, enabled }) =>
          useDebouncedLocalStorage('testKey', value, enabled),
        { initialProps: { value: 'initial', enabled: false } }
      );

      // enabled=false → 값 변경 (초기 마운트 스킵 소모)
      rerender({ value: 'v1', enabled: false });

      // enabled=true로 전환
      rerender({ value: 'v2', enabled: true });

      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'testKey',
        JSON.stringify('v2')
      );
    });
  });

  describe('다양한 값 타입', () => {
    it('객체를 JSON으로 직렬화하여 저장해야 함', () => {
      const obj = { id: 1, name: '파이프', items: [1, 2, 3] };
      const { rerender } = renderHook(
        ({ value }) => useDebouncedLocalStorage('testKey', value, true),
        { initialProps: { value: null as unknown } }
      );

      rerender({ value: obj });

      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'testKey',
        JSON.stringify(obj)
      );
    });

    it('배열을 저장해야 함', () => {
      const { rerender } = renderHook(
        ({ value }) => useDebouncedLocalStorage('arrKey', value, true),
        { initialProps: { value: [] as string[] } }
      );

      rerender({ value: ['a', 'b', 'c'] });

      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'arrKey',
        JSON.stringify(['a', 'b', 'c'])
      );
    });

    it('null을 저장해야 함', () => {
      const { rerender } = renderHook(
        ({ value }) => useDebouncedLocalStorage('nullKey', value, true),
        { initialProps: { value: 'initial' as unknown } }
      );

      rerender({ value: null });

      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'nullKey',
        JSON.stringify(null)
      );
    });
  });

  describe('QuotaExceededError 처리', () => {
    it('QuotaExceededError 발생 시 에러 토스트를 표시해야 함', async () => {
      const quotaError = new DOMException(
        'The quota has been exceeded.',
        'QuotaExceededError'
      );
      const setItemMock = localStorage.setItem as ReturnType<typeof vi.fn>;
      setItemMock.mockImplementationOnce(() => {
        throw quotaError;
      });

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const { rerender } = renderHook(
        ({ value }) => useDebouncedLocalStorage('testKey', value, true),
        { initialProps: { value: 'initial' } }
      );

      rerender({ value: 'big-data' });

      act(() => {
        vi.advanceTimersByTime(500);
      });

      // 동적 import가 resolve될 때까지 대기
      await vi.dynamicImportSettled();

      expect(consoleSpy).toHaveBeenCalledWith(
        'Failed to save testKey to localStorage:',
        quotaError
      );
      expect(mockShowToastError).toHaveBeenCalledWith(
        '저장 공간이 부족합니다. 설정 > 백업에서 오래된 데이터를 정리해주세요.'
      );

      consoleSpy.mockRestore();
    });

    it('일반 에러 발생 시 console.error만 출력해야 함', () => {
      const genericError = new Error('Some error');
      const setItemMock = localStorage.setItem as ReturnType<typeof vi.fn>;
      setItemMock.mockImplementationOnce(() => {
        throw genericError;
      });

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const { rerender } = renderHook(
        ({ value }) => useDebouncedLocalStorage('testKey', value, true),
        { initialProps: { value: 'initial' } }
      );

      rerender({ value: 'data' });

      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        'Failed to save testKey to localStorage:',
        genericError
      );
      // 일반 에러에서는 toast를 호출하지 않음
      expect(mockShowToastError).not.toHaveBeenCalled();

      consoleSpy.mockRestore();
    });
  });

  describe('클린업', () => {
    it('언마운트 시 타이머가 정리되어야 함', () => {
      const { rerender, unmount } = renderHook(
        ({ value }) => useDebouncedLocalStorage('testKey', value, true),
        { initialProps: { value: 'initial' } }
      );

      rerender({ value: 'updated' });

      // 언마운트 → clearTimeout 호출
      unmount();

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // 언마운트 후에는 저장되지 않아야 함
      expect(localStorage.setItem).not.toHaveBeenCalled();
    });
  });

  describe('키 변경', () => {
    it('키가 변경되면 새 키로 저장해야 함', () => {
      const { rerender } = renderHook(
        ({ keyName, value }) =>
          useDebouncedLocalStorage(keyName, value, true),
        { initialProps: { keyName: 'key1', value: 'data' } }
      );

      // 키 변경
      rerender({ keyName: 'key2', value: 'data' });

      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'key2',
        JSON.stringify('data')
      );
    });
  });
});
