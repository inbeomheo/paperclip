"use client";

import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "dashboard-collapsed-widgets";

export function useWidgetCollapse() {
  const [collapsedWidgets, setCollapsedWidgets] = useState<Set<string>>(new Set());
  const [isHydrated, setIsHydrated] = useState(false);

  // localStorage에서 초기 상태 로드
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setCollapsedWidgets(new Set(parsed));
      }
    } catch (error) {
      console.error("Failed to load collapsed widgets:", error);
    }
    setIsHydrated(true);
  }, []);

  // 상태 변경 시 localStorage에 저장
  useEffect(() => {
    if (isHydrated) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...collapsedWidgets]));
      } catch (error) {
        console.error("Failed to save collapsed widgets:", error);
      }
    }
  }, [collapsedWidgets, isHydrated]);

  const toggleWidget = useCallback((widgetId: string) => {
    setCollapsedWidgets((prev) => {
      const next = new Set(prev);
      if (next.has(widgetId)) {
        next.delete(widgetId);
      } else {
        next.add(widgetId);
      }
      return next;
    });
  }, []);

  const isCollapsed = useCallback(
    (widgetId: string) => collapsedWidgets.has(widgetId),
    [collapsedWidgets]
  );

  const expandAll = useCallback(() => {
    setCollapsedWidgets(new Set());
  }, []);

  const collapseAll = useCallback((widgetIds: string[]) => {
    setCollapsedWidgets(new Set(widgetIds));
  }, []);

  return {
    isCollapsed,
    toggleWidget,
    expandAll,
    collapseAll,
    isHydrated,
  };
}
