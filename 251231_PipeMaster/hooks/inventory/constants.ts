/**
 * 전역 localStorage 키 상수 정의
 * 모든 localStorage 접근은 이 상수를 통해야 합니다.
 */

export const STORAGE_KEYS = {
  // 핵심 데이터
  MATERIALS: 'pipeMaster_materials',
  TRANSACTIONS: 'pipeMaster_transactions',
  SUPPLIERS: 'pipeMaster_suppliers',
  AUTO_BACKUP_PREFIX: 'pipeMaster_backup_',

  // 클라우드 연동
  SUPABASE_URL: 'supabaseUrl',
  SUPABASE_KEY: 'supabaseKey',

  // API 키
  GEMINI_API_KEY: 'gemini_api_key',

  // UI 설정
  THEME: 'pipeMaster_theme',
  MOBILE_REDIRECT_CHOICE: 'mobileRedirectChoice',
  VISIBLE_COLUMNS: 'inventoryListVisibleColumns',
  COLUMN_WIDTHS: 'inventoryColumnWidths',
  COLUMN_LIST_WIDTHS: 'inventoryListColumnWidths',
  COLUMN_VISIBILITY: 'inventoryColumnVisibility',
  SPLIT_VIEW: 'inventoryListSplitView',

  // 최근 사용 데이터
  RECENT_PROJECTS: 'recentProjects',
  RECENT_LOCATIONS: 'recentLocations',
} as const;

export type StorageKey = typeof STORAGE_KEYS[keyof typeof STORAGE_KEYS];
