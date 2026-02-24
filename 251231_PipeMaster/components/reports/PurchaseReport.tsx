import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { CARD } from '../../utils';
import { PurchaseReportRow } from '../../types';

const COLORS = [
  '#6366f1',
  '#22c55e',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#06b6d4',
  '#ec4899',
  '#14b8a6',
];

interface Props {
  rows: PurchaseReportRow[];
}

const PurchaseReport: React.FC<Props> = ({ rows }) => {
  const sortedByAmount = [...rows].sort((a, b) => b.totalAmount - a.totalAmount);

  return (
    <div className="space-y-6">
      {rows.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className={CARD.base + ' p-6'}>
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">
              거래처별 발주 금액
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={sortedByAmount as unknown as Record<string, unknown>[]}
                  dataKey="totalAmount"
                  nameKey="supplierName"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label
                >
                  {sortedByAmount.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => v.toLocaleString() + '원'} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className={CARD.base + ' p-6'}>
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">
              거래처별 발주 건수
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={sortedByAmount}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="supplierName" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="orderCount" fill="#6366f1" name="발주 건수" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
      <div className={CARD.base + ' overflow-x-auto'}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-white/10">
              <th className="text-left p-3 font-medium text-slate-500">거래처</th>
              <th className="text-right p-3 font-medium text-slate-500">발주 건수</th>
              <th className="text-right p-3 font-medium text-slate-500">총 금액</th>
              <th className="text-right p-3 font-medium text-slate-500">평균 리드타임</th>
              <th className="text-right p-3 font-medium text-slate-500">납기 준수율</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center p-8 text-slate-400">
                  데이터 없음
                </td>
              </tr>
            ) : (
              sortedByAmount.map((row) => (
                <tr
                  key={row.supplierId}
                  className="border-b border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5"
                >
                  <td className="p-3">{row.supplierName}</td>
                  <td className="p-3 text-right">{row.orderCount}건</td>
                  <td className="p-3 text-right font-semibold">
                    {row.totalAmount.toLocaleString()}원
                  </td>
                  <td className="p-3 text-right">{row.avgLeadDays}일</td>
                  <td className="p-3 text-right">{row.onTimeRate}%</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PurchaseReport;
