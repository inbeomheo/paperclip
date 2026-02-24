"use client";

import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "compound-growth-bookmarks";

export function useBookmarks() {
  const [bookmarks, setBookmarksState] = useState<Set<string>>(new Set());
  const [isLoaded, setIsLoaded] = useState(false);

  // 로컬 스토리지에서 북마크 로드
  useEffect(() => {
    if (typeof window === "undefined") return;

    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setBookmarksState(new Set(parsed));
      } catch {
        setBookmarksState(new Set());
      }
    }
    setIsLoaded(true);
  }, []);

  // 북마크 저장
  const saveBookmarks = useCallback((newBookmarks: Set<string>) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(newBookmarks)));
    }
  }, []);

  // 북마크 토글
  const toggleBookmark = useCallback((conceptId: string) => {
    setBookmarksState((prev) => {
      const newBookmarks = new Set(prev);
      if (newBookmarks.has(conceptId)) {
        newBookmarks.delete(conceptId);
      } else {
        newBookmarks.add(conceptId);
      }
      saveBookmarks(newBookmarks);
      return newBookmarks;
    });
  }, [saveBookmarks]);

  // 북마크 여부 확인
  const isBookmarked = useCallback(
    (conceptId: string) => bookmarks.has(conceptId),
    [bookmarks]
  );

  // 북마크 추가
  const addBookmark = useCallback((conceptId: string) => {
    setBookmarksState((prev) => {
      const newBookmarks = new Set(prev);
      newBookmarks.add(conceptId);
      saveBookmarks(newBookmarks);
      return newBookmarks;
    });
  }, [saveBookmarks]);

  // 북마크 제거
  const removeBookmark = useCallback((conceptId: string) => {
    setBookmarksState((prev) => {
      const newBookmarks = new Set(prev);
      newBookmarks.delete(conceptId);
      saveBookmarks(newBookmarks);
      return newBookmarks;
    });
  }, [saveBookmarks]);

  return {
    bookmarks: Array.from(bookmarks),
    isBookmarked,
    toggleBookmark,
    addBookmark,
    removeBookmark,
    isLoaded,
  };
}
