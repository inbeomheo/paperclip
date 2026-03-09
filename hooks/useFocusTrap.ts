import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * 모달 포커스 트랩 훅
 * - 열릴 때 첫 포커스 가능 요소로 포커스 이동
 * - Tab/Shift+Tab 순환 (모달 밖으로 빠지지 않음)
 * - 닫힐 때 이전 포커스 요소로 복귀
 * - body overflow hidden으로 배경 스크롤 잠금
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, isOpen: boolean) {
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // 포커스 이동 + 복귀
  useEffect(() => {
    if (!isOpen || !ref.current) return;

    previousFocusRef.current = document.activeElement as HTMLElement;

    // 약간의 지연으로 애니메이션 후 포커스 이동
    const timer = setTimeout(() => {
      const firstFocusable = ref.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      firstFocusable?.focus();
    }, 50);

    return () => {
      clearTimeout(timer);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, ref]);

  // Tab 키 순환
  useEffect(() => {
    if (!isOpen || !ref.current) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      const container = ref.current;
      if (!container) return;

      const focusableElements = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusableElements.length === 0) return;

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, ref]);

  // 배경 스크롤 잠금
  useEffect(() => {
    if (!isOpen) return;

    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);
}

export default useFocusTrap;
