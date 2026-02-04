import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, parseISO, isToday, isYesterday, startOfDay } from "date-fns";
import { ko } from "date-fns/locale";

// Tailwind 클래스 병합 유틸리티
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// 날짜 포맷팅
export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "yyyy년 M월 d일", { locale: ko });
}

export function formatDateShort(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "M/d", { locale: ko });
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "yyyy년 M월 d일 HH:mm", { locale: ko });
}

export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;

  if (isToday(d)) {
    return "오늘";
  }
  if (isYesterday(d)) {
    return "어제";
  }

  return formatDistanceToNow(d, { addSuffix: true, locale: ko });
}

// 날짜를 ISO 문자열로 (시간 제외)
export function toDateString(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

// 오늘 날짜 (시간 제외)
export function getToday(): Date {
  return startOfDay(new Date());
}

// 스트릭 계산
export function calculateStreak(dates: Date[]): { current: number; longest: number } {
  if (dates.length === 0) {
    return { current: 0, longest: 0 };
  }

  const sortedDates = dates
    .map((d) => startOfDay(d).getTime())
    .sort((a, b) => b - a);

  const uniqueDates = Array.from(new Set(sortedDates));
  const today = startOfDay(new Date()).getTime();
  const oneDay = 24 * 60 * 60 * 1000;

  let current = 0;
  let longest = 0;
  let streak = 0;

  // 현재 스트릭 계산
  if (uniqueDates[0] === today || uniqueDates[0] === today - oneDay) {
    current = 1;
    for (let i = 1; i < uniqueDates.length; i++) {
      if (uniqueDates[i - 1] - uniqueDates[i] === oneDay) {
        current++;
      } else {
        break;
      }
    }
  }

  // 최장 스트릭 계산
  for (let i = 0; i < uniqueDates.length; i++) {
    if (i === 0 || uniqueDates[i - 1] - uniqueDates[i] === oneDay) {
      streak++;
      longest = Math.max(longest, streak);
    } else {
      streak = 1;
    }
  }

  return { current, longest };
}

// 퍼센트 계산
export function percentage(value: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((value / total) * 100);
}

// 플라이휠 완료율 계산
export function calculateFlywheelCompletion(progress: { [key: string]: boolean } | null): number {
  if (!progress) return 0;
  const total = Object.keys(progress).length;
  const completed = Object.values(progress).filter(Boolean).length;
  return percentage(completed, total);
}

// Wiki Link 관련 유틸리티
// [[개념명]] 패턴을 찾아서 배열로 반환
export function extractWikiLinks(text: string | null | undefined): string[] {
  if (!text) return [];
  const regex = /\[\[([^\]]+)\]\]/g;
  const matches: string[] = [];
  let match;
  while ((match = regex.exec(text)) !== null) {
    matches.push(match[1].trim());
  }
  return [...new Set(matches)]; // 중복 제거
}

// 텍스트에서 [[개념명]] 패턴이 있는지 확인
export function hasWikiLinks(text: string | null | undefined): boolean {
  if (!text) return false;
  return /\[\[([^\]]+)\]\]/.test(text);
}

// [[개념명]]을 파싱하여 {text, links} 형태로 반환
export interface WikiLinkPart {
  type: "text" | "link";
  content: string;
}

export function parseWikiLinks(text: string | null | undefined): WikiLinkPart[] {
  if (!text) return [];

  const parts: WikiLinkPart[] = [];
  const regex = /\[\[([^\]]+)\]\]/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    // 링크 이전의 텍스트
    if (match.index > lastIndex) {
      parts.push({
        type: "text",
        content: text.slice(lastIndex, match.index),
      });
    }
    // 링크
    parts.push({
      type: "link",
      content: match[1].trim(),
    });
    lastIndex = match.index + match[0].length;
  }

  // 마지막 텍스트
  if (lastIndex < text.length) {
    parts.push({
      type: "text",
      content: text.slice(lastIndex),
    });
  }

  return parts;
}
