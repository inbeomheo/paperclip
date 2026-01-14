
import React, { useState, useEffect, useRef } from 'react';
import { AlertTriangle, Lock, Loader2 } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';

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

  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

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

  if (!isOpen) return null;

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
    <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4 backdrop-blur-md animate-fade-in">
      <div className="bg-white/90 dark:bg-[#1C1C1E]/90 backdrop-blur-xl rounded-[24px] w-full max-w-sm shadow-2xl ring-1 ring-black/5 dark:ring-white/10 animate-scale-in overflow-hidden">
        <div className="p-6 text-center">
          <div className="w-12 h-12 bg-red-100 dark:bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            {verificationCode ? (
              <Lock size={24} className="text-[#FF3B30] dark:text-[#FF453A]" />
            ) : (
              <AlertTriangle size={24} className="text-[#FF3B30] dark:text-[#FF453A]" />
            )}
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{title}</h3>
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
              className="flex-1 py-3 bg-[#FF3B30] text-white rounded-xl font-bold hover:bg-[#D70015] shadow-lg shadow-red-500/30 transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading && <Loader2 size={18} className="animate-spin" />}
              {isLoading ? '처리 중...' : confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;
