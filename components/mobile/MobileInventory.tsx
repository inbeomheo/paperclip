import React, { useState, useMemo } from 'react';
import { Material, MaterialCategory, Supplier, Transaction, TransactionType } from '../../types';
import {
  Search, Filter, X, ChevronDown, Package, MapPin,
  AlertCircle, Clock, ChevronRight, ArrowUpDown
} from 'lucide-react';

interface MobileInventoryProps {
  materials: Material[];
  suppliers: Supplier[];
  transactions: Transaction[];
  onSelectMaterial?: (material: Material) => void;
}

type SortKey = 'name' | 'category' | 'stock';
type SortDir = 'asc' | 'desc';
type StockFilter = 'ALL' | 'CRITICAL' | 'ORDER_NEEDED' | 'WAITING';

const getCategoryStyle = (category: MaterialCategory) => {
  switch (category) {
    case MaterialCategory.PIPE: return 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300';
    case MaterialCategory.FITTING: return 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300';
    case MaterialCategory.VALVE: return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300';
    case MaterialCategory.FLANGE: return 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300';
    case MaterialCategory.GASKET: return 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300';
    case MaterialCategory.STRUCTURAL: return 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800/50 dark:text-zinc-300';
    case MaterialCategory.HILTI: return 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300';
    case MaterialCategory.BOLT: return 'bg-slate-200 text-slate-700 dark:bg-slate-700/50 dark:text-slate-300';
    case MaterialCategory.DUAL_WORK: return 'bg-teal-100 text-teal-700 dark:bg-teal-900/50 dark:text-teal-300';
    case MaterialCategory.SUPPLIED: return 'bg-pink-100 text-pink-700 dark:bg-pink-900/50 dark:text-pink-300';
    default: return 'bg-slate-100 text-slate-600 dark:bg-slate-700/50 dark:text-slate-300';
  }
};

const getStockStatus = (material: Material, pendingQty: number) => {
  const { quantity, minStockLevel, maxStockLevel } = material;

  if (quantity > 0 && minStockLevel > 0 && quantity <= minStockLevel) {
    return { label: '부족', color: 'text-red-500', bg: 'bg-red-500' };
  }
  if (pendingQty > 0) {
    return { label: '대기중', color: 'text-blue-500', bg: 'bg-blue-500' };
  }
  if (maxStockLevel > 0 && quantity < maxStockLevel) {
    return { label: '주문필요', color: 'text-amber-500', bg: 'bg-amber-500' };
  }
  return { label: '정상', color: 'text-emerald-500', bg: 'bg-emerald-500' };
};

const naturalSort = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' }).compare;

const MobileInventory: React.FC<MobileInventoryProps> = ({
  materials,
  suppliers,
  transactions,
  onSelectMaterial
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [stockFilter, setStockFilter] = useState<StockFilter>('ALL');
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; dir: SortDir }>({ key: 'category', dir: 'asc' });
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);

  // Calculate pending orders per material
  const materialStats = useMemo(() => {
    const stats: Record<string, { pending: number; totalIn: number; totalOut: number }> = {};

    materials.forEach(m => {
      stats[m.id] = { pending: 0, totalIn: 0, totalOut: 0 };
    });

    transactions.forEach(tx => {
      if (tx.deletedAt) return;
      tx.items.forEach(item => {
        if (!stats[item.materialId]) return;

        if (tx.type === TransactionType.INBOUND) {
          stats[item.materialId].totalIn += item.quantity;
        } else if (tx.type === TransactionType.OUTBOUND) {
          stats[item.materialId].totalOut += item.quantity;
        } else if (tx.type === TransactionType.ORDER && tx.status !== 'COMPLETED' && tx.status !== 'CANCELLED') {
          const received = item.receivedQuantity || 0;
          stats[item.materialId].pending += Math.max(0, item.quantity - received);
        }
      });
    });

    return stats;
  }, [materials, transactions]);

  const filteredMaterials = useMemo(() => {
    const term = searchTerm.toLowerCase();

    return materials
      .filter(m => !m.deletedAt)
      .filter(m => {
        const matchesSearch = `${m.name} ${m.spec} ${m.note || ''}`.toLowerCase().includes(term);
        const matchesCategory = categoryFilter === 'ALL' || m.category === categoryFilter;

        let matchesStock = true;
        if (stockFilter !== 'ALL') {
          const stats = materialStats[m.id] || { pending: 0 };
          const status = getStockStatus(m, stats.pending);

          if (stockFilter === 'CRITICAL') matchesStock = status.label === '부족';
          else if (stockFilter === 'ORDER_NEEDED') matchesStock = status.label === '주문필요';
          else if (stockFilter === 'WAITING') matchesStock = stats.pending > 0;
        }

        return matchesSearch && matchesCategory && matchesStock;
      })
      .sort((a, b) => {
        const dir = sortConfig.dir === 'asc' ? 1 : -1;

        if (sortConfig.key === 'category') {
          const catDiff = a.category.localeCompare(b.category);
          if (catDiff !== 0) return catDiff * dir;
          const nameDiff = a.name.localeCompare(b.name);
          if (nameDiff !== 0) return nameDiff * dir;
          return naturalSort(a.spec, b.spec) * dir;
        }

        if (sortConfig.key === 'name') {
          const nameDiff = a.name.localeCompare(b.name);
          if (nameDiff !== 0) return nameDiff * dir;
          return naturalSort(a.spec, b.spec) * dir;
        }

        if (sortConfig.key === 'stock') {
          return (a.quantity - b.quantity) * dir;
        }

        return 0;
      });
  }, [materials, searchTerm, categoryFilter, stockFilter, sortConfig, materialStats]);

  const activeFiltersCount = [
    categoryFilter !== 'ALL',
    stockFilter !== 'ALL'
  ].filter(Boolean).length;

  const getSupplierName = (id?: string) => {
    if (!id) return null;
    return suppliers.find(s => s.id === id)?.name || null;
  };

  const handleMaterialClick = (material: Material) => {
    setSelectedMaterial(material);
    onSelectMaterial?.(material);
  };

  const categories = Object.values(MaterialCategory);

  return (
    <div className="flex flex-col h-full">
      {/* Search & Filter Bar */}
      <div className="sticky top-0 z-30 bg-slate-50 dark:bg-slate-900 p-3 space-y-2 border-b border-slate-200 dark:border-slate-700">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="품목명, 규격 검색..."
            className="w-full pl-10 pr-10 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 p-1"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Filter & Sort Row */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeFiltersCount > 0
                ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <Filter size={16} />
            필터
            {activeFiltersCount > 0 && (
              <span className="w-5 h-5 bg-brand-500 text-white text-xs rounded-full flex items-center justify-center">
                {activeFiltersCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setSortConfig(prev => ({
              key: prev.key === 'category' ? 'name' : prev.key === 'name' ? 'stock' : 'category',
              dir: 'asc'
            }))}
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-600 dark:text-slate-300"
          >
            <ArrowUpDown size={16} />
            {sortConfig.key === 'category' ? '카테고리' : sortConfig.key === 'name' ? '이름' : '재고'}
          </button>

          <div className="flex-1" />

          <span className="text-xs text-slate-400">
            {filteredMaterials.length}개
          </span>
        </div>
      </div>

      {/* Filter Panel */}
      {isFilterOpen && (
        <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-3 space-y-3 animate-slide-up">
          {/* Category Filter */}
          <div>
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 block">카테고리</label>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setCategoryFilter('ALL')}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                  categoryFilter === 'ALL'
                    ? 'bg-brand-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                전체
              </button>
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                    categoryFilter === cat
                      ? 'bg-brand-500 text-white'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Stock Status Filter */}
          <div>
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 block">재고 상태</label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'ALL' as StockFilter, label: '전체' },
                { key: 'CRITICAL' as StockFilter, label: '🔴 부족' },
                { key: 'ORDER_NEEDED' as StockFilter, label: '🟡 주문필요' },
                { key: 'WAITING' as StockFilter, label: '🔵 대기중' },
              ].map(item => (
                <button
                  key={item.key}
                  onClick={() => setStockFilter(item.key)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                    stockFilter === item.key
                      ? 'bg-brand-500 text-white'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Clear Filters */}
          {activeFiltersCount > 0 && (
            <button
              onClick={() => {
                setCategoryFilter('ALL');
                setStockFilter('ALL');
              }}
              className="text-xs text-red-500 font-medium"
            >
              필터 초기화
            </button>
          )}
        </div>
      )}

      {/* Materials List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 scroll-container">
        {filteredMaterials.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400">
            <Package size={48} className="mb-3 opacity-50" />
            <p className="text-sm font-medium">검색 결과가 없습니다</p>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="mt-2 text-xs text-brand-500"
              >
                검색어 지우기
              </button>
            )}
          </div>
        ) : (
          filteredMaterials.map(material => {
            const stats = materialStats[material.id] || { pending: 0, totalIn: 0, totalOut: 0 };
            const stockStatus = getStockStatus(material, stats.pending);
            const supplierName = getSupplierName(material.defaultSupplierId);

            return (
              <div
                key={material.id}
                onClick={() => handleMaterialClick(material)}
                className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-100 dark:border-slate-700 active:scale-[0.99] transition-transform"
              >
                <div className="flex items-start gap-3">
                  {/* Stock Status Indicator */}
                  <div className={`w-1 h-12 rounded-full ${stockStatus.bg}`} />

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${getCategoryStyle(material.category)}`}>
                        {material.category}
                      </span>
                      {stats.pending > 0 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 flex items-center gap-0.5">
                          <Clock size={10} />
                          {stats.pending} 대기
                        </span>
                      )}
                    </div>
                    <p className="font-medium text-slate-800 dark:text-white text-sm truncate">
                      {material.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {material.spec}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400">
                      {material.location && (
                        <span className="flex items-center gap-0.5">
                          <MapPin size={10} />
                          {material.location}
                        </span>
                      )}
                      {supplierName && (
                        <span className="truncate">{supplierName}</span>
                      )}
                    </div>
                  </div>

                  {/* Quantity */}
                  <div className="text-right">
                    <p className={`text-lg font-bold ${stockStatus.color}`}>
                      {material.quantity}
                    </p>
                    <p className="text-[10px] text-slate-400">{material.unit}</p>
                    {material.maxStockLevel > 0 && (
                      <div className="mt-1">
                        <div className="w-12 h-1 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${stockStatus.bg}`}
                            style={{ width: `${Math.min(100, (material.quantity / material.maxStockLevel) * 100)}%` }}
                          />
                        </div>
                        <p className="text-[9px] text-slate-400 mt-0.5">
                          /{material.maxStockLevel}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Material Detail Modal */}
      {selectedMaterial && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end animate-fade-in" onClick={() => setSelectedMaterial(null)}>
          <div
            className="w-full bg-white dark:bg-slate-800 rounded-t-3xl max-h-[80vh] overflow-y-auto animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-10 h-1 bg-slate-300 dark:bg-slate-600 rounded-full" />
            </div>

            {/* Content */}
            <div className="p-4 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className={`text-xs px-2 py-0.5 rounded font-medium ${getCategoryStyle(selectedMaterial.category)}`}>
                    {selectedMaterial.category}
                  </span>
                  <h2 className="text-lg font-bold text-slate-800 dark:text-white mt-2">
                    {selectedMaterial.name}
                  </h2>
                  <p className="text-sm text-slate-500">{selectedMaterial.spec}</p>
                </div>
                <button
                  onClick={() => setSelectedMaterial(null)}
                  className="p-2 text-slate-400 hover:text-slate-600"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold text-slate-800 dark:text-white">
                    {selectedMaterial.quantity}
                  </p>
                  <p className="text-xs text-slate-500">현재고</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold text-blue-500">
                    {materialStats[selectedMaterial.id]?.pending || 0}
                  </p>
                  <p className="text-xs text-slate-500">입고대기</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold text-emerald-500">
                    {selectedMaterial.maxStockLevel || '-'}
                  </p>
                  <p className="text-xs text-slate-500">목표재고</p>
                </div>
              </div>

              {/* Details */}
              <div className="space-y-3">
                {selectedMaterial.location && (
                  <div className="flex items-center gap-3 text-sm">
                    <MapPin size={16} className="text-slate-400" />
                    <span className="text-slate-600 dark:text-slate-300">{selectedMaterial.location}</span>
                  </div>
                )}
                {getSupplierName(selectedMaterial.defaultSupplierId) && (
                  <div className="flex items-center gap-3 text-sm">
                    <Package size={16} className="text-slate-400" />
                    <span className="text-slate-600 dark:text-slate-300">
                      {getSupplierName(selectedMaterial.defaultSupplierId)}
                    </span>
                  </div>
                )}
                {selectedMaterial.note && (
                  <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-3">
                    <p className="text-xs text-slate-400 mb-1">메모</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{selectedMaterial.note}</p>
                  </div>
                )}
              </div>

              {/* Footer Guide */}
              <div className="bg-amber-50 dark:bg-amber-900/30 rounded-xl p-3 text-center">
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  수정이 필요하시면 PC 버전을 이용해주세요
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MobileInventory;
