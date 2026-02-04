"use client";

import { useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";

interface ShortcutHandlers {
  onNewConcept?: () => void;
  onSearch?: () => void;
}

export function useKeyboardShortcuts(handlers: ShortcutHandlers = {}) {
  const router = useRouter();
  const lastKeyRef = useRef<string | null>(null);
  const lastKeyTimeRef = useRef<number>(0);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // 입력 필드에서는 단축키 무시
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        return;
      }

      const now = Date.now();

      // Ctrl+N: 새 개념
      if ((e.ctrlKey || e.metaKey) && e.key === "n") {
        e.preventDefault();
        handlers.onNewConcept?.();
        return;
      }

      // G 시퀀스 단축키 (500ms 내에 연속 입력)
      if (lastKeyRef.current === "g" && now - lastKeyTimeRef.current < 500) {
        switch (e.key.toLowerCase()) {
          case "d":
            e.preventDefault();
            router.push("/");
            break;
          case "c":
            e.preventDefault();
            router.push("/concepts");
            break;
          case "g":
            e.preventDefault();
            router.push("/graph");
            break;
          case "n":
            e.preventDefault();
            router.push("/daily");
            break;
          case "f":
            e.preventDefault();
            router.push("/flashcards");
            break;
          case "s":
            e.preventDefault();
            router.push("/socrates");
            break;
        }
        lastKeyRef.current = null;
        return;
      }

      // G 키 누름 기록
      if (e.key.toLowerCase() === "g" && !e.ctrlKey && !e.metaKey) {
        lastKeyRef.current = "g";
        lastKeyTimeRef.current = now;
        return;
      }

      lastKeyRef.current = null;
    },
    [router, handlers]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);
}
