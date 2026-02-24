"use client";

import { useState, useEffect, useCallback } from "react";

export interface LearningGoal {
  dailyConcepts: number;
  dailyFlashcards: number;
  weeklyNotes: number;
}

const DEFAULT_GOALS: LearningGoal = {
  dailyConcepts: 1,
  dailyFlashcards: 10,
  weeklyNotes: 5,
};

const STORAGE_KEY = "compound-growth-goals";

export function useGoals() {
  const [goals, setGoalsState] = useState<LearningGoal>(DEFAULT_GOALS);
  const [isLoaded, setIsLoaded] = useState(false);

  // 로컬 스토리지에서 목표 로드
  useEffect(() => {
    if (typeof window === "undefined") return;

    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setGoalsState({ ...DEFAULT_GOALS, ...parsed });
      } catch {
        setGoalsState(DEFAULT_GOALS);
      }
    }
    setIsLoaded(true);
  }, []);

  // 목표 저장
  const setGoals = useCallback((newGoals: Partial<LearningGoal>) => {
    setGoalsState((prev) => {
      const updated = { ...prev, ...newGoals };
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      }
      return updated;
    });
  }, []);

  // 목표 초기화
  const resetGoals = useCallback(() => {
    setGoalsState(DEFAULT_GOALS);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_GOALS));
    }
  }, []);

  return {
    goals,
    setGoals,
    resetGoals,
    isLoaded,
  };
}
