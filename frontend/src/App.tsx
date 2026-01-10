import { Routes, Route } from 'react-router-dom';

function App() {
  return (
    <div className="min-h-screen bg-surface-secondary">
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/editor" element={<EditorPage />} />
        <Route path="/login" element={<LoginPage />} />
      </Routes>
    </div>
  );
}

// Placeholder pages - will be implemented in Phase 1+
function HomePage() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-text-primary mb-4">
          ClaudeFlow
        </h1>
        <p className="text-text-secondary mb-8">
          Claude Code Sub-agent Workflow Designer
        </p>
        <a
          href="/editor"
          className="px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-600 transition-colors"
        >
          워크플로우 에디터 열기
        </a>
      </div>
    </div>
  );
}

function EditorPage() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <p className="text-text-secondary">
        에디터 페이지 - Phase 2에서 구현 예정
      </p>
    </div>
  );
}

function LoginPage() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <p className="text-text-secondary">
        로그인 페이지 - Phase 1에서 구현 예정
      </p>
    </div>
  );
}

export default App;
