
import React, { useState } from 'react';
import { X, Lock, ShieldCheck, AlertCircle, LogIn } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdminSuccess: () => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onAdminSuccess }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password === 'hasco') {
        onAdminSuccess();
        setPassword('');
        onClose();
    } else {
        setError('비밀번호가 올바르지 않습니다.');
        setPassword('');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl animate-scale-in overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <ShieldCheck size={20} className="text-blue-600" />
            관리자 인증
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X size={20} className="text-slate-500" />
          </button>
        </div>

        <div className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm flex items-center gap-2 font-medium animate-shake border border-red-200">
                    <AlertCircle size={16} className="shrink-0" />
                    <span>{error}</span>
                </div>
                )}
                
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">관리자 비밀번호</label>
                    <div className="relative">
                        <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
                        <input 
                            type="password" 
                            required
                            autoFocus
                            className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            placeholder="비밀번호를 입력하세요"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>
                </div>

                <button 
                    type="submit"
                    className="w-full py-3 rounded-lg font-bold text-white shadow-md transition-all flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 shadow-blue-200"
                >
                    <LogIn size={18} />
                    인증하기
                </button>
            </form>
            
            <p className="text-center text-xs text-slate-400 mt-4">
                관리자 권한이 있어야 데이터를 수정할 수 있습니다.
            </p>
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
