import React, { useState, useMemo } from 'react';
import { useAuditLog } from '../../hooks/useAuditLog';
import { AuditAction, AuditEntityType } from '../../types/audit';
import { History, Search, Trash2 } from 'lucide-react';
import { CARD } from '../../utils';

const ACTION_LABELS: Record<AuditAction, { label: string; color: string }> = {
  CREATE: { label: '생성', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  UPDATE: { label: '수정', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  DELETE: { label: '삭제', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  RESTORE: { label: '복원', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
};

const ENTITY_LABELS: Record<AuditEntityType, string> = {
  material: '자재',
  transaction: '거래',
  supplier: '거래처',
};

const AuditLog: React.FC = () => {
  const { entries, clearOldEntries } = useAuditLog();
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<AuditEntityType | ''>('');
  const [filterAction, setFilterAction] = useState<AuditAction | ''>('');

  const filtered = useMemo(() => {
    return entries.filter(e => {
      if (filterType && e.entityType !== filterType) return false;
      if (filterAction && e.action !== filterAction) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!e.entityName.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [entries, filterType, filterAction, search]);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-xl">
            <History size={24} className="text-slate-600 dark:text-slate-300" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800 dark:text-slate-100">변경 이력</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">총 {entries.length}건의 기록</p>
          </div>
        </div>
        <button
          onClick={() => clearOldEntries(180)}
          className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
        >
          <Trash2 size={14} /> 6개월 이전 삭제
        </button>
      </div>

      {/* 필터 */}
      <div className={`${CARD.hero} p-4`}>
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="이름으로 검색..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-dark-elevated border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value as AuditEntityType | '')}
            className="px-3 py-2 bg-slate-50 dark:bg-dark-elevated border border-slate-200 dark:border-slate-700 rounded-lg text-sm"
          >
            <option value="">전체 유형</option>
            <option value="material">자재</option>
            <option value="transaction">거래</option>
            <option value="supplier">거래처</option>
          </select>
          <select
            value={filterAction}
            onChange={e => setFilterAction(e.target.value as AuditAction | '')}
            className="px-3 py-2 bg-slate-50 dark:bg-dark-elevated border border-slate-200 dark:border-slate-700 rounded-lg text-sm"
          >
            <option value="">전체 동작</option>
            <option value="CREATE">생성</option>
            <option value="UPDATE">수정</option>
            <option value="DELETE">삭제</option>
            <option value="RESTORE">복원</option>
          </select>
        </div>
      </div>

      {/* 항목 목록 */}
      <div className={`${CARD.hero} p-0 overflow-hidden`}>
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-400 dark:text-slate-500">
            <History size={40} className="mx-auto mb-3 opacity-30" />
            <p className="font-bold">기록이 없습니다</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700 max-h-[600px] overflow-y-auto custom-scrollbar">
            {filtered.map(entry => (
              <div key={entry.id} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${ACTION_LABELS[entry.action].color}`}>
                      {ACTION_LABELS[entry.action].label}
                    </span>
                    <span className="text-xs text-slate-400 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-full">
                      {ENTITY_LABELS[entry.entityType]}
                    </span>
                    <span className="font-bold text-sm text-slate-700 dark:text-slate-200">{entry.entityName}</span>
                  </div>
                  <span className="text-xs text-slate-400 dark:text-slate-500">{formatDate(entry.timestamp)}</span>
                </div>
                {entry.changes.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {entry.changes.map((ch, i) => (
                      <div key={i} className="text-xs text-slate-500 dark:text-slate-400 pl-4">
                        <span className="font-medium">{ch.field}</span>: <span className="text-red-400 line-through">{ch.from}</span> → <span className="text-emerald-500">{ch.to}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditLog;
