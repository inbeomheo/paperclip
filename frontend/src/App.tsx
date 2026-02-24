import { Routes, Route, Link, Navigate } from 'react-router-dom';
import { Login, AuthCallback, Workflows, Editor } from '@/pages';
import { useAuth } from '@/hooks/useAuth';

function App() {
  return (
    <div className="min-h-screen bg-surface-secondary">
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route
          path="/workflows"
          element={
            <ProtectedRoute>
              <Workflows />
            </ProtectedRoute>
          }
        />
        <Route
          path="/editor"
          element={
            <ProtectedRoute>
              <Editor />
            </ProtectedRoute>
          }
        />
        <Route
          path="/editor/:workflowId"
          element={
            <ProtectedRoute>
              <Editor />
            </ProtectedRoute>
          }
        />
      </Routes>
    </div>
  );
}

// Protected Route Component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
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
                to="/workflows"
                className="px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-600 transition-colors"
              >
                내 워크플로우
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

export default App;
