"use client";

import {
  Bold,
  Italic,
  Code,
  Link,
  Heading2,
  List,
  CheckSquare,
  Quote,
  Table,
  FileCode,
  Eye,
  EyeOff,
  Columns,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type ViewMode = "edit" | "preview" | "split";

interface ToolbarProps {
  onInsert: (type: 'bold' | 'italic' | 'code' | 'link' | 'heading' | 'list' | 'checklist' | 'quote' | 'codeblock' | 'table') => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  className?: string;
}

const TOOLS = [
  { type: 'bold' as const, icon: Bold, label: '굵게 (Ctrl+B)' },
  { type: 'italic' as const, icon: Italic, label: '기울임 (Ctrl+I)' },
  { type: 'code' as const, icon: Code, label: '인라인 코드' },
  { type: 'link' as const, icon: Link, label: '링크 (Ctrl+K)' },
  { type: 'heading' as const, icon: Heading2, label: '제목' },
  { type: 'list' as const, icon: List, label: '목록' },
  { type: 'checklist' as const, icon: CheckSquare, label: '체크리스트' },
  { type: 'quote' as const, icon: Quote, label: '인용' },
  { type: 'codeblock' as const, icon: FileCode, label: '코드 블록' },
  { type: 'table' as const, icon: Table, label: '표' },
] as const;

const VIEW_MODES = [
  { mode: 'edit' as const, icon: EyeOff, label: '편집 모드' },
  { mode: 'split' as const, icon: Columns, label: '분할 뷰' },
  { mode: 'preview' as const, icon: Eye, label: '미리보기' },
] as const;

export function Toolbar({ onInsert, viewMode, onViewModeChange, className }: ToolbarProps) {
  return (
    <div className={cn(
      "flex items-center justify-between gap-1 p-1 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 rounded-t-lg",
      className
    )}>
      <div className="flex items-center gap-0.5 flex-wrap">
        {TOOLS.map(({ type, icon: Icon, label }) => (
          <button
            key={type}
            type="button"
            onClick={() => onInsert(type)}
            className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
            title={label}
          >
            <Icon className="h-4 w-4" />
          </button>
        ))}
      </div>

      <div className="flex items-center gap-0.5 border-l border-gray-300 dark:border-gray-600 pl-1">
        {VIEW_MODES.map(({ mode, icon: Icon, label }) => (
          <button
            key={mode}
            type="button"
            onClick={() => onViewModeChange(mode)}
            className={cn(
              "p-1.5 rounded transition-colors",
              viewMode === mode
                ? "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                : "hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400"
            )}
            title={label}
          >
            <Icon className="h-4 w-4" />
          </button>
        ))}
      </div>
    </div>
  );
}
