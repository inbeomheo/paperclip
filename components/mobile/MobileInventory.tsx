import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Material, MaterialCategory, Supplier, Transaction, TransactionType } from '../../types';
import {
  Search, Filter, X, ChevronDown, Package, MapPin,
  AlertCircle, Clock, ChevronRight, ArrowUpDown, Check
} from 'lucide-react';
import { naturalSort, getSupplierName as getSupplierNameHelper, getStockStatus as getStockStatusHelper } from '../../utils';
import { getCategoryStyle } from '../inventory/constants';
import MobileSheet from './MobileSheet';

interface MobileInventoryProps {
  materials: Material[];
  suppliers: Supplier[];
  transactions: Transaction[];
  onSelectMaterial?: (material: Material) => void;
}

type SortKey = 'name' | 'category' | 'stock';
type SortDir = 'asc' | 'desc';
type StockFilter = 'ALL' | 'CRITICAL' | 'ORDER_NEEDED' | 'WAITING';

// 모바일용 재고 상태 - 공통 헬퍼를 래핑하여 모바일 전용 라벨 유지
const getStockStatus = (material: Material, pendingQty: number) => {
  const { quantity, minStockLevel, maxStockLevel } = material;

  // 부족 상태
  if (quantity > 0 && minStockLevel > 0 && quantity <= minStockLevel) {
    return { label: '부족', color: 'text-red-500', bg: 'bg-red-500' };
  }
  // 대기 중
  if (pendingQty > 0) {
    return { label: '대기중', color: 'text-blue-500', bg: 'bg-blue-500' };
  }
  // 주문 필요
  if (maxStockLevel > 0 && quantity < maxStockLevel) {
    return { label: '주문필요', color: 'text-amber-500', bg: 'bg-amber-500' };
  }
  // 정상
  return { label: '정상', color: 'text-emerald-500', bg: 'bg-emerald-500' };
};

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
  const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement>(null);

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

  // 공통 헬퍼 사용
  const getSupplierName = (id?: string) => getSupplierNameHelper(id, suppliers);

  const handleMaterialClick = (material: Material) => {
    setSelectedMaterial(material);
    onSelectMaterial?.(material);
  };

  // 정렬 메뉴 외부 클릭 닫기
  useEffect(() => {
    if (!isSortMenuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setIsSortMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [isSortMenuOpen]);

  const sortOptions: { key: SortKey; dir: SortDir; label: string }[] = [
    { key: 'category', dir: 'asc', label: '카테고리 ↑' },
    { key: 'category', dir: 'desc', label: '카테고리 ↓' },
    { key: 'name', dir: 'asc', label: '이름 ↑' },
    { key: 'name', dir: 'desc', label: '이름 ↓' },
    { key: 'stock', dir: 'asc', label: '재고량 ↑' },
    { key: 'stock', dir: 'desc', label: '재고량 ↓' },
  ];

  const currentSortLabel = sortOptions.find(
    o => o.key === sortConfig.key && o.dir === sortConfig.dir
  )?.label ?? '카테고리 ↑';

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

          <div className="relative" ref={sortMenuRef}>
            <button
              onClick={() => setIsSortMenuOpen(!isSortMenuOpen)}
              className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-600 dark:text-slate-300"
            >
              <ArrowUpDown size={16} />
              {currentSortLabel}
              <ChevronDown size={14} className={`transition-transform ${isSortMenuOpen ? 'rotate-180' : ''}`} />
            </button>
            {isSortMenuOpen && (
              <div className="absolute top-full left-0 mt-1 w-40 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg z-40 py-1 overflow-hidden">
                {sortOptions.map(opt => {
                  const isActive = sortConfig.key === opt.key && sortConfig.dir === opt.dir;
                  return (
                    <button
                      key={`${opt.key}-${opt.dir}`}
                      onClick={() => {
                        setSortConfig({ key: opt.key, dir: opt.dir });
                        setIsSortMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2.5 text-sm flex items-center justify-between ${
                        isActive
                          ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-300 font-medium'
                          : 'text-slate-600 dark:text-slate-300 active:bg-slate-50 dark:active:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                      {isActive && <Check size={14} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex-1" />

          <span className="text-xs text-slate-400">
            {filteredMaterials.length}개
          </span>
        </div>
      </div>

      {/* Active Filter Chips */}
      {!isFilterOpen && activeFiltersCount > 0 && (
        <div className="bg-slate-50 dark:bg-slate-900 px-3 pb-2 flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-700">
          {categoryFilter !== 'ALL' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300">
              {categoryFilter}
              <button
                onClick={() => setCategoryFilter('ALL')}
                className="ml-0.5 p-0.5 rounded-full hover:bg-brand-200 dark:hover:bg-brand-800"
                aria-label={`${categoryFilter} 필터 제거`}
              >
                <X size={12} />
              </button>
            </span>
          )}
          {stockFilter !== 'ALL' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300">
              {stockFilter === 'CRITICAL' ? '부족' : stockFilter === 'ORDER_NEEDED' ? '주문필요' : '대기중'}
              <button
                onClick={() => setStockFilter('ALL')}
                className="ml-0.5 p-0.5 rounded-full hover:bg-brand-200 dark:hover:bg-brand-800"
                aria-label="재고 상태 필터 제거"
              >
                <X size={12} />
              </button>
            </span>
          )}
        </div>
      )}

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
              <button
                type="button"
                key={material.id}
                onClick={() => handleMaterialClick(material)}
                className="w-full text-left bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-100 dark:border-slate-700 active:scale-[0.99] transition-transform focus:outline-none focus:ring-2 focus:ring-brand-500"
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
              </button>
            );
          })
        )}
      </div>

      {/* Material Detail Sheet */}
      <MobileSheet
        isOpen={!!selectedMaterial}
        onClose={() => setSelectedMaterial(null)}
        title={selectedMaterial?.name}
        titleLeading={
          selectedMaterial && (
            <span className={`text-xs px-2 py-0.5 rounded font-medium shrink-0 ${getCategoryStyle(selectedMaterial.category)}`}>
              {selectedMaterial.category}
            </span>
          )
        }
        subtitle={selectedMaterial?.spec}
      >
        {selectedMaterial && (
          <div className="p-4 space-y-4">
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
        )}
      </MobileSheet>
    </div>
  );
};

export default MobileInventory;
