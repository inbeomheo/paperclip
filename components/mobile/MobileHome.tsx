import React, { useMemo } from 'react';
import { Material, Transaction, TransactionType, Supplier } from '../../types';
import { getTypeLabel } from '../history/utils';
import {
  ArrowDownLeft, ArrowUpRight, AlertCircle, Clock,
  ChevronRight, Package, TrendingUp, Truck
} from 'lucide-react';
import { getMaterialInfo, getSupplierName as getSupplierNameHelper, getSevenDaysAgo } from '../../utils';

interface MobileHomeProps {
  materials: Material[];
  transactions: Transaction[];
  suppliers: Supplier[];
  onNavigate: (tab: 'inventory' | 'orders' | 'history') => void;
}

const MobileHome: React.FC<MobileHomeProps> = ({
  materials,
  transactions,
  suppliers,
  onNavigate
}) => {
  // Today's stats
  const todayStats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    let inbound = 0;
    let outbound = 0;

    transactions.forEach(tx => {
      if (tx.deletedAt) return;
      const txDate = tx.date.split('T')[0];
      if (txDate === today) {
        if (tx.type === TransactionType.INBOUND) inbound++;
        else if (tx.type === TransactionType.OUTBOUND) outbound++;
      }
    });

    return { inbound, outbound };
  }, [transactions]);

  // Alerts - 공통 dateHelpers 사용
  const alerts = useMemo(() => {
    const criticalStock = materials.filter(m =>
      !m.deletedAt && m.quantity > 0 && m.minStockLevel > 0 && m.quantity <= m.minStockLevel
    ).length;

    // dateHelpers 사용
    const sevenDaysAgo = getSevenDaysAgo();

    const delayedOrders = transactions.filter(tx =>
      !tx.deletedAt &&
      tx.type === TransactionType.ORDER &&
      (tx.status === 'PENDING' || tx.status === 'PARTIAL' || !tx.status) &&
      new Date(tx.date) < sevenDaysAgo
    ).length;

    const pendingOrders = transactions.filter(tx =>
      !tx.deletedAt &&
      tx.type === TransactionType.ORDER &&
      (tx.status === 'PENDING' || tx.status === 'PARTIAL' || !tx.status)
    ).length;

    return { criticalStock, delayedOrders, pendingOrders };
  }, [materials, transactions]);

  // Recent transactions
  const recentTransactions = useMemo(() => {
    return transactions
      .filter(tx => !tx.deletedAt && (tx.type === TransactionType.INBOUND || tx.type === TransactionType.OUTBOUND))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [transactions]);

  // 공통 헬퍼 래핑
  const getMaterialInfoLocal = (id: string) => getMaterialInfo(id, materials);

  const getSupplierName = (id?: string) => getSupplierNameHelper(id, suppliers);

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return '오늘';
    if (date.toDateString() === yesterday.toDateString()) return '어제';
    return date.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="p-4 space-y-4">
      {/* Today Summary Card */}
      <div className="bg-white dark:bg-white/[0.04] rounded-2xl p-4 shadow-card border border-slate-200/60 dark:border-slate-700">
        <h2 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-3">
          오늘 작업 현황
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-emerald-50 dark:bg-emerald-900/30 rounded-xl p-3 flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center">
              <ArrowDownLeft className="text-white" size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                {todayStats.inbound}
              </p>
              <p className="text-xs text-emerald-600 dark:text-emerald-400">입고</p>
            </div>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/30 rounded-xl p-3 flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
              <ArrowUpRight className="text-white" size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                {todayStats.outbound}
              </p>
              <p className="text-xs text-blue-600 dark:text-blue-400">출고</p>
            </div>
          </div>
        </div>
      </div>

      {/* Alerts Section */}
      {(alerts.criticalStock > 0 || alerts.delayedOrders > 0 || alerts.pendingOrders > 0) && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <AlertCircle size={14} />
            알림
          </h3>

          {alerts.criticalStock > 0 && (
            <button
              onClick={() => onNavigate('inventory')}
              className="w-full bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl p-3 flex items-center justify-between active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                  <Package className="text-white" size={16} />
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium text-red-700 dark:text-red-300">재고 부족</p>
                  <p className="text-xs text-red-600 dark:text-red-400">{alerts.criticalStock}개 품목</p>
                </div>
              </div>
              <ChevronRight className="text-red-400" size={20} />
            </button>
          )}

          {alerts.delayedOrders > 0 && (
            <button
              onClick={() => onNavigate('orders')}
              className="w-full bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3 flex items-center justify-between active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center">
                  <Clock className="text-white" size={16} />
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium text-amber-700 dark:text-amber-300">발주 지연</p>
                  <p className="text-xs text-amber-600 dark:text-amber-400">{alerts.delayedOrders}건 (7일 초과)</p>
                </div>
              </div>
              <ChevronRight className="text-amber-400" size={20} />
            </button>
          )}

          {alerts.pendingOrders > 0 && !alerts.delayedOrders && (
            <button
              onClick={() => onNavigate('orders')}
              className="w-full bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-xl p-3 flex items-center justify-between active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                  <Truck className="text-white" size={16} />
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-300">입고 대기</p>
                  <p className="text-xs text-blue-600 dark:text-blue-400">{alerts.pendingOrders}건</p>
                </div>
              </div>
              <ChevronRight className="text-blue-400" size={20} />
            </button>
          )}
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white dark:bg-white/[0.04] rounded-xl p-3 shadow-sm border border-slate-200/60 dark:border-slate-700">
          <div className="flex items-center gap-2 mb-1">
            <Package size={14} className="text-slate-400" />
            <span className="text-xs text-slate-500">총 품목</span>
          </div>
          <p className="text-xl font-bold text-slate-800 dark:text-white">
            {materials.filter(m => !m.deletedAt).length}
          </p>
        </div>
        <div className="bg-white dark:bg-white/[0.04] rounded-xl p-3 shadow-sm border border-slate-200/60 dark:border-slate-700">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp size={14} className="text-slate-400" />
            <span className="text-xs text-slate-500">총 재고</span>
          </div>
          <p className="text-xl font-bold text-slate-800 dark:text-white">
            {materials.filter(m => !m.deletedAt).reduce((sum, m) => sum + m.quantity, 0).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white dark:bg-white/[0.04] rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700 overflow-hidden">
        <div className="p-4 border-b border-slate-200/60 dark:border-slate-700 flex items-center justify-between">
          <h3 className="font-medium text-slate-800 dark:text-white">최근 작업</h3>
          <button
            onClick={() => onNavigate('history')}
            className="text-xs text-brand-500 font-medium"
          >
            전체보기
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            <Package size={32} className="mx-auto mb-2 opacity-50" />
            <p className="text-sm">최근 작업 내역이 없습니다</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200/60 dark:divide-slate-700">
            {recentTransactions.map(tx => {
              const isInbound = tx.type === TransactionType.INBOUND;
              const firstItem = tx.items[0];
              const matInfo = getMaterialInfoLocal(firstItem?.materialId);
              const supplierName = getSupplierName(tx.supplierId);

              return (
                <div key={tx.id} className="p-3 flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    isInbound
                      ? 'bg-emerald-100 dark:bg-emerald-900/50'
                      : 'bg-blue-100 dark:bg-blue-900/50'
                  }`}>
                    {isInbound
                      ? <ArrowDownLeft size={16} className="text-emerald-600 dark:text-emerald-400" />
                      : <ArrowUpRight size={16} className="text-blue-600 dark:text-blue-400" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                        isInbound
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                          : 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                      }`}>
                        {getTypeLabel(tx.type)}
                      </span>
                      <span className="text-xs text-slate-400">{formatDate(tx.date)}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-800 dark:text-white truncate">
                      {matInfo.name} {matInfo.spec}
                      {tx.items.length > 1 && (
                        <span className="text-slate-400 ml-1">외 {tx.items.length - 1}건</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-400 truncate">
                      {tx.projectName || supplierName || tx.targetLocation || '-'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                      {tx.items.reduce((sum, i) => sum + i.quantity, 0)}
                    </p>
                    <p className="text-[10px] text-slate-400">{formatTime(tx.date)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Web Version Guide */}
      <div className="bg-slate-100 dark:bg-white/[0.04] rounded-xl p-4 text-center">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          입력/수정 작업은 <span className="font-medium text-brand-500">PC 버전</span>을 이용해주세요
        </p>
      </div>
    </div>
  );
};

export default MobileHome;
