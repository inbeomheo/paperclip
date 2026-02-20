
import React, { useState } from 'react';
import { Sparkles, Bug, Zap, AlertTriangle, ChevronDown, ChevronUp, Calendar, Tag, CheckCircle2, Rocket } from 'lucide-react';
import { APP_VERSION, changelog, typeConfig, ChangelogEntry } from '../data/changelog';

const UpdateLog: React.FC = () => {
  const [expandedVersions, setExpandedVersions] = useState<Set<string>>(new Set([changelog[0]?.version]));

  const toggleVersion = (version: string) => {
    setExpandedVersions(prev => {
      const next = new Set(prev);
      if (next.has(version)) {
        next.delete(version);
      } else {
        next.add(version);
      }
      return next;
    });
  };

  const getTypeIcon = (type: ChangelogEntry['type']) => {
    switch (type) {
      case 'feature': return <Sparkles size={16} />;
      case 'fix': return <Bug size={16} />;
      case 'improve': return <Zap size={16} />;
      case 'breaking': return <AlertTriangle size={16} />;
    }
  };

  const getTypeStyles = (type: ChangelogEntry['type']) => {
    const config = typeConfig[type];
    return {
      badge: `bg-${config.color}-50 dark:bg-${config.color}-900/20 text-${config.color}-700 dark:text-${config.color}-400 border-${config.color}-200 dark:border-${config.color}-800`,
      icon: `text-${config.color}-600 dark:text-${config.color}-400`,
      border: `border-l-${config.color}-500`
    };
  };

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto pb-24 animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-3 bg-brand-600 rounded-xl text-white shadow-lg shadow-brand-900/20">
            <Rocket size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100">업데이트 내역</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">PipeMaster 버전 히스토리</p>
          </div>
        </div>
      </div>

      {/* Current Version Banner */}
      <div className="bg-gradient-to-r from-brand-600 to-brand-700 rounded-2xl p-6 mb-8 text-white shadow-xl shadow-brand-900/20">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-brand-100 text-sm font-medium mb-1">현재 버전</p>
            <p className="text-3xl font-black">v{APP_VERSION}</p>
          </div>
          <div className="text-right">
            <p className="text-brand-100 text-sm">최근 업데이트</p>
            <p className="text-lg font-bold">{changelog[0]?.date}</p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-white/20">
          <p className="text-brand-100 text-sm">{changelog[0]?.title}</p>
        </div>
      </div>

      {/* Version Timeline */}
      <div className="space-y-4">
        {changelog.map((entry, index) => {
          const isExpanded = expandedVersions.has(entry.version);
          const isLatest = index === 0;
          const styles = getTypeStyles(entry.type);

          return (
            <div
              key={entry.version}
              className={`bg-white dark:bg-white/[0.04] rounded-xl border ${isLatest ? 'border-brand-200 dark:border-brand-800 ring-2 ring-brand-100 dark:ring-brand-900/30' : 'border-slate-200 dark:border-white/[0.3]'} overflow-hidden shadow-sm hover:shadow-md transition-shadow`}
            >
              {/* Version Header */}
              <button
                onClick={() => toggleVersion(entry.version)}
                className="w-full p-4 md:p-5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  {/* Version Badge */}
                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${isLatest ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300'}`}>
                    <Tag size={14} />
                    <span className="font-bold text-sm">v{entry.version}</span>
                  </div>

                  {/* Type Badge */}
                  <span className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${styles.badge}`}>
                    <span className={styles.icon}>{getTypeIcon(entry.type)}</span>
                    {typeConfig[entry.type].label}
                  </span>

                  {/* Title */}
                  <span className="font-medium text-slate-800 dark:text-slate-200 text-left">
                    {entry.title}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {/* Date */}
                  <span className="hidden md:flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                    <Calendar size={14} />
                    {entry.date}
                  </span>

                  {/* Expand Icon */}
                  <div className={`p-1.5 rounded-lg transition-colors ${isExpanded ? 'bg-slate-100 dark:bg-white/[0.06]' : ''}`}>
                    {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </div>
                </div>
              </button>

              {/* Change List */}
              {isExpanded && (
                <div className="px-4 md:px-5 pb-4 md:pb-5 animate-fade-in">
                  {/* Mobile Type & Date */}
                  <div className="md:hidden flex items-center gap-2 mb-3 text-xs">
                    <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold border ${styles.badge}`}>
                      <span className={styles.icon}>{getTypeIcon(entry.type)}</span>
                      {typeConfig[entry.type].label}
                    </span>
                    <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <Calendar size={12} />
                      {entry.date}
                    </span>
                  </div>

                  {/* Changes */}
                  <div className={`border-l-4 ${entry.type === 'feature' ? 'border-l-emerald-500' : entry.type === 'fix' ? 'border-l-red-500' : entry.type === 'improve' ? 'border-l-blue-500' : 'border-l-orange-500'} pl-4 space-y-2`}>
                    {entry.changes.map((change, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
                        <CheckCircle2 size={16} className="text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                        <span>{change}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="mt-8 text-center text-sm text-slate-400 dark:text-slate-500">
        <p>PipeMaster - 자재 관리 시스템</p>
        <p className="mt-1">문의: inbeomheo@gmail.com</p>
      </div>
    </div>
  );
};

export default UpdateLog;
