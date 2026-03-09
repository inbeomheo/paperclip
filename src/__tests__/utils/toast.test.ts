import { describe, it, expect, beforeEach, vi } from 'vitest';
import toast from 'react-hot-toast';
import { showToast } from '@/utils/toast';

// react-hot-toast 모킹
vi.mock('react-hot-toast', () => {
  const mockToast = vi.fn();
  mockToast.success = vi.fn();
  mockToast.error = vi.fn();
  return { default: mockToast };
});

describe('showToast', () => {
  const expectedBaseStyle = {
    background: '#1C1C1E',
    color: '#fff',
    borderRadius: '16px',
    padding: '12px 20px',
    fontSize: '14px',
    fontWeight: '600',
    border: '1px solid rgba(255,255,255,0.1)',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('success', () => {
    it('toast.success를 올바른 메시지와 스타일로 호출해야 함', () => {
      showToast.success('저장 완료');

      expect(toast.success).toHaveBeenCalledTimes(1);
      expect(toast.success).toHaveBeenCalledWith('저장 완료', {
        style: expectedBaseStyle,
        iconTheme: { primary: '#34C759', secondary: '#fff' },
        duration: 3000,
      });
    });

    it('다른 메시지로도 정상 동작해야 함', () => {
      showToast.success('업로드 성공');

      expect(toast.success).toHaveBeenCalledWith(
        '업로드 성공',
        expect.objectContaining({
          duration: 3000,
        })
      );
    });
  });

  describe('error', () => {
    it('toast.error를 올바른 메시지와 스타일로 호출해야 함', () => {
      showToast.error('저장 실패');

      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(toast.error).toHaveBeenCalledWith('저장 실패', {
        style: expectedBaseStyle,
        iconTheme: { primary: '#FF3B30', secondary: '#fff' },
        duration: 4000,
      });
    });

    it('에러 duration은 4000ms여야 함', () => {
      showToast.error('네트워크 오류');

      const callArgs = (toast.error as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(callArgs[1].duration).toBe(4000);
    });
  });

  describe('warning', () => {
    it('toast()를 경고 아이콘과 함께 호출해야 함', () => {
      showToast.warning('주의가 필요합니다');

      expect(toast).toHaveBeenCalledTimes(1);
      expect(toast).toHaveBeenCalledWith('주의가 필요합니다', {
        icon: '\u26A0\uFE0F',
        style: expectedBaseStyle,
        duration: 3500,
      });
    });

    it('warning duration은 3500ms여야 함', () => {
      showToast.warning('재고 부족');

      const callArgs = (toast as unknown as ReturnType<typeof vi.fn>).mock
        .calls[0];
      expect(callArgs[1].duration).toBe(3500);
    });

    it('warning은 toast.success/error가 아닌 기본 toast()를 사용해야 함', () => {
      showToast.warning('경고 메시지');

      expect(toast).toHaveBeenCalledTimes(1);
      expect(toast.success).not.toHaveBeenCalled();
      expect(toast.error).not.toHaveBeenCalled();
    });
  });

  describe('공통 스타일', () => {
    it('모든 토스트가 동일한 기본 스타일을 사용해야 함', () => {
      showToast.success('성공');
      showToast.error('실패');
      showToast.warning('경고');

      const successStyle = (toast.success as ReturnType<typeof vi.fn>).mock
        .calls[0][1].style;
      const errorStyle = (toast.error as ReturnType<typeof vi.fn>).mock
        .calls[0][1].style;
      const warningStyle = (toast as unknown as ReturnType<typeof vi.fn>).mock
        .calls[0][1].style;

      expect(successStyle).toEqual(expectedBaseStyle);
      expect(errorStyle).toEqual(expectedBaseStyle);
      expect(warningStyle).toEqual(expectedBaseStyle);
    });

    it('다크 테마 배경색(#1C1C1E)을 사용해야 함', () => {
      showToast.success('테스트');

      const style = (toast.success as ReturnType<typeof vi.fn>).mock
        .calls[0][1].style;
      expect(style.background).toBe('#1C1C1E');
      expect(style.color).toBe('#fff');
    });
  });

  describe('아이콘 테마', () => {
    it('success는 초록색(#34C759) 아이콘을 사용해야 함', () => {
      showToast.success('성공');

      const iconTheme = (toast.success as ReturnType<typeof vi.fn>).mock
        .calls[0][1].iconTheme;
      expect(iconTheme).toEqual({ primary: '#34C759', secondary: '#fff' });
    });

    it('error는 빨간색(#FF3B30) 아이콘을 사용해야 함', () => {
      showToast.error('실패');

      const iconTheme = (toast.error as ReturnType<typeof vi.fn>).mock
        .calls[0][1].iconTheme;
      expect(iconTheme).toEqual({ primary: '#FF3B30', secondary: '#fff' });
    });
  });
});
