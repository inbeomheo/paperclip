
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
    <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl animate-scale-in overflow-hidden">
        <div className="p-6 text-center">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            {verificationCode ? (
                <Lock size={24} className="text-red-600" />
            ) : (
                <AlertTriangle size={24} className="text-red-600" />
            )}
          </div>
          <h3 className="text-lg font-bold text-slate-800 mb-2">{title}</h3>
          <div className="text-sm text-slate-600 mb-6 leading-relaxed whitespace-pre-wrap break-keep">{message}</div>
          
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
                    className={`w-full px-4 py-2 border rounded-lg text-center outline-none focus:ring-2 transition-all ${
                        error 
                        ? 'border-red-300 bg-red-50 focus:ring-red-500 text-red-600 placeholder-red-300' 
                        : 'border-slate-300 focus:ring-blue-500'
                    }`}
                  />
                  {error && <p className="text-xs text-red-500 mt-2 font-medium">비밀번호가 일치하지 않습니다.</p>}
              </div>
          )}

          <div className="flex gap-3">
            <button 
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-medium hover:bg-slate-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {cancelText}
            </button>
            <button 
              onClick={handleConfirm}
              disabled={isLoading}
              className="flex-1 py-2.5 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 shadow-md shadow-red-600/20 transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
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
