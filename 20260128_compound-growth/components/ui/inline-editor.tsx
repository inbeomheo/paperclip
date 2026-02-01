"use client";

import { useState, useRef, useEffect, useCallback, forwardRef, useImperativeHandle } from "react";
import { Pencil, Check, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface InlineEditorProps {
  value: string;
  onSave: (value: string) => Promise<void>;
  multiline?: boolean;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  minLength?: number;
  maxLength?: number;
  disabled?: boolean;
}

export interface InlineEditorRef {
  startEdit: () => void;
}

export const InlineEditor = forwardRef<InlineEditorRef, InlineEditorProps>(function InlineEditor({
  value,
  onSave,
  multiline = false,
  placeholder = "클릭하여 편집",
  className,
  inputClassName,
  minLength = 0,
  maxLength,
  disabled = false,
}: InlineEditorProps, ref: React.Ref<InlineEditorRef>) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(value);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  // 외부 value 변경 시 동기화
  useEffect(() => {
    if (!isEditing) {
      setEditValue(value);
    }
  }, [value, isEditing]);

  // 편집 모드 진입 시 포커스
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = useCallback(async () => {
    const trimmed = editValue.trim();

    // 유효성 검사
    if (minLength > 0 && trimmed.length < minLength) {
      setError(`최소 ${minLength}자 이상 입력해주세요`);
      return;
    }

    if (maxLength && trimmed.length > maxLength) {
      setError(`최대 ${maxLength}자까지 입력 가능합니다`);
      return;
    }

    // 변경 없으면 취소
    if (trimmed === value) {
      setIsEditing(false);
      setError(null);
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      await onSave(trimmed);
      setIsEditing(false);
    } catch (err) {
      setError("저장에 실패했습니다");
      console.error("Failed to save:", err);
    } finally {
      setIsSaving(false);
    }
  }, [editValue, value, minLength, maxLength, onSave]);

  const handleCancel = useCallback(() => {
    setEditValue(value);
    setIsEditing(false);
    setError(null);
  }, [value]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleCancel();
      } else if (e.key === "Enter") {
        if (multiline) {
          // 다중행: Cmd/Ctrl + Enter로 저장
          if (e.metaKey || e.ctrlKey) {
            e.preventDefault();
            handleSave();
          }
        } else {
          // 단일행: Enter로 저장
          e.preventDefault();
          handleSave();
        }
      }
    },
    [multiline, handleSave, handleCancel]
  );

  // 편집 모드 시작
  const startEditing = useCallback(() => {
    if (!disabled) {
      setIsEditing(true);
    }
  }, [disabled]);

  // 외부에서 편집 모드 제어
  useImperativeHandle(ref, () => ({
    startEdit: startEditing,
  }), [startEditing]);

  if (isEditing) {
    return (
      <div className={cn("relative", className)}>
        {multiline ? (
          <textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSaving}
            placeholder={placeholder}
            className={cn(
              "w-full px-3 py-2 rounded-lg border border-blue-300 dark:border-blue-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white",
              "focus:outline-none focus:ring-2 focus:ring-blue-500",
              "resize-none min-h-[100px]",
              inputClassName
            )}
          />
        ) : (
          <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSaving}
            placeholder={placeholder}
            className={cn(
              "w-full px-3 py-2 rounded-lg border border-blue-300 dark:border-blue-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white",
              "focus:outline-none focus:ring-2 focus:ring-blue-500",
              inputClassName
            )}
          />
        )}

        {/* 에러 메시지 */}
        {error && <p className="text-xs text-red-500 mt-1">{error}</p>}

        {/* 액션 버튼 */}
        <div className="flex items-center gap-1 mt-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-blue-500 hover:bg-blue-600 rounded disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Check className="h-3 w-3" />
            )}
            저장
          </button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={isSaving}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded disabled:opacity-50"
          >
            <X className="h-3 w-3" />
            취소
          </button>
          <span className="text-xs text-gray-400 ml-2">
            {multiline ? "Ctrl+Enter로 저장" : "Enter로 저장"}, Esc로 취소
          </span>
        </div>
      </div>
    );
  }

  // 표시 모드
  return (
    <div
      onClick={startEditing}
      className={cn(
        "group cursor-pointer rounded-lg transition-colors",
        !disabled && "hover:bg-gray-50 dark:hover:bg-gray-800",
        className
      )}
    >
      <div className="flex items-start gap-2">
        <span className={cn("flex-1", !value && "text-gray-400 dark:text-gray-500")}>
          {value || placeholder}
        </span>
        {!disabled && (
          <Pencil className="h-4 w-4 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-0.5" />
        )}
      </div>
    </div>
  );
});
