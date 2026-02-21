import React from 'react';
import { X } from 'lucide-react';

interface ModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  titleIcon?: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: string;  // e.g., 'max-w-lg', 'max-w-2xl', default 'max-w-lg'
  maxHeight?: string; // e.g., 'max-h-[90vh]', 'max-h-[85vh]', default 'max-h-[90vh]'
  footer?: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({
  isOpen,
  onClose,
  title,
  titleIcon,
  children,
  maxWidth = 'max-w-lg',
  maxHeight = 'max-h-[90vh]',
  footer,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className={`bg-white dark:bg-slate-800 rounded-card w-full ${maxWidth} ${maxHeight} shadow-2xl flex flex-col animate-scale-in overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-200/60 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-700 shrink-0">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
            {titleIcon}
            {title}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full transition-colors text-slate-500 dark:text-slate-400"
            aria-label="모달 닫기"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0">{children}</div>

        {/* Footer (optional) */}
        {footer && (
          <div className="shrink-0 p-4 border-t border-slate-200/60 dark:border-slate-600 bg-slate-50 dark:bg-slate-700">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default ModalShell;
