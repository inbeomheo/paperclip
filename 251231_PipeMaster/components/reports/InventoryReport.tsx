// components/reports/InventoryReport.tsx
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { CARD } from '../../utils';
import { InventoryReportRow, ReportSummary } from '../../types';

interface Props {
  summary: ReportSummary;
  rows: InventoryReportRow[];
}

const SummaryCard: React.FC<{ label: string; value: number; unit: string; variant?: 'danger' }> = ({ label, value, unit, variant }) => (
  <div className={`${CARD.base} p-4 text-center`}>
    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{label}</p>
    <p className={`text-2xl font-bold ${variant === 'danger' && value > 0 ? 'text-red-500' : 'text-slate-800 dark:text-white'}`}>
      {value.toLocaleString()}
    </p>
    <p className="text-xs text-slate-400">{unit}</p>
  </div>
);

const InventoryReport: React.FC<Props> = ({ summary, rows }) => {
  const top10 = [...rows].sort((a, b) => b.totalOutbound - a.totalOutbound).slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <SummaryCard label="총 자재" value={summary.totalMaterials} unit="종" />
        <SummaryCard label="총 입고" value={summary.totalInbound} unit="건" />
        <SummaryCard label="총 출고" value={summary.totalOutbound} unit="건" />
        <SummaryCard label="저재고 경고" value={summary.lowStockCount} unit="종" variant="danger" />
      </div>
      {top10.length > 0 && (
        <div className={CARD.base + ' p-6'}>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">출고 상위 10 자재</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={top10}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="materialName" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="totalOutbound" fill="#6366f1" name="출고" radius={[4, 4, 0, 0]} />
              <Bar dataKey="totalInbound" fill="#22c55e" name="입고" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      <div className={CARD.base + ' overflow-x-auto'}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-white/10">
              {['자재명','규격','기초재고','입고','출고','기말재고','회전율'].map(h => (
                <th key={h} className={`${h === '자재명' || h === '규격' ? 'text-left' : 'text-right'} p-3 font-medium text-slate-500`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={7} className="text-center p-8 text-slate-400">데이터 없음</td></tr>
            ) : rows.map(row => (
              <tr key={row.materialId} className="border-b border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5">
                <td className="p-3">{row.materialName}</td>
                <td className="p-3 text-slate-500">{row.spec}</td>
                <td className="p-3 text-right">{row.openingStock}</td>
                <td className="p-3 text-right text-green-600">+{row.totalInbound}</td>
                <td className="p-3 text-right text-red-500">-{row.totalOutbound}</td>
                <td className="p-3 text-right font-semibold">{row.closingStock}</td>
                <td className="p-3 text-right">{row.turnoverRate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default InventoryReport;
