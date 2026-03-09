/**
 * AnimatedModal - motion 기반 모달 래퍼
 * AnimatePresence + motion.div 기반 spring 애니메이션
 * 접근성: role="dialog", aria-modal, 포커스 트랩, 스크롤 잠금
 */

import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MODAL } from '../../utils';
import { useFocusTrap } from '../../hooks/useFocusTrap';

interface AnimatedModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
  priority?: boolean;
  /** 모달 제목 요소의 id — aria-labelledby 연결용 */
  titleId?: string;
}

const AnimatedModal: React.FC<AnimatedModalProps> = ({
  isOpen,
  onClose,
  children,
  maxWidth = 'max-w-md',
  priority = false,
  titleId,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);

  // 포커스 트랩 + 스크롤 잠금 + 포커스 복귀
  useFocusTrap(dialogRef, isOpen);

  // ESC 키 처리
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className={priority ? MODAL.priorityOverlay : MODAL.overlay}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={`${MODAL.content} w-full ${maxWidth} overflow-hidden`}
            initial={{ scale: 0.95, y: 10, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 10, opacity: 0 }}
            transition={{
              type: 'spring',
              damping: 25,
              stiffness: 300,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AnimatedModal;
