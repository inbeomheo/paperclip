"use client";

import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";

interface FocusSession {
  startTime: Date;
  endTime?: Date;
  duration: number; // 분
  type: "pomodoro" | "freeform";
  completed: boolean;
}

interface FocusModeContextType {
  isActive: boolean;
  isPaused: boolean;
  remainingTime: number | null; // 초 (포모도로용)
  sessionType: "pomodoro" | "freeform" | null;
  sessions: FocusSession[];

  startFocus: (type: "pomodoro" | "freeform", duration?: number) => void;
  stopFocus: () => void;
  pauseFocus: () => void;
  resumeFocus: () => void;
}

const FocusModeContext = createContext<FocusModeContextType | null>(null);

const POMODORO_DURATION = 25 * 60; // 25분

export function FocusModeProvider({ children }: { children: ReactNode }) {
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [remainingTime, setRemainingTime] = useState<number | null>(null);
  const [sessionType, setSessionType] = useState<"pomodoro" | "freeform" | null>(null);
  const [sessionStart, setSessionStart] = useState<Date | null>(null);
  const [sessions, setSessions] = useState<FocusSession[]>([]);

  // 타이머 효과
  useEffect(() => {
    if (!isActive || isPaused || remainingTime === null) return;

    const timer = setInterval(() => {
      setRemainingTime((prev) => {
        if (prev === null || prev <= 0) {
          // 포모도로 완료
          clearInterval(timer);
          completeSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isActive, isPaused, remainingTime]);

  const completeSession = useCallback(() => {
    if (sessionStart && sessionType) {
      const endTime = new Date();
      const duration = Math.round(
        (endTime.getTime() - sessionStart.getTime()) / 60000
      );

      setSessions((prev) => [
        ...prev,
        {
          startTime: sessionStart,
          endTime,
          duration,
          type: sessionType,
          completed: true,
        },
      ]);

      // 알림
      if (Notification.permission === "granted") {
        new Notification("포모도로 완료!", {
          body: "잘했어요! 잠시 휴식을 취하세요.",
          icon: "/icon-192.png",
        });
      }
    }

    setIsActive(false);
    setIsPaused(false);
    setRemainingTime(null);
    setSessionType(null);
    setSessionStart(null);
  }, [sessionStart, sessionType]);

  const startFocus = useCallback((type: "pomodoro" | "freeform", duration?: number) => {
    // 알림 권한 요청
    if (Notification.permission === "default") {
      Notification.requestPermission();
    }

    setIsActive(true);
    setIsPaused(false);
    setSessionType(type);
    setSessionStart(new Date());

    if (type === "pomodoro") {
      setRemainingTime(duration || POMODORO_DURATION);
    } else {
      setRemainingTime(null);
    }
  }, []);

  const stopFocus = useCallback(() => {
    if (sessionStart && sessionType) {
      const endTime = new Date();
      const duration = Math.round(
        (endTime.getTime() - sessionStart.getTime()) / 60000
      );

      setSessions((prev) => [
        ...prev,
        {
          startTime: sessionStart,
          endTime,
          duration,
          type: sessionType,
          completed: remainingTime === 0,
        },
      ]);
    }

    setIsActive(false);
    setIsPaused(false);
    setRemainingTime(null);
    setSessionType(null);
    setSessionStart(null);
  }, [sessionStart, sessionType, remainingTime]);

  const pauseFocus = useCallback(() => {
    setIsPaused(true);
  }, []);

  const resumeFocus = useCallback(() => {
    setIsPaused(false);
  }, []);

  return (
    <FocusModeContext.Provider
      value={{
        isActive,
        isPaused,
        remainingTime,
        sessionType,
        sessions,
        startFocus,
        stopFocus,
        pauseFocus,
        resumeFocus,
      }}
    >
      {children}
    </FocusModeContext.Provider>
  );
}

export function useFocusMode() {
  const context = useContext(FocusModeContext);
  if (!context) {
    throw new Error("useFocusMode must be used within a FocusModeProvider");
  }
  return context;
}
