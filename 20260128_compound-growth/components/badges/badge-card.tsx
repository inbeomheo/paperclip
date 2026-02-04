"use client";

import { format } from "date-fns";
import { ko } from "date-fns/locale";

interface BadgeCardProps {
  emoji: string;
  name: string;
  description: string;
  earned: boolean;
  earnedAt?: string | null;
  size?: "sm" | "md" | "lg";
}

export function BadgeCard({
  emoji,
  name,
  description,
  earned,
  earnedAt,
  size = "md",
}: BadgeCardProps) {
  const sizeClasses = {
    sm: "w-12 h-12 text-lg",
    md: "w-16 h-16 text-2xl",
    lg: "w-20 h-20 text-3xl",
  };

  return (
    <div
      className={`flex flex-col items-center text-center p-3 rounded-lg transition-all ${
        earned
          ? "bg-white dark:bg-gray-800 shadow-sm"
          : "bg-gray-100 dark:bg-gray-800/50 opacity-50 grayscale"
      }`}
    >
      <div
        className={`${sizeClasses[size]} flex items-center justify-center rounded-full ${
          earned
            ? "bg-gradient-to-br from-yellow-100 to-amber-200 dark:from-yellow-900/30 dark:to-amber-800/30"
            : "bg-gray-200 dark:bg-gray-700"
        }`}
      >
        {emoji}
      </div>
      <p className={`mt-2 font-medium dark:text-white ${size === "sm" ? "text-xs" : "text-sm"}`}>
        {name}
      </p>
      <p className={`text-gray-500 dark:text-gray-400 ${size === "sm" ? "text-[10px]" : "text-xs"}`}>
        {description}
      </p>
      {earned && earnedAt && (
        <p className="text-[10px] text-blue-500 dark:text-blue-400 mt-1">
          {format(new Date(earnedAt), "M월 d일", { locale: ko })} 획득
        </p>
      )}
    </div>
  );
}
