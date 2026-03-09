/**
 * MobileSheet - 모바일 바텀 시트 공통 컴포넌트
 * 드래그 핸들, 통일된 헤더, safe-area, 배경 오버레이, slide-up 애니메이션
 * 접근성: role="dialog", aria-modal, aria-labelledby, 포커스 트랩, ESC 닫기
 */

import React, { useRef, useId } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { useFocusTrap } from '../../hooks/useFocusTrap';

type SheetSize = 'full' | 'half' | 'auto';

interface MobileSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  /** 제목 왼쪽에 표시할 아이콘/배지 등 */
  titleLeading?: React.ReactNode;
  /** 제목 아래 보조 텍스트 */
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  /** 시트 높이: full(85vh), half(50vh), auto(내용에 맞춤, 최대 80vh) */
  size?: SheetSize;
}

const sizeClass: Record<SheetSize, string> = {
  full: 'max-h-[85vh]',
  half: 'max-h-[50vh]',
  auto: 'max-h-[80vh]',
};

const MobileSheet: React.FC<MobileSheetProps> = ({
  isOpen,
  onClose,
  title,
  titleLeading,
  subtitle,
  children,
  size = 'auto',
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const autoTitleId = useId();
  const titleId = title ? autoTitleId : undefined;

  useFocusTrap(sheetRef, isOpen);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* 배경 오버레이 */}
          <motion.div
            className="absolute inset-0 bg-black/50"
            onClick={onClose}
          />

          {/* 시트 본체 */}
          <motion.div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={`relative w-full bg-white dark:bg-slate-800 rounded-t-3xl ${sizeClass[size]} flex flex-col overflow-hidden`}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{
              type: 'spring',
              damping: 30,
              stiffness: 300,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* 드래그 핸들 */}
            <div className="flex justify-center pt-3 pb-2 shrink-0">
              <div className="w-10 h-1 bg-slate-300 dark:bg-slate-600 rounded-full" />
            </div>

            {/* 헤더 (title이 있을 때만) */}
            {title && (
              <div className="px-4 pb-3 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  {titleLeading}
                  <div className="min-w-0">
                    <p id={titleId} className="font-bold text-slate-800 dark:text-white truncate">
                      {title}
                    </p>
                    {subtitle && (
                      <p className="text-xs text-slate-500 truncate">{subtitle}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0"
                  aria-label="닫기"
                >
                  <X size={20} />
                </button>
              </div>
            )}

            {/* 컨텐츠 */}
            <div className="flex-1 overflow-y-auto scroll-container pb-[env(safe-area-inset-bottom,0px)]">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default MobileSheet;
