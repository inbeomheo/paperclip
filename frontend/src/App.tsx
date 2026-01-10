import { Routes, Route, Link } from 'react-router-dom';
import { Login, AuthCallback } from '@/pages';
import { useAuth } from '@/hooks/useAuth';

function App() {
  return (
    <div className="min-h-screen bg-surface-secondary">
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/editor" element={<EditorPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
      </Routes>
    </div>
  );
}

function HomePage() {
  const { user, isLoading, isAuthenticated, logout } = useAuth();

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-text-primary mb-4">
          ClaudeFlow
        </h1>
        <p className="text-text-secondary mb-8">
          Claude Code Sub-agent Workflow Designer
        </p>

        {isLoading ? (
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
        ) : isAuthenticated && user ? (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-3 mb-4">
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.display_name || user.email}
                  className="w-10 h-10 rounded-full"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-medium">
                  {(user.display_name || user.email)[0].toUpperCase()}
                </div>
              )}
              <span className="text-text-primary font-medium">
                {user.display_name || user.email}
              </span>
            </div>
            <div className="flex gap-3 justify-center">
              <Link
                to="/editor"
                className="px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-600 transition-colors"
              >
                워크플로우 에디터 열기
              </Link>
              <button
                onClick={logout}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
              >
                로그아웃
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Link
              to="/login"
              className="inline-block px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-600 transition-colors"
            >
              로그인하고 시작하기
            </Link>
            <p className="text-sm text-text-secondary">
              로그인하여 워크플로우를 저장하고 관리하세요
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function EditorPage() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-text-secondary mb-4">
            워크플로우 에디터를 사용하려면 로그인이 필요합니다.
          </p>
          <Link
            to="/login"
            className="inline-block px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-600 transition-colors"
          >
            로그인하기
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p className="text-text-secondary">
        에디터 페이지 - Phase 2에서 구현 예정
      </p>
    </div>
  );
}

export default App;
