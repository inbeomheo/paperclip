import React, { useState, useMemo } from 'react';
import { Material, Transaction, TransactionType, Supplier } from '../../types';
import {
  Search, X, Truck, Clock, CheckCircle, XCircle,
  Calendar, ChevronRight, Package, AlertTriangle
} from 'lucide-react';
import { getMaterialInfo, getSupplierName as getSupplierNameHelper, getSevenDaysAgo, getDaysDiff } from '../../utils';

interface MobileOrdersProps {
  materials: Material[];
  transactions: Transaction[];
  suppliers: Supplier[];
}

type OrderTab = 'active' | 'completed' | 'cancelled';

// 모바일 전용 스타일 (유지)
const getStatusStyle = (status?: string) => {
  switch (status) {
    case 'COMPLETED':
      return { bg: 'bg-emerald-100 dark:bg-emerald-900/50', text: 'text-emerald-700 dark:text-emerald-300', label: '완료' };
    case 'CANCELLED':
      return { bg: 'bg-slate-100 dark:bg-slate-700', text: 'text-slate-500 dark:text-slate-300', label: '취소' };
    case 'PARTIAL':
      return { bg: 'bg-blue-100 dark:bg-blue-900/50', text: 'text-blue-700 dark:text-blue-300', label: '부분입고' };
    default:
      return { bg: 'bg-amber-100 dark:bg-amber-900/50', text: 'text-amber-700 dark:text-amber-300', label: '대기중' };
  }
};

const MobileOrders: React.FC<MobileOrdersProps> = ({
  materials,
  transactions,
  suppliers
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<OrderTab>('active');
  const [selectedOrder, setSelectedOrder] = useState<Transaction | null>(null);

  // Filter orders
  const orders = useMemo(() => {
    return transactions
      .filter(tx => !tx.deletedAt && tx.type === TransactionType.ORDER)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions]);

  const filteredOrders = useMemo(() => {
    const term = searchTerm.toLowerCase();

    return orders.filter(order => {
      // Tab filter
      if (activeTab === 'active' && (order.status === 'COMPLETED' || order.status === 'CANCELLED')) return false;
      if (activeTab === 'completed' && order.status !== 'COMPLETED') return false;
      if (activeTab === 'cancelled' && order.status !== 'CANCELLED') return false;

      // Search
      if (term) {
        const matNames = order.items.map(i => {
          const m = materials.find(mat => mat.id === i.materialId);
          return m ? `${m.name} ${m.spec}` : '';
        }).join(' ');

        const supplierName = suppliers.find(s => s.id === order.supplierId)?.name || '';
        const searchable = `${matNames} ${supplierName} ${order.note || ''}`.toLowerCase();
        if (!searchable.includes(term)) return false;
      }

      return true;
    });
  }, [orders, activeTab, searchTerm, materials, suppliers]);

  // Stats - 공통 헬퍼 사용
  const stats = useMemo(() => {
    const active = orders.filter(o => o.status !== 'COMPLETED' && o.status !== 'CANCELLED').length;
    const completed = orders.filter(o => o.status === 'COMPLETED').length;
    const cancelled = orders.filter(o => o.status === 'CANCELLED').length;

    // Delayed (over 7 days) - dateHelpers 사용
    const sevenDaysAgo = getSevenDaysAgo();
    const delayed = orders.filter(o =>
      (o.status === 'PENDING' || o.status === 'PARTIAL' || !o.status) &&
      new Date(o.date) < sevenDaysAgo
    ).length;

    return { active, completed, cancelled, delayed };
  }, [orders]);

  // 공통 헬퍼 래핑
  const getMaterialInfoLocal = (id: string) => getMaterialInfo(id, materials);

  const getSupplierName = (id?: string) => {
    const name = getSupplierNameHelper(id, suppliers);
    return name || '미지정';
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('ko-KR', {
      month: 'short',
      day: 'numeric'
    });
  };

  // 공통 dateHelpers 사용
  const getDaysAgoText = (dateStr: string) => {
    const diff = getDaysDiff(dateStr);
    if (diff === 0) return '오늘';
    if (diff === 1) return '어제';
    return `${diff}일 전`;
  };

  const getProgress = (order: Transaction) => {
    const total = order.items.reduce((sum, i) => sum + i.quantity, 0);
    const received = order.items.reduce((sum, i) => sum + (i.receivedQuantity || 0), 0);
    return { total, received, percent: total > 0 ? Math.round((received / total) * 100) : 0 };
  };

  const tabs = [
    { id: 'active' as OrderTab, label: '진행중', count: stats.active },
    { id: 'completed' as OrderTab, label: '완료', count: stats.completed },
    { id: 'cancelled' as OrderTab, label: '취소', count: stats.cancelled },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Header Stats */}
      <div className="bg-white dark:bg-slate-800 p-4 border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-slate-800 dark:text-white">발주 현황</h2>
          {stats.delayed > 0 && (
            <span className="flex items-center gap-1 text-xs bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 px-2 py-1 rounded-full">
              <AlertTriangle size={12} />
              {stats.delayed}건 지연
            </span>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-brand-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab.label}
              <span className={`ml-1 ${activeTab === tab.id ? 'text-white/70' : 'text-slate-400'}`}>
                ({tab.count})
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="p-3 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="품목, 거래처 검색..."
            className="w-full pl-10 pr-10 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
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
      </div>

      {/* Orders List */}
      <div className="flex-1 overflow-y-auto scroll-container">
        {filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400">
            <Truck size={48} className="mb-3 opacity-50" />
            <p className="text-sm font-medium">발주 내역이 없습니다</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {filteredOrders.map(order => {
              const statusStyle = getStatusStyle(order.status);
              const progress = getProgress(order);
              const isDelayed = (order.status === 'PENDING' || order.status === 'PARTIAL' || !order.status) &&
                new Date(order.date) < new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

              return (
                <button
                  type="button"
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className="w-full text-left bg-white dark:bg-slate-800 p-4 active:bg-slate-50 dark:active:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-inset"
                >
                  {/* Header */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${statusStyle.bg} ${statusStyle.text}`}>
                        {statusStyle.label}
                      </span>
                      {isDelayed && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-300 flex items-center gap-0.5">
                          <Clock size={10} />
                          지연
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-400">{getDaysAgoText(order.date)}</span>
                  </div>

                  {/* Supplier */}
                  <p className="text-sm font-medium text-slate-800 dark:text-white mb-1">
                    {getSupplierName(order.supplierId)}
                  </p>

                  {/* Items Preview */}
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    {(() => {
                      const first = getMaterialInfoLocal(order.items[0]?.materialId);
                      if (order.items.length === 1) {
                        return `${first.name} ${first.spec}`;
                      }
                      return `${first.name} 외 ${order.items.length - 1}건`;
                    })()}
                  </p>

                  {/* Progress Bar (for active orders) */}
                  {activeTab === 'active' && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                        <span>입고 현황</span>
                        <span>{progress.received}/{progress.total} ({progress.percent}%)</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brand-500 transition-all"
                          style={{ width: `${progress.percent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end animate-fade-in"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="w-full bg-white dark:bg-slate-800 rounded-t-3xl max-h-[85vh] overflow-y-auto animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2 sticky top-0 bg-white dark:bg-slate-800">
              <div className="w-10 h-1 bg-slate-300 dark:bg-slate-600 rounded-full" />
            </div>

            {/* Header */}
            <div className="px-4 pb-3 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  {(() => {
                    const style = getStatusStyle(selectedOrder.status);
                    return (
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${style.bg} ${style.text}`}>
                        {style.label}
                      </span>
                    );
                  })()}
                </div>
                <p className="font-bold text-slate-800 dark:text-white">
                  {getSupplierName(selectedOrder.supplierId)}
                </p>
                <p className="text-xs text-slate-500">
                  {new Date(selectedOrder.date).toLocaleDateString('ko-KR')} 발주
                </p>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="p-2 text-slate-400">
                <X size={20} />
              </button>
            </div>

            {/* Progress Summary */}
            {selectedOrder.status !== 'CANCELLED' && (
              <div className="p-4 bg-slate-50 dark:bg-slate-900">
                {(() => {
                  const prog = getProgress(selectedOrder);
                  return (
                    <>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-slate-500">전체 입고 현황</span>
                        <span className="font-bold text-slate-800 dark:text-white">
                          {prog.received} / {prog.total} ({prog.percent}%)
                        </span>
                      </div>
                      <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brand-500"
                          style={{ width: `${prog.percent}%` }}
                        />
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

            {/* Items */}
            <div className="p-4">
              <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">발주 품목</h3>
              <div className="bg-slate-50 dark:bg-slate-900 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                {selectedOrder.items.map((item, idx) => {
                  const mat = getMaterialInfoLocal(item.materialId);
                  const received = item.receivedQuantity || 0;
                  const remaining = item.quantity - received;

                  return (
                    <div key={idx} className="p-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-medium text-slate-800 dark:text-white">{mat.name}</p>
                          <p className="text-xs text-slate-500">{mat.spec}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                            {item.quantity} {mat.unit}
                          </p>
                          {selectedOrder.status !== 'CANCELLED' && (
                            <p className={`text-xs ${remaining > 0 ? 'text-amber-500' : 'text-emerald-500'}`}>
                              {remaining > 0 ? `잔여 ${remaining}` : '입고완료'}
                            </p>
                          )}
                        </div>
                      </div>
                      {/* Item Progress */}
                      {selectedOrder.status !== 'CANCELLED' && item.quantity > 0 && (
                        <div className="mt-2">
                          <div className="h-1 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-500"
                              style={{ width: `${(received / item.quantity) * 100}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Expected Date & Note */}
            <div className="px-4 pb-4 space-y-3">
              {selectedOrder.expectedDate && (
                <div className="flex items-center gap-2 text-sm">
                  <Calendar size={16} className="text-slate-400" />
                  <span className="text-slate-500">예상 입고일:</span>
                  <span className="text-slate-700 dark:text-slate-200">
                    {new Date(selectedOrder.expectedDate).toLocaleDateString('ko-KR')}
                  </span>
                </div>
              )}
              {selectedOrder.note && (
                <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-3">
                  <p className="text-xs text-slate-400 mb-1">메모</p>
                  <p className="text-sm text-slate-700 dark:text-slate-200">{selectedOrder.note}</p>
                </div>
              )}
            </div>

            {/* Footer Guide */}
            <div className="p-4 bg-amber-50 dark:bg-amber-900/30 border-t border-amber-100 dark:border-amber-800">
              <p className="text-xs text-amber-700 dark:text-amber-300 text-center">
                입고 처리 및 수정은 PC 버전에서 가능합니다
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MobileOrders;
