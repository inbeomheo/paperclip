"use client";

import { Calendar, Brain, Check, Clock, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CalendarEvent } from "@/hooks/use-calendar-events";

interface CalendarEventItemProps {
  event: CalendarEvent;
  compact?: boolean;
  onClick?: () => void;
}

export function CalendarEventItem({
  event,
  compact = false,
  onClick,
}: CalendarEventItemProps) {
  const isDaily = event.type === "daily";
  const Icon = isDaily ? Calendar : Brain;

  const statusColors = {
    completed: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
    partial: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
    pending: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  };

  const StatusIcon = {
    completed: Check,
    partial: Clock,
    pending: AlertCircle,
  }[event.status];

  if (compact) {
    return (
      <button
        onClick={onClick}
        className={cn(
          "w-full flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors",
          isDaily
            ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 hover:bg-blue-200 dark:hover:bg-blue-900/50"
            : "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400 hover:bg-purple-200 dark:hover:bg-purple-900/50"
        )}
      >
        <Icon className="h-3 w-3 shrink-0" />
        <span className="truncate">{event.title}</span>
        {event.metadata?.dueCount && event.metadata.dueCount > 1 && (
          <span className="ml-auto text-[10px] opacity-70">
            {event.metadata.dueCount}
          </span>
        )}
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-start gap-3 p-3 rounded-lg border transition-colors text-left",
        "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
      )}
    >
      <div
        className={cn(
          "p-2 rounded-lg",
          isDaily
            ? "bg-blue-100 dark:bg-blue-900/30"
            : "bg-purple-100 dark:bg-purple-900/30"
        )}
      >
        <Icon
          className={cn(
            "h-5 w-5",
            isDaily
              ? "text-blue-600 dark:text-blue-400"
              : "text-purple-600 dark:text-purple-400"
          )}
        />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h4 className="font-medium text-sm text-gray-900 dark:text-gray-100">
            {event.title}
          </h4>
          <span
            className={cn(
              "inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium",
              statusColors[event.status]
            )}
          >
            <StatusIcon className="h-2.5 w-2.5" />
            {event.status === "completed"
              ? "완료"
              : event.status === "partial"
              ? "진행중"
              : "대기"}
          </span>
        </div>
        {event.description && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
            {event.description}
          </p>
        )}
        {event.metadata?.completion !== undefined && (
          <div className="mt-2">
            <div className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 dark:bg-blue-400 rounded-full transition-all"
                style={{ width: `${event.metadata.completion}%` }}
              />
            </div>
            <span className="text-[10px] text-gray-500 dark:text-gray-400">
              {event.metadata.completion}% 완료
            </span>
          </div>
        )}
      </div>
    </button>
  );
}
