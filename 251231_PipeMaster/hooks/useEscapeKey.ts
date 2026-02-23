
import { useEffect } from 'react';

/**
 * ESC 키를 누르면 onClose를 호출하는 커스텀 훅
 * @param isOpen 모달이 열려있는지 여부
 * @param onClose 모달을 닫는 함수
 */
export function useEscapeKey(isOpen: boolean, onClose: () => void) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);
}

export default useEscapeKey;
