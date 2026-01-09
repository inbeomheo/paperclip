import React, { useState, useMemo } from 'react';
import { Material, Transaction, TransactionType, MaterialCategory } from '../types';
import { BarChart3, Search, Download, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

interface QuantityStatusProps {
  materials: Material[];
  transactions: Transaction[];
  onUpdateMaterial: (material: Material) => void;
}

type SortField = 'name' | 'maxStockLevel' | 'initial' | 'ordered' | 'received' | 'used' | 'stock' | 'progress';
type SortDirection = 'asc' | 'desc';

const QuantityStatus: React.FC<QuantityStatusProps> = ({ materials, transactions, onUpdateMaterial }) => {
  const { isDark } = useTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<MaterialCategory | 'ALL'>('ALL');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // Calculate transaction sums by material
  const transactionSums = useMemo(() => {
    const sums: Record<string, { ordered: number; received: number; used: number }> = {};

    transactions.forEach(tx => {
      if (tx.deletedAt) return;

      tx.items.forEach(item => {
        if (!sums[item.materialId]) {
          sums[item.materialId] = { ordered: 0, received: 0, used: 0 };
        }

        if (tx.type === TransactionType.ORDER) {
          sums[item.materialId].ordered += item.quantity;
        } else if (tx.type === TransactionType.INBOUND) {
          sums[item.materialId].received += item.quantity;
        } else if (tx.type === TransactionType.OUTBOUND) {
          sums[item.materialId].used += item.quantity;
        }
      });
    });

    return sums;
  }, [transactions]);

  // Combine materials with transaction data
  const materialData = useMemo(() => {
    return materials
      .filter(m => !m.deletedAt)
      .map(m => {
        const sums = transactionSums[m.id] || { ordered: 0, received: 0, used: 0 };
        // 기초재고 = 현재재고 + 사용량 - 입고량
        const initial = m.quantity + sums.used - sums.received;
        const progress = m.maxStockLevel && m.maxStockLevel > 0
          ? Math.round((sums.used / m.maxStockLevel) * 100)
          : null;

        return {
          ...m,
          initial,
          ordered: sums.ordered,
          received: sums.received,
          used: sums.used,
          stock: m.quantity,
          progress
        };
      });
  }, [materials, transactionSums]);

  // Filter and sort
  const filteredData = useMemo(() => {
    let result = materialData;

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(m =>
        m.name.toLowerCase().includes(term) ||
        m.spec.toLowerCase().includes(term)
      );
    }

    // Category filter
    if (categoryFilter !== 'ALL') {
      result = result.filter(m => m.category === categoryFilter);
    }

    // Sort
    result.sort((a, b) => {
      let aVal: any = a[sortField];
      let bVal: any = b[sortField];

      if (sortField === 'progress') {
        aVal = a.progress ?? -1;
        bVal = b.progress ?? -1;
      }

      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal?.toLowerCase() ?? '';
      }

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [materialData, searchTerm, categoryFilter, sortField, sortDirection]);

  // Calculate totals
  const totals = useMemo(() => {
    return filteredData.reduce((acc, m) => ({
      maxStockLevel: acc.maxStockLevel + (m.maxStockLevel || 0),
      initial: acc.initial + m.initial,
      ordered: acc.ordered + m.ordered,
      received: acc.received + m.received,
      used: acc.used + m.used,
      stock: acc.stock + m.stock
    }), { maxStockLevel: 0, initial: 0, ordered: 0, received: 0, used: 0, stock: 0 });
  }, [filteredData]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  const exportToCSV = () => {
    const headers = ['품목명', '규격', '카테고리', '계획', '기초', '발주', '입고', '사용', '재고', '진행률'];
    const rows = filteredData.map(m => [
      m.name,
      m.spec,
      m.category,
      m.maxStockLevel ?? '',
      m.initial,
      m.ordered,
      m.received,
      m.used,
      m.stock,
      m.progress !== null ? `${m.progress}%` : '-'
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `물량현황_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const ProgressBar = ({ value }: { value: number | null }) => {
    if (value === null) return <span className="text-slate-400 dark:text-slate-500">-</span>;

    const color = value >= 100 ? 'bg-green-500' : value >= 70 ? 'bg-blue-500' : value >= 30 ? 'bg-yellow-500' : 'bg-slate-300';

    return (
      <div className="flex items-center gap-2">
        <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
          <div
            className={`h-full ${color} transition-all`}
            style={{ width: `${Math.min(value, 100)}%` }}
          />
        </div>
        <span className="text-xs w-10 text-right">{value}%</span>
      </div>
    );
  };

  return (
    <div className={`p-4 md:p-6 ${isDark ? 'bg-slate-900' : 'bg-slate-50'} min-h-full`}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${isDark ? 'bg-blue-900/50' : 'bg-blue-100'}`}>
            <BarChart3 className={`w-6 h-6 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
          </div>
          <div>
            <h1 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-800'}`}>물량 현황</h1>
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              자재별 계획/발주/입고/사용 현황
            </p>
          </div>
        </div>

        <button
          onClick={exportToCSV}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
            ${isDark
              ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'}`}
        >
          <Download size={16} />
          CSV 내보내기
        </button>
      </div>

      {/* Filters */}
      <div className={`flex flex-col md:flex-row gap-3 mb-4 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm`}>
        <div className="relative flex-1">
          <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
          <input
            type="text"
            placeholder="품목명, 규격 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full pl-10 pr-4 py-2 rounded-lg border text-sm
              ${isDark
                ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500'
                : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'}`}
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as MaterialCategory | 'ALL')}
          className={`px-4 py-2 rounded-lg border text-sm
            ${isDark
              ? 'bg-slate-900 border-slate-700 text-white'
              : 'bg-slate-50 border-slate-200 text-slate-900'}`}
        >
          <option value="ALL">전체 카테고리</option>
          {Object.values(MaterialCategory).map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-4">
        {[
          { label: '계획', value: totals.maxStockLevel, color: 'slate', warn: false },
          { label: '기초', value: totals.initial, color: 'cyan', warn: totals.initial < 0 },
          { label: '발주', value: totals.ordered, color: 'purple', warn: false },
          { label: '입고', value: totals.received, color: 'blue', warn: false },
          { label: '사용', value: totals.used, color: 'orange', warn: false },
          { label: '재고', value: totals.stock, color: 'green', warn: false },
        ].map(item => (
          <div key={item.label} className={`p-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'} shadow-sm ${item.warn ? 'ring-2 ring-red-500/50' : ''}`}>
            <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} flex items-center gap-1`}>
              {item.warn && <AlertTriangle size={12} className="text-red-500" />}
              {item.label}
            </div>
            <div className={`text-lg font-bold ${item.warn ? 'text-red-500' : isDark ? 'text-white' : 'text-slate-800'}`}>
              {item.value.toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className={`rounded-xl overflow-hidden shadow-sm ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className={isDark ? 'bg-slate-900' : 'bg-slate-50'}>
              <tr>
                {[
                  { key: 'name', label: '품목명', width: 'w-40' },
                  { key: 'spec', label: '규격', width: 'w-24' },
                  { key: 'maxStockLevel', label: '계획', width: 'w-16' },
                  { key: 'initial', label: '기초', width: 'w-16' },
                  { key: 'ordered', label: '발주', width: 'w-16' },
                  { key: 'received', label: '입고', width: 'w-16' },
                  { key: 'used', label: '사용', width: 'w-16' },
                  { key: 'stock', label: '재고', width: 'w-16' },
                  { key: 'progress', label: '진행률', width: 'w-28' },
                ].map(col => (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.key as SortField)}
                    className={`px-4 py-3 text-left font-medium cursor-pointer ${col.width}
                      ${isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'}`}
                  >
                    <div className="flex items-center gap-1">
                      {col.label}
                      <SortIcon field={col.key as SortField} />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={9} className={`px-4 py-8 text-center ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    표시할 데이터가 없습니다
                  </td>
                </tr>
              ) : (
                filteredData.map(m => (
                  <tr
                    key={m.id}
                    className={`border-t ${isDark ? 'border-slate-700 hover:bg-slate-700/50' : 'border-slate-100 hover:bg-slate-50'}`}
                  >
                    <td className={`px-4 py-3 font-medium ${isDark ? 'text-white' : 'text-slate-800'}`}>
                      {m.name}
                    </td>
                    <td className={`px-4 py-3 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {m.spec}
                    </td>
                    <td className={`px-4 py-3 text-right ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {m.maxStockLevel?.toLocaleString() ?? '-'}
                    </td>
                    <td className={`px-4 py-3 text-right ${m.initial < 0
                      ? 'text-red-500'
                      : isDark ? 'text-cyan-400' : 'text-cyan-600'}`}
                      title={m.initial < 0 ? '데이터 확인 필요: 입고 과다 또는 사용 누락' : undefined}
                    >
                      <span className="inline-flex items-center gap-1">
                        {m.initial < 0 && <AlertTriangle size={14} className="text-red-500" />}
                        {m.initial.toLocaleString()}
                      </span>
                    </td>
                    <td className={`px-4 py-3 text-right ${isDark ? 'text-purple-400' : 'text-purple-600'}`}>
                      {m.ordered.toLocaleString()}
                    </td>
                    <td className={`px-4 py-3 text-right ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                      {m.received.toLocaleString()}
                    </td>
                    <td className={`px-4 py-3 text-right ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>
                      {m.used.toLocaleString()}
                    </td>
                    <td className={`px-4 py-3 text-right font-medium ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                      {m.stock.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <ProgressBar value={m.progress} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer Info */}
      <div className={`mt-4 text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
        총 {filteredData.length}개 항목
      </div>
    </div>
  );
};

export default QuantityStatus;
