import { useMemo } from "react";
import { useDailyNotes, useFlashcards } from "@/hooks";
import { toDateString, calculateFlywheelCompletion } from "@/lib/utils";
import type { FlywheelProgress, DailyNote, Flashcard } from "@/types";

export type CalendarEventType = "daily" | "flashcard";

export interface CalendarEvent {
  id: string;
  type: CalendarEventType;
  date: string;
  title: string;
  description?: string;
  status: "completed" | "partial" | "pending";
  metadata?: {
    completion?: number;
    dueCount?: number;
  };
}

interface UseCalendarEventsOptions {
  limit?: number;
}

export function useCalendarEvents(options: UseCalendarEventsOptions = {}) {
  const { limit = 365 } = options;

  const { data: dailyNotes, isLoading: dailyLoading } = useDailyNotes(limit);
  const { data: flashcards, isLoading: flashcardsLoading } = useFlashcards();

  const events = useMemo(() => {
    const eventMap = new Map<string, CalendarEvent[]>();

    // 일간 노트 이벤트
    dailyNotes?.forEach((note: DailyNote) => {
      const dateStr = toDateString(new Date(note.date));
      const completion = calculateFlywheelCompletion(
        note.flywheelProgress as FlywheelProgress | null
      );

      const event: CalendarEvent = {
        id: `daily-${note.id}`,
        type: "daily",
        date: dateStr,
        title: "일간 노트",
        description: note.insightL5 || note.curiosity || undefined,
        status:
          completion === 100
            ? "completed"
            : completion > 0
            ? "partial"
            : "pending",
        metadata: { completion },
      };

      const existing = eventMap.get(dateStr) || [];
      eventMap.set(dateStr, [...existing, event]);
    });

    // 플래시카드 복습 일정
    const today = new Date();
    const futureLimit = new Date();
    futureLimit.setDate(today.getDate() + 30); // 앞으로 30일

    flashcards?.forEach((card: Flashcard) => {
      if (!card.nextReview) return;

      const reviewDate = new Date(card.nextReview);
      if (reviewDate > futureLimit) return;

      const dateStr = toDateString(reviewDate);
      const existing = eventMap.get(dateStr) || [];

      // 같은 날짜에 이미 플래시카드 이벤트가 있으면 카운트만 증가
      const flashcardEvent = existing.find((e) => e.type === "flashcard");
      if (flashcardEvent) {
        flashcardEvent.metadata = flashcardEvent.metadata || {};
        flashcardEvent.metadata.dueCount =
          (flashcardEvent.metadata.dueCount || 1) + 1;
        flashcardEvent.description = `${flashcardEvent.metadata.dueCount}개 복습 예정`;
      } else {
        const isPast = reviewDate < today;
        const event: CalendarEvent = {
          id: `flashcard-${dateStr}`,
          type: "flashcard",
          date: dateStr,
          title: "플래시카드 복습",
          description: "1개 복습 예정",
          status: isPast ? "pending" : "partial",
          metadata: { dueCount: 1 },
        };
        eventMap.set(dateStr, [...existing, event]);
      }
    });

    return eventMap;
  }, [dailyNotes, flashcards]);

  // 특정 날짜의 이벤트 가져오기
  const getEventsForDate = (date: Date): CalendarEvent[] => {
    const dateStr = toDateString(date);
    return events.get(dateStr) || [];
  };

  // 특정 월의 모든 이벤트 가져오기
  const getEventsForMonth = (year: number, month: number): Map<string, CalendarEvent[]> => {
    const result = new Map<string, CalendarEvent[]>();
    const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;

    events.forEach((evts, dateStr) => {
      if (dateStr.startsWith(prefix)) {
        result.set(dateStr, evts);
      }
    });

    return result;
  };

  return {
    events,
    getEventsForDate,
    getEventsForMonth,
    isLoading: dailyLoading || flashcardsLoading,
  };
}
