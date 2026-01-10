/**
 * OAuth Callback Page
 *
 * Supabase OAuth 로그인 후 리다이렉트되는 페이지
 */

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export function AuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {
    // Supabase가 URL fragment에서 토큰을 자동으로 처리함
    // useAuth의 onAuthStateChange 리스너가 SIGNED_IN 이벤트를 감지
    // 잠시 후 홈으로 리다이렉트
    const timer = setTimeout(() => {
      navigate('/', { replace: true });
    }, 1000);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
        <p className="text-gray-600">로그인 처리 중...</p>
      </div>
    </div>
  );
}
