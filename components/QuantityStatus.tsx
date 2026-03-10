import React, { useState, useMemo } from 'react';
import { Material, Transaction, TransactionType, MaterialCategory } from '../types';
import { BarChart3, Search, Download, AlertTriangle } from 'lucide-react';
import { DataTable } from './ui/data-table';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { SEARCH_INPUT } from '../utils';

interface QuantityStatusProps {
  materials: Material[];
  transactions: Transaction[];
  onUpdateMaterial: (id: string, updates: Partial<Material>) => Promise<void>;
}

/** materialData 배열의 아이템 타입 */
type QuantityRow = Material & {
  initial: number;
  ordered: number;
  received: number;
  used: number;
  stock: number;
  progress: number | null;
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

const col = createColumnHelper<QuantityRow>();

const columns: ColumnDef<QuantityRow, any>[] = [
  col.accessor('name', {
    header: '품목명',
    size: 160,
    cell: ({ getValue }) => (
      <span className="font-medium text-slate-800 dark:text-white">{getValue()}</span>
    ),
  }),
  col.accessor('spec', {
    header: '규격',
    size: 96,
    enableSorting: false,
    cell: ({ getValue }) => (
      <span className="text-slate-600 dark:text-slate-300">{getValue()}</span>
    ),
  }),
  col.accessor('maxStockLevel', {
    header: '계획',
    size: 64,
    cell: ({ getValue }) => (
      <span className="text-right block text-slate-600 dark:text-slate-300">
        {getValue()?.toLocaleString() ?? '-'}
      </span>
    ),
  }),
  col.accessor('initial', {
    header: '기초',
    size: 64,
    cell: ({ getValue }) => {
      const v = getValue() as number;
      return (
        <span className={`text-right block ${v < 0 ? 'text-red-500' : 'text-cyan-600 dark:text-cyan-400'}`}
          title={v < 0 ? '데이터 확인 필요: 입고 과다 또는 사용 누락' : undefined}
        >
          <span className="inline-flex items-center gap-1">
            {v < 0 && <AlertTriangle size={14} className="text-red-500" />}
            {v.toLocaleString()}
          </span>
        </span>
      );
    },
  }),
  col.accessor('ordered', {
    header: '발주',
    size: 64,
    cell: ({ getValue }) => (
      <span className="text-right block text-purple-600 dark:text-purple-400">
        {(getValue() as number).toLocaleString()}
      </span>
    ),
  }),
  col.accessor('received', {
    header: '입고',
    size: 64,
    cell: ({ getValue }) => (
      <span className="text-right block text-blue-600 dark:text-blue-400">
        {(getValue() as number).toLocaleString()}
      </span>
    ),
  }),
  col.accessor('used', {
    header: '사용',
    size: 64,
    cell: ({ getValue }) => (
      <span className="text-right block text-orange-600 dark:text-orange-400">
        {(getValue() as number).toLocaleString()}
      </span>
    ),
  }),
  col.accessor('stock', {
    header: '재고',
    size: 64,
    cell: ({ getValue }) => (
      <span className="text-right block font-medium text-green-600 dark:text-green-400">
        {(getValue() as number).toLocaleString()}
      </span>
    ),
  }),
  col.accessor('progress', {
    header: '진행률',
    size: 112,
    sortingFn: (rowA, rowB) => {
      const a = rowA.original.progress ?? -1;
      const b = rowB.original.progress ?? -1;
      return a - b;
    },
    cell: ({ getValue }) => <ProgressBar value={getValue() as number | null} />,
  }),
];

const QuantityStatus: React.FC<QuantityStatusProps> = ({ materials, transactions, onUpdateMaterial }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<MaterialCategory | 'ALL'>('ALL');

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

  // Filter (정렬은 DataTable enableSorting으로 위임)
  const filteredData = useMemo(() => {
    let result = materialData;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(m =>
        m.name.toLowerCase().includes(term) ||
        m.spec.toLowerCase().includes(term)
      );
    }

    if (categoryFilter !== 'ALL') {
      result = result.filter(m => m.category === categoryFilter);
    }

    return result;
  }, [materialData, searchTerm, categoryFilter]);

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

  return (
    <div className="p-4 md:p-6 space-y-4 pb-20 lg:pb-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/50">
            <BarChart3 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-white">물량 현황</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              자재별 계획/발주/입고/사용 현황
            </p>
          </div>
        </div>

        <button
          onClick={exportToCSV}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
            bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700"
        >
          <Download size={16} />
          CSV 내보내기
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 mb-4 p-4 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-200/60 dark:border-slate-700">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="품목명, 규격 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={SEARCH_INPUT.base}
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as MaterialCategory | 'ALL')}
          className="px-4 py-2.5 rounded-lg border text-sm border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-brand-500 transition-all shadow-sm"
        >
          <option value="ALL">전체 카테고리</option>
          {Object.values(MaterialCategory).map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-4">
        {[
          { label: '계획', value: totals.maxStockLevel, warn: false },
          { label: '기초', value: totals.initial, warn: totals.initial < 0 },
          { label: '발주', value: totals.ordered, warn: false },
          { label: '입고', value: totals.received, warn: false },
          { label: '사용', value: totals.used, warn: false },
          { label: '재고', value: totals.stock, warn: false },
        ].map(item => (
          <div key={item.label} className={`p-3 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-200/60 dark:border-slate-700 ${item.warn ? 'ring-2 ring-red-500/50' : ''}`}>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
              {item.warn && <AlertTriangle size={12} className="text-red-500" />}
              {item.label}
            </div>
            <div className={`text-xl md:text-lg font-bold ${item.warn ? 'text-red-500' : 'text-slate-800 dark:text-white'}`}>
              {item.value.toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <DataTable
        data={filteredData}
        columns={columns}
        getRowId={row => row.id}
        enablePagination
        initialPageSize={20}
        enableSorting
        enableColumnResize
        tableFixed
        storageKey="quantity"
      />

      {/* Footer Info */}
      <div className="mt-4 text-xs text-slate-400 dark:text-slate-500">
        총 {filteredData.length}개 항목
      </div>
    </div>
  );
};

export default QuantityStatus;
