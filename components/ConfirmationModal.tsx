
import React, { useState, useEffect, useRef } from 'react';
import { AlertTriangle, Lock, Loader2 } from 'lucide-react';
import AnimatedModal from './ui/AnimatedModal';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  verificationCode?: string; // If provided, user must enter this code to proceed
  isLoading?: boolean;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "삭제",
  cancelText = "취소",
  verificationCode,
  isLoading = false
}) => {
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setInput('');
      setError(false);
      // Focus input if verification required
      if (verificationCode) {
        setTimeout(() => {
          inputRef.current?.focus();
        }, 100);
      }
    }
  }, [isOpen, verificationCode]);

  const handleConfirm = () => {
    if (verificationCode) {
      if (input !== verificationCode) {
        setError(true);
        return;
      }
    }
    onConfirm();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isLoading) {
      handleConfirm();
    }
  };

  return (
    <AnimatedModal isOpen={isOpen} onClose={onClose} maxWidth="max-w-sm" priority titleId="confirmation-modal-title">
        <div className="p-6 text-center">
          <div className="w-12 h-12 bg-red-100 dark:bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            {verificationCode ? (
              <Lock size={24} className="text-semantic-danger dark:text-[#FF453A]" />
            ) : (
              <AlertTriangle size={24} className="text-semantic-danger dark:text-[#FF453A]" />
            )}
          </div>
          <h3 id="confirmation-modal-title" className="text-lg font-bold text-slate-900 dark:text-white mb-2">{title}</h3>
          <div className="text-sm text-slate-600 dark:text-slate-300 mb-6 leading-relaxed whitespace-pre-wrap break-keep">{message}</div>

          {verificationCode && (
            <div className="mb-6">
              <input
                ref={inputRef}
                type="password"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setError(false);
                }}
                onKeyDown={handleKeyDown}
                disabled={isLoading}
                placeholder="비밀번호 입력 (0000)"
                className={`w-full px-4 py-3 border rounded-xl text-center outline-none focus:ring-2 transition-all bg-slate-50 dark:bg-slate-800/50 dark:text-white ${error
                    ? 'border-red-300 dark:border-red-500/50 bg-red-50 dark:bg-red-900/20 focus:ring-red-500 text-red-600 dark:text-red-400 placeholder-red-300'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-blue-500'
                  }`}
              />
              {error && <p className="text-xs text-red-500 dark:text-red-400 mt-2 font-medium">비밀번호가 일치하지 않습니다.</p>}
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 py-3 bg-slate-100 dark:bg-slate-700/50 text-slate-700 dark:text-slate-200 rounded-xl font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {cancelText}
            </button>
            <button
              onClick={handleConfirm}
              disabled={isLoading}
              className="flex-1 py-3 bg-semantic-danger text-white rounded-xl font-bold hover:bg-red-700 shadow-lg shadow-red-500/30 transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading && <Loader2 size={18} className="animate-spin" />}
              {isLoading ? '처리 중...' : confirmText}
            </button>
          </div>
        </div>
    </AnimatedModal>
  );
};

export default ConfirmationModal;
