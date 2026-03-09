/**
 * AIInsightCard - 로컬 데이터 분석 기반 AI 인사이트 카드
 */

import React, { useMemo } from 'react';
import { AlertTriangle, Lightbulb, Activity, Info, ChevronRight, Sparkles } from 'lucide-react';
import { Material, Transaction, Supplier } from '../types';
import { CARD, formatRelativeTime } from '../utils';
import { generateInsights, type Insight, type InsightType, type InsightSeverity } from '../services/insightService';

interface AIInsightCardProps {
  materials: Material[];
  transactions: Transaction[];
  suppliers: Supplier[];
  onNavigate: (tab: 'inventory' | 'orders' | 'history' | 'suppliers') => void;
}

const insightConfig: Record<InsightType, { icon: typeof AlertTriangle; color: string; bgColor: string; borderColor: string }> = {
  warning: {
    icon: AlertTriangle,
    color: 'text-amber-600 dark:text-amber-400',
    bgColor: 'bg-amber-50 dark:bg-amber-900/20',
    borderColor: 'border-amber-200 dark:border-amber-800/30',
  },
  recommendation: {
    icon: Lightbulb,
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-50 dark:bg-blue-900/20',
    borderColor: 'border-blue-200 dark:border-blue-800/30',
  },
  anomaly: {
    icon: Activity,
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-50 dark:bg-red-900/20',
    borderColor: 'border-red-200 dark:border-red-800/30',
  },
  info: {
    icon: Info,
    color: 'text-slate-600 dark:text-slate-400',
    bgColor: 'bg-slate-50 dark:bg-slate-800/50',
    borderColor: 'border-slate-200 dark:border-slate-700',
  },
};

const severityBadge: Record<InsightSeverity, { label: string; className: string }> = {
  critical: { label: '긴급', className: 'bg-red-500 text-white' },
  warning: { label: '주의', className: 'bg-amber-500 text-white' },
  info: { label: '정보', className: 'bg-blue-500 text-white' },
};

const AIInsightCard: React.FC<AIInsightCardProps> = ({ materials, transactions, suppliers, onNavigate }) => {
  const insights = useMemo(
    () => generateInsights(materials, transactions, suppliers),
    [materials, transactions, suppliers]
  );

  // severity 순서: critical > warning > info
  const sortedInsights = useMemo(() => {
    const order: Record<InsightSeverity, number> = { critical: 0, warning: 1, info: 2 };
    return [...insights].sort((a, b) => order[a.severity] - order[b.severity]);
  }, [insights]);

  return (
    <div className={`${CARD.hero} p-6 lg:col-span-4 md:col-span-2`}>
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl text-white">
          <Sparkles size={20} />
        </div>
        <div>
          <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">AI 인사이트</h3>
          <p className="text-xs text-slate-400 dark:text-slate-500">데이터 기반 자동 분석</p>
        </div>
      </div>

      {sortedInsights.length === 0 ? (
        <div className="flex items-center justify-center py-8 text-slate-400 dark:text-slate-500">
          <div className="text-center">
            <Sparkles size={32} className="mx-auto mb-2 opacity-30" />
            <p className="text-sm font-medium">현재 특이사항이 없습니다</p>
            <p className="text-xs mt-1">데이터가 쌓이면 인사이트가 표시됩니다</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sortedInsights.map((insight, idx) => {
            const config = insightConfig[insight.type];
            const Icon = config.icon;
            const badge = severityBadge[insight.severity];

            return (
              <div
                key={idx}
                className={`${config.bgColor} ${config.borderColor} border rounded-2xl p-4 flex items-start gap-3 group transition-all hover:shadow-sm`}
              >
                <div className={`p-1.5 rounded-lg ${config.color} shrink-0 mt-0.5`}>
                  <Icon size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${badge.className}`}>
                      {badge.label}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">
                      {formatRelativeTime(insight.createdAt)}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1">{insight.title}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{insight.description}</p>
                  {insight.basis && (
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 italic">
                      근거: {insight.basis}
                    </p>
                  )}
                  {insight.action && (
                    <button
                      onClick={() => onNavigate(insight.action!.tab)}
                      className={`mt-2 text-xs font-bold ${config.color} flex items-center gap-1 hover:underline`}
                    >
                      {insight.action.label} <ChevronRight size={12} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default React.memo(AIInsightCard);
