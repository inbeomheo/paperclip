import React, { useState, useMemo } from 'react';
import { Material, Transaction, MaterialCategory } from '../types';
import { BarChart3, Search, Download, ChevronDown, ChevronUp, AlertTriangle, PackageSearch } from 'lucide-react';
import { getTransactionSumsByMaterial } from '../selectors/inventorySelectors';
import InventoryPagination from './inventory/InventoryPagination';

interface QuantityStatusProps {
  materials: Material[];
  transactions: Transaction[];
  onUpdateMaterial: (id: string, updates: Partial<Material>) => void;
}

type SortField = 'name' | 'maxStockLevel' | 'initial' | 'ordered' | 'received' | 'used' | 'stock' | 'progress';
type SortDirection = 'asc' | 'desc';

const QuantityStatus: React.FC<QuantityStatusProps> = ({ materials, transactions, onUpdateMaterial }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<MaterialCategory | 'ALL'>('ALL');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  // Calculate transaction sums by material (shared selector 사용)
  const transactionSums = useMemo(
    () => getTransactionSumsByMaterial(transactions),
    [transactions]
  );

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
      let aVal: string | number | null = a[sortField] as string | number | null;
      let bVal: string | number | null = b[sortField] as string | number | null;

      if (sortField === 'progress') {
        aVal = a.progress ?? -1;
        bVal = b.progress ?? -1;
      }

      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = typeof bVal === 'string' ? bVal.toLowerCase() : '';
      }

      if (aVal != null && bVal != null && aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal != null && bVal != null && aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [materialData, searchTerm, categoryFilter, sortField, sortDirection]);

  // Reset page when filters change
  const resetPage = () => setCurrentPage(1);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredData.length / itemsPerPage));
  const paginatedData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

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
      <div className="flex flex-col md:flex-row gap-3 mb-4 p-4 rounded-2xl bg-white dark:bg-slate-800 shadow-card border border-slate-200/60 dark:border-slate-700">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="품목명, 규격 검색..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); resetPage(); }}
            className="w-full pl-10 pr-4 py-2 rounded-lg border text-sm
              bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value as MaterialCategory | 'ALL'); resetPage(); }}
          className="px-4 py-2 rounded-lg border text-sm
            bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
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
            <div className={`text-lg font-bold ${item.warn ? 'text-red-500' : 'text-slate-800 dark:text-slate-100'}`}>
              {item.value.toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-2xl overflow-hidden shadow-card border border-slate-200/60 dark:border-slate-700 bg-white dark:bg-slate-800">
        <div className="overflow-auto max-h-[calc(100vh-384px)]">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 dark:bg-slate-700/80 backdrop-blur sticky top-0 z-10">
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
                      text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800`}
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
                  <td colSpan={9} className="px-4 py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="p-4 bg-slate-100 dark:bg-slate-700/50 rounded-full">
                        <PackageSearch size={32} className="text-slate-300 dark:text-slate-500" />
                      </div>
                      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                        {searchTerm || categoryFilter !== 'ALL' ? '검색 결과가 없습니다' : '등록된 자재가 없습니다'}
                      </p>
                      {(searchTerm || categoryFilter !== 'ALL') && (
                        <button
                          onClick={() => { setSearchTerm(''); setCategoryFilter('ALL'); resetPage(); }}
                          className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          필터 초기화
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedData.map(m => (
                  <tr
                    key={m.id}
                    className="border-t border-slate-200/60 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50"
                  >
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">
                      {m.name}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {m.spec}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-300">
                      {m.maxStockLevel?.toLocaleString() ?? '-'}
                    </td>
                    <td className={`px-4 py-3 text-right ${m.initial < 0 ? 'text-red-500' : 'text-cyan-600 dark:text-cyan-400'}`}
                      title={m.initial < 0 ? '데이터 확인 필요: 입고 과다 또는 사용 누락' : undefined}
                    >
                      <span className="inline-flex items-center gap-1">
                        {m.initial < 0 && <AlertTriangle size={14} className="text-red-500" />}
                        {m.initial.toLocaleString()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-purple-600 dark:text-purple-400">
                      {m.ordered.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-blue-600 dark:text-blue-400">
                      {m.received.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-orange-600 dark:text-orange-400">
                      {m.used.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-green-600 dark:text-green-400">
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

      {/* Pagination */}
      {filteredData.length > 0 && (
        <div className="mt-2">
          <InventoryPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredData.length}
            itemsPerPage={itemsPerPage}
            onPageChange={(page) => setCurrentPage(page)}
            onItemsPerPageChange={(count) => { setItemsPerPage(count); resetPage(); }}
          />
        </div>
      )}
    </div>
  );
};

export default QuantityStatus;
