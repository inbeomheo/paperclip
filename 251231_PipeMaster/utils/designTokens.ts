/**
 * Design Token System - PipeMaster
 * 일관된 UI 스타일을 위한 중앙 집중식 토큰 정의
 */

// === 카드 스타일 ===
export const CARD = {
  hero: 'bg-white/80 dark:bg-dark-surface/80 backdrop-blur-xl rounded-hero shadow-card border border-white/20 dark:border-white/5 ring-1 ring-black/5',
  base: 'bg-white/80 dark:bg-dark-surface/80 backdrop-blur-xl rounded-card shadow-card border border-white/20 dark:border-white/5 ring-1 ring-black/5',
  elevated: 'bg-white dark:bg-dark-elevated rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700/60',
} as const;

// === 모달 ===
export const MODAL = {
  overlay: 'fixed inset-0 bg-black/40 z-70 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in',
  content: 'bg-white/90 dark:bg-dark-surface/90 backdrop-blur-xl rounded-card shadow-2xl ring-1 ring-black/5 dark:ring-white/10 animate-scale-in',
  priorityOverlay: 'fixed inset-0 bg-black/40 z-80 flex items-center justify-center p-4 backdrop-blur-md animate-fade-in',
} as const;

// === 버튼 ===
export const BTN = {
  primary: 'bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl transition-all shadow-md hover:shadow-lg active:scale-95',
  danger: 'bg-semantic-danger hover:bg-red-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-red-500/30',
  secondary: 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 font-bold rounded-xl hover:bg-slate-200 dark:hover:bg-white/15 transition-all',
  ghost: 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition-all',
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-6 py-3.5 text-base',
} as const;

// === 글래스 ===
export const GLASS = {
  heavy: 'backdrop-blur-xl backdrop-saturate-[180%]',
  standard: 'backdrop-blur-xl',
  subtle: 'backdrop-blur-md',
} as const;

// === 테마 색상 (meta theme-color) ===
export const THEME_COLORS = {
  light: '#ec782f',
  dark: '#1c1917',
} as const;
