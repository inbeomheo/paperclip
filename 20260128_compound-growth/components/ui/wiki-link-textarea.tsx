"use client";

import { useState, useRef, useEffect, useCallback, forwardRef } from "react";
import { useConcepts } from "@/hooks";
import { cn } from "@/lib/utils";

interface WikiLinkTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  onValueChange?: (value: string) => void;
}

export const WikiLinkTextarea = forwardRef<HTMLTextAreaElement, WikiLinkTextareaProps>(
  ({ className, value, onChange, onValueChange, ...props }, ref) => {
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
        // 커서 이전 텍스트에서 마지막 [[ 찾기
        const textBeforeCursor = text.slice(0, cursorPos);
        const lastOpenBracket = textBeforeCursor.lastIndexOf("[[");

        if (lastOpenBracket === -1) {
          return null;
        }

        // [[ 이후에 ]] 가 없는지 확인
        const textAfterBracket = textBeforeCursor.slice(lastOpenBracket + 2);
        if (textAfterBracket.includes("]]")) {
          return null;
        }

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

      onChange?.(e);
      onValueChange?.(newValue);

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
          // 커서 위치 계산 (간단한 추정)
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
          const newCursorPos = pattern.startIndex + title.length + 4; // [[title]]

          // 값 업데이트
          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
            window.HTMLTextAreaElement.prototype,
            "value"
          )?.set;
          nativeInputValueSetter?.call(textarea, newValue);

          const event = new Event("input", { bubbles: true });
          textarea.dispatchEvent(event);

          onValueChange?.(newValue);

          // 커서 위치 설정
          setTimeout(() => {
            textarea.selectionStart = newCursorPos;
            textarea.selectionEnd = newCursorPos;
            textarea.focus();
          }, 0);
        }

        setShowSuggestions(false);
      },
      [textareaRef, detectWikiLinkPattern, onValueChange]
    );

    // 키보드 네비게이션
    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (!showSuggestions) return;

      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev < suggestions.length - 1 ? prev + 1 : 0
          );
          break;
        case "ArrowUp":
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev > 0 ? prev - 1 : suggestions.length - 1
          );
          break;
        case "Enter":
          if (suggestions[selectedIndex]) {
            e.preventDefault();
            selectSuggestion(suggestions[selectedIndex].title);
          }
          break;
        case "Escape":
          e.preventDefault();
          setShowSuggestions(false);
          break;
        case "Tab":
          if (suggestions[selectedIndex]) {
            e.preventDefault();
            selectSuggestion(suggestions[selectedIndex].title);
          }
          break;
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
      <div className="relative">
        <textarea
          ref={textareaRef}
          className={cn(
            "flex min-h-[100px] w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm",
            "placeholder:text-gray-400 dark:placeholder:text-gray-500",
            "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent",
            "disabled:cursor-not-allowed disabled:opacity-50",
            "resize-y",
            "dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100",
            className
          )}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          {...props}
        />

        {/* 자동완성 제안 드롭다운 */}
        {showSuggestions && suggestions.length > 0 && (
          <div
            ref={suggestionsRef}
            className="absolute z-50 mt-1 w-64 max-h-48 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-600 dark:bg-gray-800"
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

        {/* 도움말 */}
        <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
          [[를 입력하면 다른 개념과 연결할 수 있습니다.
        </p>
      </div>
    );
  }
);

WikiLinkTextarea.displayName = "WikiLinkTextarea";
