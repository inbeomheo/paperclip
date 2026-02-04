"use client";

import { useState, useRef, useCallback, useEffect, forwardRef } from "react";
import { useConcepts } from "@/hooks";
import { cn } from "@/lib/utils";
import { insertMarkdown } from "@/lib/markdown";
import { Toolbar, ViewMode } from "./toolbar";
import { MarkdownPreview } from "./markdown-preview";

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: string;
  className?: string;
  showToolbar?: boolean;
  defaultViewMode?: ViewMode;
}

export const MarkdownEditor = forwardRef<HTMLTextAreaElement, MarkdownEditorProps>(
  (
    {
      value,
      onChange,
      placeholder = "마크다운을 입력하세요...",
      minHeight = "200px",
      className,
      showToolbar = true,
      defaultViewMode = "edit",
    },
    ref
  ) => {
    const [viewMode, setViewMode] = useState<ViewMode>(defaultViewMode);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [suggestions, setSuggestions] = useState<Array<{ id: string; title: string }>>([]);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [cursorPosition, setCursorPosition] = useState({ top: 0, left: 0 });
    const [searchText, setSearchText] = useState("");

    const internalRef = useRef<HTMLTextAreaElement>(null);
    const textareaRef = (ref as React.RefObject<HTMLTextAreaElement>) || internalRef;
    const suggestionsRef = useRef<HTMLDivElement>(null);

    const { data: concepts } = useConcepts();

    // [[ 패턴 감지
    const detectWikiLinkPattern = useCallback(
      (text: string, cursorPos: number) => {
        const textBeforeCursor = text.slice(0, cursorPos);
        const lastOpenBracket = textBeforeCursor.lastIndexOf("[[");

        if (lastOpenBracket === -1) return null;

        const textAfterBracket = textBeforeCursor.slice(lastOpenBracket + 2);
        if (textAfterBracket.includes("]]")) return null;

        return {
          startIndex: lastOpenBracket,
          searchText: textAfterBracket,
        };
      },
      []
    );

    // 텍스트 변경 핸들러
    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newValue = e.target.value;
      const cursorPos = e.target.selectionStart;

      onChange(newValue);

      const pattern = detectWikiLinkPattern(newValue, cursorPos);

      if (pattern && concepts) {
        const filtered = concepts
          .filter((c) =>
            c.title.toLowerCase().includes(pattern.searchText.toLowerCase())
          )
          .slice(0, 8);

        setSuggestions(filtered);
        setSearchText(pattern.searchText);
        setSelectedIndex(0);

        if (filtered.length > 0) {
          setShowSuggestions(true);
          const textarea = textareaRef.current;
          if (textarea) {
            const lineHeight = 24;
            const lines = newValue.slice(0, cursorPos).split("\n");
            const top = lines.length * lineHeight;
            const left = (lines[lines.length - 1].length % 40) * 8;
            setCursorPosition({ top: Math.min(top, 100), left: Math.min(left, 200) });
          }
        } else {
          setShowSuggestions(false);
        }
      } else {
        setShowSuggestions(false);
      }
    };

    // 제안 선택
    const selectSuggestion = useCallback(
      (title: string) => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const currentValue = textarea.value;
        const cursorPos = textarea.selectionStart;
        const pattern = detectWikiLinkPattern(currentValue, cursorPos);

        if (pattern) {
          const before = currentValue.slice(0, pattern.startIndex);
          const after = currentValue.slice(cursorPos);
          const newValue = `${before}[[${title}]]${after}`;
          const newCursorPos = pattern.startIndex + title.length + 4;

          onChange(newValue);

          setTimeout(() => {
            textarea.selectionStart = newCursorPos;
            textarea.selectionEnd = newCursorPos;
            textarea.focus();
          }, 0);
        }

        setShowSuggestions(false);
      },
      [textareaRef, detectWikiLinkPattern, onChange]
    );

    // 툴바 삽입 핸들러
    const handleToolbarInsert = useCallback(
      (type: Parameters<typeof insertMarkdown>[3]) => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const { newValue, newCursorStart, newCursorEnd } = insertMarkdown(
          textarea.value,
          textarea.selectionStart,
          textarea.selectionEnd,
          type
        );

        onChange(newValue);

        setTimeout(() => {
          textarea.selectionStart = newCursorStart;
          textarea.selectionEnd = newCursorEnd;
          textarea.focus();
        }, 0);
      },
      [onChange, textareaRef]
    );

    // 키보드 단축키
    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      // Wiki-link 제안 네비게이션
      if (showSuggestions) {
        switch (e.key) {
          case "ArrowDown":
            e.preventDefault();
            setSelectedIndex((prev) =>
              prev < suggestions.length - 1 ? prev + 1 : 0
            );
            return;
          case "ArrowUp":
            e.preventDefault();
            setSelectedIndex((prev) =>
              prev > 0 ? prev - 1 : suggestions.length - 1
            );
            return;
          case "Enter":
            if (suggestions[selectedIndex]) {
              e.preventDefault();
              selectSuggestion(suggestions[selectedIndex].title);
            }
            return;
          case "Escape":
            e.preventDefault();
            setShowSuggestions(false);
            return;
          case "Tab":
            if (suggestions[selectedIndex]) {
              e.preventDefault();
              selectSuggestion(suggestions[selectedIndex].title);
            }
            return;
        }
      }

      // 마크다운 단축키
      if (e.ctrlKey || e.metaKey) {
        switch (e.key.toLowerCase()) {
          case "b":
            e.preventDefault();
            handleToolbarInsert("bold");
            break;
          case "i":
            e.preventDefault();
            handleToolbarInsert("italic");
            break;
          case "k":
            e.preventDefault();
            handleToolbarInsert("link");
            break;
        }
      }
    };

    // 외부 클릭 시 제안 닫기
    useEffect(() => {
      const handleClickOutside = (e: MouseEvent) => {
        if (
          suggestionsRef.current &&
          !suggestionsRef.current.contains(e.target as Node) &&
          textareaRef.current &&
          !textareaRef.current.contains(e.target as Node)
        ) {
          setShowSuggestions(false);
        }
      };

      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [textareaRef]);

    return (
      <div className={cn("border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden", className)}>
        {showToolbar && (
          <Toolbar
            onInsert={handleToolbarInsert}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
          />
        )}

        <div
          className={cn(
            "relative",
            viewMode === "split" && "grid grid-cols-2 divide-x divide-gray-200 dark:divide-gray-700"
          )}
          style={{ minHeight }}
        >
          {/* 에디터 */}
          {(viewMode === "edit" || viewMode === "split") && (
            <div className="relative">
              <textarea
                ref={textareaRef}
                value={value}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                className={cn(
                  "w-full h-full p-3 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100",
                  "placeholder:text-gray-400 dark:placeholder:text-gray-500",
                  "focus:outline-none resize-none font-mono text-sm",
                  viewMode === "split" ? "min-h-full" : ""
                )}
                style={{ minHeight: viewMode === "split" ? minHeight : undefined }}
              />

              {/* Wiki-link 자동완성 */}
              {showSuggestions && suggestions.length > 0 && (
                <div
                  ref={suggestionsRef}
                  className="absolute z-50 w-64 max-h-48 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-600 dark:bg-gray-800"
                  style={{
                    top: cursorPosition.top + 30,
                    left: Math.min(cursorPosition.left, 100),
                  }}
                >
                  <div className="px-2 py-1.5 text-xs text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700">
                    개념 연결 ({searchText && `"${searchText}" 검색`})
                  </div>
                  {suggestions.map((concept, index) => (
                    <button
                      key={concept.id}
                      type="button"
                      className={cn(
                        "w-full px-3 py-2 text-left text-sm transition-colors",
                        index === selectedIndex
                          ? "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                          : "hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200"
                      )}
                      onClick={() => selectSuggestion(concept.title)}
                    >
                      {concept.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 미리보기 */}
          {(viewMode === "preview" || viewMode === "split") && (
            <div
              className={cn(
                "p-3 bg-gray-50 dark:bg-gray-900 overflow-auto",
                viewMode === "preview" ? "" : "min-h-full"
              )}
              style={{ minHeight: viewMode === "preview" ? minHeight : undefined }}
            >
              {value ? (
                <MarkdownPreview content={value} />
              ) : (
                <p className="text-gray-400 dark:text-gray-500 text-sm italic">
                  미리보기가 여기에 표시됩니다...
                </p>
              )}
            </div>
          )}
        </div>

        {/* 도움말 */}
        <div className="px-3 py-1.5 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 text-xs text-gray-500 dark:text-gray-400">
          <span className="mr-4">[[로 개념 연결</span>
          <span className="mr-4">Ctrl+B 굵게</span>
          <span className="mr-4">Ctrl+I 기울임</span>
          <span>Ctrl+K 링크</span>
        </div>
      </div>
    );
  }
);

MarkdownEditor.displayName = "MarkdownEditor";
