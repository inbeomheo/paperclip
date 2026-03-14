/**
 * Design Token System - PipeMaster
 * 일관된 UI 스타일을 위한 중앙 집중식 토큰 정의
 */

// === 카드 스타일 ===
export const CARD = {
  // Dashboard 히어로
  hero: 'bg-white/80 dark:bg-white/[0.04] backdrop-blur-xl rounded-hero shadow-card border border-slate-200/60 dark:border-slate-700 ring-1 ring-black/5',

  // 메인 섹션 래퍼 (툴바, 테이블, 컨트롤 패널)
  section: 'rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700',

  // 서브 카드 (그리드 아이템, 모바일 카드, 리스트 항목)
  sub: 'rounded-xl shadow-sm border border-slate-200/60 dark:border-slate-700',

  // 툴바/필터바 (sticky 헤더, 필터 섹션 등)
  toolbar: 'rounded-xl shadow-card border border-slate-200/60 dark:border-slate-700',

  // 빈 상태
  empty: 'rounded-2xl shadow-card border-2 border-slate-200/60 dark:border-slate-700',
} as const;

// === 폼 요소 ===
export const SELECT = {
  // <select> 기본 스타일
  base: 'bg-white dark:bg-slate-800 dark:text-slate-100',
  // <option> 기본 스타일 (다크모드 가독성)
  option: 'bg-white dark:bg-slate-800 dark:text-slate-100',
  // <optgroup> 기본 스타일
  optgroup: 'bg-white dark:bg-slate-800 dark:text-slate-100',
} as const;

// === 테이블 ===
export const TABLE = {
  // 테이블 래퍼 (섹션 카드 안)
  wrapper: 'bg-white dark:bg-slate-800',

  // 테이블 기본
  base: 'w-full text-left border-collapse',

  // thead
  thead: 'bg-slate-50/80 dark:bg-slate-700/80 backdrop-blur sticky top-0 z-30 border-b-2 border-slate-300 dark:border-slate-600',

  // th 기본 스타일
  th: 'p-4 text-xs font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider text-center',

  // th 구분선 (마지막 컬럼 제외)
  thBorder: 'border-r border-slate-200/60 dark:border-slate-700',

  // tbody 행 구분선
  tbodyDivider: 'divide-y divide-slate-200/60 dark:divide-slate-700',

  // 행 호버
  rowHover: 'hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors group align-top',

  // td 구분선 (마지막 컬럼 제외)
  tdBorder: 'border-r border-slate-200/60 dark:border-slate-700',
} as const;

// === 검색 입력 ===
export const SEARCH_INPUT = {
  // 검색 input 기본 스타일 (pl-10은 아이콘 공간, 호출 시 추가)
  base: 'w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-600 focus:ring-2 focus:ring-brand-500 outline-none transition-all shadow-sm',
} as const;

// === 모달 ===
export const MODAL = {
  overlay: 'fixed inset-0 bg-black/40 z-70 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in',
  content: 'bg-white/90 dark:bg-[#0a0a0a]/95 backdrop-blur-xl rounded-card shadow-2xl ring-1 ring-black/5 dark:ring-slate-700 animate-scale-in',
  priorityOverlay: 'fixed inset-0 bg-black/40 z-80 flex items-center justify-center p-4 backdrop-blur-md animate-fade-in',
} as const;
