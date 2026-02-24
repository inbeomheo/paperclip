import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { CARD } from '../../utils';
import { CostReportRow } from '../../types';

interface Props {
  rows: CostReportRow[];
  totalCost: number;
}

const CostReport: React.FC<Props> = ({ rows, totalCost }) => {
  return (
    <div className="space-y-6">
      <div className={CARD.base + ' p-6 text-center'}>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">기간 내 총 구매비용</p>
        <p className="text-3xl font-bold text-slate-800 dark:text-white">
          {totalCost.toLocaleString()}원
        </p>
      </div>
      {rows.length > 0 && (
        <div className={CARD.base + ' p-6'}>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">
            월별 구매비용 추이
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={rows}>
              <defs>
                <linearGradient id="costGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis
                tick={{ fontSize: 11 }}
                tickFormatter={(v) => (v / 10000).toFixed(0) + '만'}
              />
              <Tooltip formatter={(v: number) => v.toLocaleString() + '원'} />
              <Area
                type="monotone"
                dataKey="totalCost"
                stroke="#6366f1"
                fill="url(#costGradient)"
                name="구매비용"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
      <div className={CARD.base + ' overflow-x-auto'}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-white/10">
              <th className="text-left p-3 font-medium text-slate-500">월</th>
              <th className="text-right p-3 font-medium text-slate-500">구매비용</th>
              <th className="text-right p-3 font-medium text-slate-500">전월 대비</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={3} className="text-center p-8 text-slate-400">
                  데이터 없음
                </td>
              </tr>
            ) : (
              rows.map((row, i) => {
                const prev = i > 0 ? rows[i - 1].totalCost : 0;
                const diff = prev > 0 ? ((row.totalCost - prev) / prev) * 100 : 0;
                return (
                  <tr
                    key={row.month}
                    className="border-b border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5"
                  >
                    <td className="p-3">{row.month}</td>
                    <td className="p-3 text-right font-semibold">
                      {row.totalCost.toLocaleString()}원
                    </td>
                    <td
                      className={`p-3 text-right ${
                        diff > 0
                          ? 'text-red-500'
                          : diff < 0
                          ? 'text-green-600'
                          : 'text-slate-400'
                      }`}
                    >
                      {i === 0 ? '-' : `${diff > 0 ? '+' : ''}${diff.toFixed(1)}%`}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CostReport;
