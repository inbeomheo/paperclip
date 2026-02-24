import { customAlphabet } from "nanoid";

// URL-safe 토큰 생성
const generateToken = customAlphabet(
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
  12
);

/**
 * 공유 토큰 생성
 */
export function createShareToken(): string {
  return generateToken();
}

/**
 * 공유 URL 생성
 */
export function getShareUrl(token: string, baseUrl?: string): string {
  const base = baseUrl || (typeof window !== "undefined" ? window.location.origin : "");
  return `${base}/share/${token}`;
}

/**
 * 만료 시간 계산
 */
export function calculateExpiry(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}
