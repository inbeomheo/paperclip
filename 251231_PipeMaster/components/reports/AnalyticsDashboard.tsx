import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { InventoryReportRow, PurchaseReportRow } from '../../types/report';
import { CARD } from '../../utils';
import { TrendingUp, Award, BarChart3 } from 'lucide-react';

interface AnalyticsDashboardProps {
  inventoryRows: InventoryReportRow[];
  purchaseRows: PurchaseReportRow[];
}

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ inventoryRows, purchaseRows }) => {
  // ABC Analysis: classify by outbound value (A=80%, B=15%, C=5%)
  const abcData = useMemo(() => {
    const sorted = [...inventoryRows]
      .map(r => ({ ...r, value: r.totalOutbound }))
      .sort((a, b) => b.value - a.value);

    const totalValue = sorted.reduce((sum, r) => sum + r.value, 0);
    if (totalValue === 0) return { a: [], b: [], c: [], chartData: [] };

    let cumulative = 0;
    const classified = sorted.map(r => {
      cumulative += r.value;
      const pct = cumulative / totalValue;
      const grade = pct <= 0.8 ? 'A' : pct <= 0.95 ? 'B' : 'C';
      return { ...r, grade, cumulativePct: Math.round(pct * 100) };
    });

    const a = classified.filter(r => r.grade === 'A');
    const b = classified.filter(r => r.grade === 'B');
    const c = classified.filter(r => r.grade === 'C');

    const chartData = [
      { name: 'A등급', count: a.length, value: a.reduce((s, r) => s + r.value, 0) },
      { name: 'B등급', count: b.length, value: b.reduce((s, r) => s + r.value, 0) },
      { name: 'C등급', count: c.length, value: c.reduce((s, r) => s + r.value, 0) },
    ];

    return { a, b, c, chartData };
  }, [inventoryRows]);

  // Turnover rate: top 10 by turnover
  const turnoverData = useMemo(() => {
    return [...inventoryRows]
      .filter(r => r.turnoverRate > 0)
      .sort((a, b) => b.turnoverRate - a.turnoverRate)
      .slice(0, 10)
      .map(r => ({
        name: r.materialName.length > 8 ? r.materialName.slice(0, 8) + '...' : r.materialName,
        fullName: r.materialName,
        rate: Math.round(r.turnoverRate * 100) / 100,
      }));
  }, [inventoryRows]);

  // Supplier amount pie chart
  const supplierPieData = useMemo(() => {
    return purchaseRows
      .filter(r => r.totalAmount > 0)
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .slice(0, 6)
      .map(r => ({
        name: r.supplierName,
        value: r.totalAmount,
      }));
  }, [purchaseRows]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-xl">
          <BarChart3 size={20} className="text-purple-500" />
        </div>
        <h2 className="text-xl font-black text-slate-800 dark:text-slate-100">분석 대시보드</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ABC Analysis */}
        <div className={`${CARD.hero} p-6`}>
          <div className="flex items-center gap-2 mb-4">
            <Award size={18} className="text-amber-500" />
            <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">ABC 분석</h3>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">출고량 기준 자재 등급 분류 (A: 상위 80%, B: 95%, C: 나머지)</p>

          {abcData.chartData.length > 0 ? (
            <>
              <div className="grid grid-cols-3 gap-3 mb-4">
                {[
                  { label: 'A등급', count: abcData.a.length, color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' },
                  { label: 'B등급', count: abcData.b.length, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20' },
                  { label: 'C등급', count: abcData.c.length, color: 'text-amber-600 bg-amber-50 dark:bg-amber-900/20' },
                ].map(g => (
                  <div key={g.label} className={`p-3 rounded-xl text-center ${g.color}`}>
                    <div className="text-2xl font-black">{g.count}</div>
                    <div className="text-xs font-bold">{g.label}</div>
                  </div>
                ))}
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={abcData.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="value" name="출고량" radius={[8, 8, 0, 0]}>
                    {abcData.chartData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-slate-400">데이터 없음</div>
          )}
        </div>

        {/* Turnover Rate */}
        <div className={`${CARD.hero} p-6`}>
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={18} className="text-emerald-500" />
            <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">재고 회전율 Top 10</h3>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">출고량 / 평균재고 (높을수록 회전 빠름)</p>

          {turnoverData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={turnoverData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: number) => [value.toFixed(2), '회전율']}
                  labelFormatter={(label: string) => {
                    const item = turnoverData.find(d => d.name === label);
                    return item?.fullName || label;
                  }}
                />
                <Bar dataKey="rate" name="회전율" fill="#10B981" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-slate-400">데이터 없음</div>
          )}
        </div>

        {/* Supplier Amount Distribution */}
        {supplierPieData.length > 0 && (
          <div className={`${CARD.hero} p-6 lg:col-span-2`}>
            <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100 mb-4">거래처별 발주 금액 분포</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={supplierPieData}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  dataKey="value"
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                >
                  {supplierPieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => [`${value.toLocaleString()}원`, '금액']} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
