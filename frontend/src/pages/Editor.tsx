/**
 * Editor Page
 * 워크플로우 에디터 메인 페이지
 */

import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { WorkflowCanvas } from '@/components/canvas';
import { NodePanel } from '@/components/panels';
import { useEditorStore } from '@/stores/editorStore';
import { useWorkflow } from '@/hooks/useWorkflow';

export default function Editor() {
  const { workflowId } = useParams<{ workflowId: string }>();
  const navigate = useNavigate();
  const { loading, error, getWorkflow, saveWorkflow, exportWorkflow, validateWorkflow } =
    useWorkflow();

  const {
    workflowId: currentId,
    workflowName,
    isDirty,
    setWorkflow,
    reset,
  } = useEditorStore();

  const [saving, setSaving] = useState(false);
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    errors: string[];
    warnings: string[];
  } | null>(null);

  // Load workflow on mount or create new
  useEffect(() => {
    if (workflowId) {
      getWorkflow(workflowId);
    } else {
      // New workflow
      reset();
    }
  }, [workflowId, getWorkflow, reset]);

  // Handle save
  const handleSave = async () => {
    setSaving(true);
    const result = await saveWorkflow();
    setSaving(false);

    if (result && !currentId) {
      // Navigate to the created workflow
      navigate(`/editor/${result.id}`, { replace: true });
    }
  };

  // Handle export
  const handleExport = async () => {
    if (!currentId) return;

    const result = await exportWorkflow(currentId);
    if (result) {
      // Create and download zip file content preview
      const content = result.files
        .map((f) => `--- ${f.path} ---\n${f.content}`)
        .join('\n\n');

      // For now, show in console and create a downloadable text file
      console.log('Export result:', result);

      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename.replace('.zip', '.txt');
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  // Handle validate
  const handleValidate = async () => {
    if (!currentId) return;

    const result = await validateWorkflow(currentId);
    setValidationResult(result);
  };

  // Handle title change
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setWorkflow(currentId, e.target.value);
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => navigate('/workflows')}
            className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600"
          >
            목록으로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/workflows')}
            className="p-2 hover:bg-gray-100 rounded-md"
          >
            <svg
              className="w-5 h-5 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
          </button>

          <input
            type="text"
            value={workflowName}
            onChange={handleTitleChange}
            className="text-lg font-semibold bg-transparent border-none focus:outline-none focus:ring-2 focus:ring-blue-500 rounded px-2 py-1"
          />

          {isDirty && (
            <span className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded">
              저장되지 않음
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleValidate}
            className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-md"
          >
            검증
          </button>
          <button
            onClick={handleExport}
            disabled={!currentId}
            className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-md disabled:opacity-50"
          >
            내보내기
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-1.5 text-sm bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50"
          >
            {saving ? '저장 중...' : '저장'}
          </button>
        </div>
      </header>

      {/* Validation Result */}
      {validationResult && (
        <div
          className={`px-4 py-2 text-sm flex items-center justify-between ${
            validationResult.valid ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {validationResult.valid ? (
              <>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>워크플로우가 유효합니다.</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>
                  오류 {validationResult.errors.length}개, 경고 {validationResult.warnings.length}개
                </span>
              </>
            )}
          </div>
          <button
            onClick={() => setValidationResult(null)}
            className="hover:opacity-70"
          >
            ×
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Canvas */}
        <div className="flex-1">
          <WorkflowCanvas />
        </div>

        {/* Node Panel */}
        <NodePanel />
      </div>
    </div>
  );
}
