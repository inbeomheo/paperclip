"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useDeleteRelation } from "./use-relations";

interface UndoItem {
  relationId: string;
  conceptTitle: string;
  expiresAt: number;
}

const UNDO_TIMEOUT_MS = 5000; // 5초

export function useUndoRelation() {
  const [undoItem, setUndoItem] = useState<UndoItem | null>(null);
  const deleteRelation = useDeleteRelation();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // 타임아웃 정리
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Undo 아이템 등록
  const registerUndo = useCallback((relationId: string, conceptTitle: string) => {
    // 기존 타임아웃 정리
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    const expiresAt = Date.now() + UNDO_TIMEOUT_MS;
    setUndoItem({ relationId, conceptTitle, expiresAt });

    // 5초 후 자동 만료
    timeoutRef.current = setTimeout(() => {
      setUndoItem(null);
    }, UNDO_TIMEOUT_MS);
  }, []);

  // Undo 실행
  const undo = useCallback(async () => {
    if (!undoItem) return false;

    try {
      await deleteRelation.mutateAsync(undoItem.relationId);
      setUndoItem(null);

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      return true;
    } catch (error) {
      console.error("Failed to undo relation:", error);
      return false;
    }
  }, [undoItem, deleteRelation]);

  // Undo 취소 (수동 닫기)
  const dismiss = useCallback(() => {
    setUndoItem(null);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  }, []);

  return {
    undoItem,
    registerUndo,
    undo,
    dismiss,
    isUndoing: deleteRelation.isPending,
  };
}
