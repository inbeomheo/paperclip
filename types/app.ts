export type AppTab =
  | 'dashboard'
  | 'inventory'
  | 'orders'
  | 'history'
  | 'suppliers'
  | 'documents'
  | 'manual'
  | 'quantity'
  | 'updates';

export type TabMap = Record<string, AppTab>;
