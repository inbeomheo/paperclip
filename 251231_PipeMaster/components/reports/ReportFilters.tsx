// components/reports/ReportFilters.tsx
import React from 'react';
import { BTN } from '../../utils';
import { MaterialCategory, Supplier } from '../../types';
import { ReportFilters as ReportFiltersType } from '../../types';

interface Props {
  filters: ReportFiltersType;
  suppliers: Supplier[];
  onFiltersChange: (filters: ReportFiltersType) => void;
  onExportPDF: () => void;
  onExportExcel: () => void;
}

const ReportFiltersBar: React.FC<Props> = ({ filters, suppliers, onFiltersChange, onExportPDF, onExportExcel }) => {
  return (
    <div className="flex flex-wrap items-center gap-3 p-4 bg-white/60 dark:bg-dark-surface/60 backdrop-blur-lg rounded-2xl">
      <div className="flex items-center gap-2">
        <label className="text-xs font-medium text-slate-500 dark:text-slate-400">기간</label>
        <input type="date" value={filters.startDate}
          onChange={e => onFiltersChange({ ...filters, startDate: e.target.value })}
          className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-dark-elevated" />
        <span className="text-slate-400">~</span>
        <input type="date" value={filters.endDate}
          onChange={e => onFiltersChange({ ...filters, endDate: e.target.value })}
          className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-dark-elevated" />
      </div>
      <select value={filters.category ?? ''}
        onChange={e => onFiltersChange({ ...filters, category: (e.target.value as MaterialCategory) || undefined })}
        className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-dark-elevated">
        <option value="">전체 카테고리</option>
        {Object.entries(MaterialCategory).map(([key, val]) => (
          <option key={key} value={val}>{val}</option>
        ))}
      </select>
      <select value={filters.supplierId ?? ''}
        onChange={e => onFiltersChange({ ...filters, supplierId: e.target.value || undefined })}
        className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-dark-elevated">
        <option value="">전체 거래처</option>
        {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <div className="ml-auto flex gap-2">
        <button onClick={onExportPDF} className={`${BTN.secondary} ${BTN.sm}`}>PDF 내보내기</button>
        <button onClick={onExportExcel} className={`${BTN.secondary} ${BTN.sm}`}>Excel 내보내기</button>
      </div>
    </div>
  );
};

export default ReportFiltersBar;
