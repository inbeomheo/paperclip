import React, { useState, useMemo } from 'react';
import { Material, Transaction, MaterialCategory } from '../types';
import { BarChart3, Search, Download, AlertTriangle, PackageSearch } from 'lucide-react';
import { createColumnHelper } from '@tanstack/react-table';
import { getTransactionSumsByMaterial } from '../selectors/inventorySelectors';
import { DataTable, type ColumnDef } from './ui/data-table';
import { CARD, SELECT } from '../utils';

interface QuantityStatusProps {
  materials: Material[];
  transactions: Transaction[];
  onUpdateMaterial: (id: string, updates: Partial<Material>) => void;
}

/** materialData 확장 타입 */
interface MaterialRow extends Material {
  initial: number;
  ordered: number;
  received: number;
  used: number;
  stock: number;
  progress: number | null;
}

const QuantityStatus: React.FC<QuantityStatusProps> = ({ materials, transactions, onUpdateMaterial }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<MaterialCategory | 'ALL'>('ALL');

  // Calculate transaction sums by material (shared selector 사용)
  const transactionSums = useMemo(
    () => getTransactionSumsByMaterial(transactions),
    [transactions]
  );

  // Combine materials with transaction data
  const materialData = useMemo<MaterialRow[]>(() => {
    return materials
      .filter(m => !m.deletedAt)
      .map(m => {
        const sums = transactionSums[m.id] || { ordered: 0, received: 0, used: 0 };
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

  // Filter only (sorting handled by DataTable)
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

  // DataTable 컬럼 정의
  const columnHelper = createColumnHelper<MaterialRow>();
  const columns = useMemo<ColumnDef<MaterialRow, any>[]>(() => [
    columnHelper.accessor('name', {
      header: '품목명',
      size: 160,
      cell: ({ getValue }) => (
        <span className="font-medium text-slate-800 dark:text-slate-100">{getValue()}</span>
      ),
    }),
    columnHelper.accessor('spec', {
      header: '규격',
      size: 96,
      cell: ({ getValue }) => (
        <span className="text-slate-600 dark:text-slate-300">{getValue()}</span>
      ),
    }),
    columnHelper.accessor('maxStockLevel', {
      header: '계획',
      size: 64,
      cell: ({ getValue }) => (
        <span className="text-right block text-slate-600 dark:text-slate-300">
          {getValue()?.toLocaleString() ?? '-'}
        </span>
      ),
    }),
    columnHelper.accessor('initial', {
      header: '기초',
      size: 64,
      cell: ({ row }) => {
        const val = row.original.initial;
        return (
          <span
            className={`text-right block ${val < 0 ? 'text-red-500' : 'text-cyan-600 dark:text-cyan-400'}`}
            title={val < 0 ? '데이터 확인 필요: 입고 과다 또는 사용 누락' : undefined}
          >
            <span className="inline-flex items-center gap-1">
              {val < 0 && <AlertTriangle size={14} className="text-red-500" />}
              {val.toLocaleString()}
            </span>
          </span>
        );
      },
    }),
    columnHelper.accessor('ordered', {
      header: '발주',
      size: 64,
      cell: ({ getValue }) => (
        <span className="text-right block text-purple-600 dark:text-purple-400">
          {getValue().toLocaleString()}
        </span>
      ),
    }),
    columnHelper.accessor('received', {
      header: '입고',
      size: 64,
      cell: ({ getValue }) => (
        <span className="text-right block text-blue-600 dark:text-blue-400">
          {getValue().toLocaleString()}
        </span>
      ),
    }),
    columnHelper.accessor('used', {
      header: '사용',
      size: 64,
      cell: ({ getValue }) => (
        <span className="text-right block text-orange-600 dark:text-orange-400">
          {getValue().toLocaleString()}
        </span>
      ),
    }),
    columnHelper.accessor('stock', {
      header: '재고',
      size: 64,
      cell: ({ getValue }) => (
        <span className="text-right block font-medium text-green-600 dark:text-green-400">
          {getValue().toLocaleString()}
        </span>
      ),
    }),
    columnHelper.accessor('progress', {
      header: '진행률',
      size: 112,
      sortUndefined: -1,
      cell: ({ getValue }) => <ProgressBar value={getValue()} />,
    }),
  ], [columnHelper]);

  return (
    <div className="p-4 md:p-6 bg-slate-50 dark:bg-slate-900 pb-20 lg:pb-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/50">
            <BarChart3 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">물량 현황</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              자재별 계획/발주/입고/사용 현황
            </p>
          </div>
        </div>

        <button
          onClick={exportToCSV}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
            bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700"
        >
          <Download size={16} />
          CSV 내보내기
        </button>
      </div>

      {/* Filters */}
      <div className={`flex flex-col md:flex-row gap-3 mb-4 p-4 bg-white dark:bg-slate-800 ${CARD.section}`}>
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="품목명, 규격 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border text-sm
              bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as MaterialCategory | 'ALL')}
          className={`px-4 py-2 rounded-lg border text-sm bg-slate-50 border-slate-200 dark:border-slate-700 text-slate-900 ${SELECT.base}`}
        >
          <option value="ALL" className={SELECT.option}>전체 카테고리</option>
          {Object.values(MaterialCategory).map(cat => (
            <option key={cat} value={cat} className={SELECT.option}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-4">
        {[
          { label: '계획', value: totals.maxStockLevel, warn: false },
          { label: '기초', value: totals.initial, warn: totals.initial < 0 },
          { label: '발주', value: totals.ordered, warn: false },
          { label: '입고', value: totals.received, warn: false },
          { label: '사용', value: totals.used, warn: false },
          { label: '재고', value: totals.stock, warn: false },
        ].map(item => (
          <div key={item.label} className={`p-3 bg-white dark:bg-slate-800 ${CARD.sub} ${item.warn ? 'ring-2 ring-red-500/50' : ''}`}>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
              {item.warn && <AlertTriangle size={12} className="text-red-500" />}
              {item.label}
            </div>
            <div className={`text-lg font-bold ${item.warn ? 'text-red-500' : 'text-slate-800 dark:text-slate-100'}`}>
              {item.value.toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <DataTable
        data={filteredData}
        columns={columns}
        getRowId={(m) => m.id}
        storageKey="quantity"
        enableSorting
        enablePagination
        initialPageSize={20}
        pageSizeOptions={[10, 20, 50, 100]}
        maxHeight="calc(100vh - 384px)"
        tableClassName="text-sm"
        emptyTitle={searchTerm || categoryFilter !== 'ALL' ? '검색 결과가 없습니다' : '등록된 자재가 없습니다'}
        emptyIcon={PackageSearch}
        emptyAction={
          (searchTerm || categoryFilter !== 'ALL')
            ? { label: '필터 초기화', onClick: () => { setSearchTerm(''); setCategoryFilter('ALL'); } }
            : undefined
        }
      />
    </div>
  );
};

/** 진행률 바 컴포넌트 */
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

export default QuantityStatus;
