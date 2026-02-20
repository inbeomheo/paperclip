import {
  Zap,
  LayoutDashboard,
  Package,
  ShoppingCart,
  BarChart3,
  ClipboardList,
  FileText,
  Building2,
  Cloud,
  Settings,
  HelpCircle,
} from 'lucide-react';
import type { ComponentType } from 'react';

export interface ManualNavItem {
  id: string;
  icon: ComponentType<{ size?: number }>;
  label: string;
}

export const manualNavItems: ManualNavItem[] = [
  { id: 'start', icon: Zap, label: '시작하기' },
  { id: 'dashboard', icon: LayoutDashboard, label: '대시보드' },
  { id: 'inventory', icon: Package, label: '자재 현황' },
  { id: 'orders', icon: ShoppingCart, label: '발주 관리' },
  { id: 'quantity', icon: BarChart3, label: '물량 현황' },
  { id: 'history', icon: ClipboardList, label: '입출고 이력' },
  { id: 'documents', icon: FileText, label: '성적서 관리' },
  { id: 'suppliers', icon: Building2, label: '거래처 관리' },
  { id: 'cloud', icon: Cloud, label: '클라우드' },
  { id: 'settings', icon: Settings, label: '설정 & 팁' },
  { id: 'faq', icon: HelpCircle, label: 'FAQ' },
];

export const heroTags = [
  { label: '실시간 재고', color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800' },
  { label: '물량 현황', color: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-400 border-cyan-200 dark:border-cyan-800' },
  { label: 'AI 분석', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800' },
  { label: '다크모드', color: 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600' },
  { label: 'PWA 지원', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800' },
];
