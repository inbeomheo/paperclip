
import React, { useMemo, useState, useEffect } from 'react';
import { Material, Transaction, TransactionType, Supplier } from '../types';
import {
    Truck, Download, ChevronRight, CalendarRange, ArrowUpRight, ArrowDownLeft,
    AlertCircle, Clock, PackageX, CheckCircle2, ShoppingCart, Package, History
} from 'lucide-react';
import Skeleton from './Skeleton';
import { getDaysAgo, getMonthStart, getSevenDaysAgo, CARD } from '../utils';
import { useCountUp } from '../hooks/useCountUp';
import AIInsightCard from './AIInsightCard';
import { useAlerts } from '../hooks/useAlerts';
import LowStockAlert from './alerts/LowStockAlert';

interface DashboardProps {
    materials: Material[];
    transactions: Transaction[];
    suppliers: Supplier[];
    onNavigate: (tab: 'inventory' | 'orders' | 'history' | 'suppliers') => void;
}

const Dashboard: React.FC<DashboardProps> = ({ materials, transactions, suppliers, onNavigate }) => {
    const [isReady, setIsReady] = useState(false);

    // --- 통합 통계 계산 (한 번의 순회로 모든 데이터 수집) ---
    const allStats = useMemo(() => {
        const now = new Date().getTime();
        const oneWeekAgo = getDaysAgo(7);
        const startOfMonth = getMonthStart();

        // 거래처 이름 맵 (O(1) 조회용)
        const supplierNameMap = new Map(suppliers.map(s => [s.id, s.name]));

        // 집계용 데이터 구조
        const usageMap = new Map<string, number>(); // 출고 수량
        const activeIds = new Set<string>(); // 활성 자재 ID
        const materialOrderReceive: Record<string, { ordered: number; received: number }> = {};
        const supplierStatsMap: Record<string, { id: string; name: string; received: number; pending: number }> = {};
        const delaysMap: Record<string, { name: string; maxDays: number; orderCount: number }> = {};

        // 입출고 건수
        const volumeCounts = {
            weekly: { in: 0, out: 0 },
            monthly: { in: 0, out: 0 },
            total: { in: 0, out: 0 }
        };

        // 자재별 초기화
        materials.forEach(m => {
            materialOrderReceive[m.id] = { ordered: 0, received: 0 };
        });

        // === 단일 transactions 순회 ===
        transactions.forEach(tx => {
            if (tx.deletedAt) return;

            const txDate = new Date(tx.date);
            const isWeek = txDate >= oneWeekAgo;
            const isMonth = txDate >= startOfMonth;
            const sId = tx.supplierId;
            const sName = sId ? (supplierNameMap.get(sId) || 'Unknown') : '미지정 거래처';

            // 거래처 통계 초기화
            if (sId && !supplierStatsMap[sId]) {
                supplierStatsMap[sId] = { id: sId, name: sName, received: 0, pending: 0 };
            }

            switch (tx.type) {
                case TransactionType.OUTBOUND:
                    // 출고: usageMap, volumeCounts
                    volumeCounts.total.out++;
                    if (isWeek) volumeCounts.weekly.out++;
                    if (isMonth) volumeCounts.monthly.out++;
                    tx.items.forEach(item => {
                        const current = usageMap.get(item.materialId) || 0;
                        usageMap.set(item.materialId, current + item.quantity);
                    });
                    break;

                case TransactionType.INBOUND:
                    // 입고: volumeCounts, supplierStats, materialOrderReceive, activeIds
                    volumeCounts.total.in++;
                    if (isWeek) volumeCounts.weekly.in++;
                    if (isMonth) volumeCounts.monthly.in++;
                    tx.items.forEach(item => {
                        activeIds.add(item.materialId);
                        if (materialOrderReceive[item.materialId]) {
                            materialOrderReceive[item.materialId].received += item.quantity;
                        }
                    });
                    if (sId) {
                        const qty = tx.items.reduce((acc, i) => acc + i.quantity, 0);
                        supplierStatsMap[sId].received += qty;
                    }
                    break;

                case TransactionType.ORDER:
                    // 발주: supplierStats, delaysMap, materialOrderReceive, activeIds
                    tx.items.forEach(item => {
                        activeIds.add(item.materialId);
                        if (tx.status !== 'CANCELLED' && materialOrderReceive[item.materialId]) {
                            materialOrderReceive[item.materialId].ordered += item.quantity;
                        }
                    });

                    if (sId && tx.status !== 'CANCELLED' && tx.status !== 'COMPLETED') {
                        const pending = tx.items.reduce((acc, i) => acc + Math.max(0, i.quantity - (i.receivedQuantity || 0)), 0);
                        supplierStatsMap[sId].pending += pending;
                    }

                    // 지연 계산
                    if ((tx.status === 'PENDING' || tx.status === 'PARTIAL' || !tx.status)) {
                        const diffDays = Math.floor((now - txDate.getTime()) / (1000 * 60 * 60 * 24));
                        const delayKey = sId || 'unknown';
                        if (!delaysMap[delayKey]) {
                            delaysMap[delayKey] = { name: sName, maxDays: 0, orderCount: 0 };
                        }
                        if (diffDays > delaysMap[delayKey].maxDays) {
                            delaysMap[delayKey].maxDays = diffDays;
                        }
                        delaysMap[delayKey].orderCount++;
                    }
                    break;
            }
        });

        // === 결과 계산 ===

        // 1. analysis (프로젝트 진행률)
        let totalContractQty = 0;
        let totalUsedQty = 0;
        const catStats: Record<string, { contract: number; used: number; name: string }> = {};

        materials.forEach(m => {
            const contract = m.maxStockLevel || 0;
            const used = usageMap.get(m.id) || 0;

            if (contract > 0) {
                totalContractQty += contract;
                totalUsedQty += used;
                if (!catStats[m.category]) catStats[m.category] = { contract: 0, used: 0, name: m.category };
                catStats[m.category].contract += contract;
                catStats[m.category].used += used;
            }
        });

        const progressRate = totalContractQty > 0 ? ((totalUsedQty / totalContractQty) * 100) : 0;
        const categoryList = Object.values(catStats)
            .map(c => ({
                name: c.name,
                rate: c.contract > 0 ? (c.used / c.contract) * 100 : 0,
                used: c.used,
                contract: c.contract,
                remaining: c.contract - c.used
            }))
            .sort((a, b) => b.rate - a.rate);

        // 2. supplierStats
        const supplierStats = Object.values(supplierStatsMap)
            .map(s => ({ ...s, total: s.received + s.pending }))
            .filter(s => s.total > 0)
            .sort((a, b) => b.total - a.total);

        // 3. delayedSuppliers
        const delayedSuppliers = Object.values(delaysMap)
            .filter(d => d.maxDays > 0)
            .sort((a, b) => b.maxDays - a.maxDays)
            .slice(0, 5);

        // 4. inactiveItemsCount
        const inactiveItemsCount = materials.filter(m => !activeIds.has(m.id)).length;

        // 5. volumeAnalysis
        let totalBOM = 0;
        let totalOrdered = 0;
        let totalReceived = 0;
        let excessReceived = 0;

        materials.forEach(m => {
            const bom = m.maxStockLevel || 0;
            const stats = materialOrderReceive[m.id] || { ordered: 0, received: 0 };

            totalBOM += bom;
            totalOrdered += Math.min(stats.ordered, bom);
            totalReceived += Math.min(stats.received, bom);
            excessReceived += Math.max(0, stats.received - bom);
        });

        return {
            analysis: {
                progressRate,
                totalContractQty,
                totalUsedQty,
                remainingTotal: totalContractQty - totalUsedQty,
                categoryList
            },
            supplierStats,
            volumeStats: volumeCounts,
            delayedSuppliers,
            inactiveItemsCount,
            volumeAnalysis: {
                totalBOM,
                totalOrdered,
                totalReceived,
                excessReceived,
                orderRate: totalBOM > 0 ? (totalOrdered / totalBOM) * 100 : 0,
                receiveRate: totalBOM > 0 ? (totalReceived / totalBOM) * 100 : 0,
                excessRate: totalBOM > 0 ? (excessReceived / totalBOM) * 100 : 0
            }
        };
    }, [materials, transactions, suppliers]);

    // 개별 통계 추출 (가독성을 위해)
    const { analysis, supplierStats, volumeStats, delayedSuppliers, inactiveItemsCount, volumeAnalysis } = allStats;

    const { lowStockMaterials } = useAlerts(materials);

    const animatedProgressRate = useCountUp(Math.round(analysis.progressRate));
    const animatedBOM = useCountUp(volumeAnalysis.totalBOM);
    const animatedOrdered = useCountUp(volumeAnalysis.totalOrdered);
    const animatedReceived = useCountUp(volumeAnalysis.totalReceived);

    // 성능 최적화: 데이터 로드 즉시 렌더링 (인위적 200ms 지연 제거)
    useEffect(() => {
        // 데이터가 있으면 즉시 렌더링, 없어도 짧은 지연 후 렌더링
        if (materials.length > 0 || transactions.length > 0) {
            setIsReady(true);
        } else {
            // 최초 로딩 시에만 짧은 지연 (50ms)
            const timeoutId = setTimeout(() => setIsReady(true), 50);
            return () => clearTimeout(timeoutId);
        }
    }, [materials.length, transactions.length]);

    const getEnglishCategoryName = (koreanName: string) => {
        switch (koreanName) {
            case '파이프': return 'Piping';
            case '이음관 (피팅)': return 'Fitting';
            case '밸브': return 'Valve';
            default: return 'Material';
        }
    };

    const handleDownloadSupplierStats = () => {
        const header = ["거래처명", "총 발주 수량 (Total)", "기입고 수량 (Received)", "입고 예정/잔여 (Pending)"];
        const rows = supplierStats.map(s => [s.name, String(s.total), String(s.received), String(s.pending)]);
        const csvContent = "\uFEFF" + [header, ...rows].map(e => e.join(",")).join("\n");
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `거래처별_입고현황.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (!isReady) return <div className="p-6"><Skeleton className="h-64 w-full mb-6" /><div className="grid grid-cols-4 gap-4"><Skeleton className="h-32" /><Skeleton className="h-32" /><Skeleton className="h-32" /><Skeleton className="h-32" /></div></div>;

    return (
        <div className="p-4 md:p-8 pb-24 max-w-[1600px] mx-auto animate-fade-in font-sans bg-slate-50 dark:bg-slate-900 min-h-screen transition-colors duration-300">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">

                {/* 1. Project Status (col-span-3 on lg) */}
                <div className="lg:col-span-3 md:col-span-2 bg-white/90 dark:bg-dark-surface/90 backdrop-blur-xl rounded-hero p-8 shadow-card border border-white/20 dark:border-white/5 ring-1 ring-black/5 relative overflow-hidden">
                    {/* Decorative gradient orb */}
                    <div className="absolute -top-20 -right-20 w-64 h-64 bg-gradient-to-bl from-brand-500/5 via-brand-400/3 to-transparent rounded-full blur-3xl pointer-events-none"></div>
                    <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-gradient-to-tr from-semantic-warning/5 to-transparent rounded-full blur-3xl pointer-events-none"></div>
                    <div className="inline-block bg-black/5 dark:bg-white/10 text-slate-800 dark:text-slate-200 text-[10px] font-bold px-3 py-1 rounded-full mb-4 tracking-wider">PROJECT STATUS</div>
                    <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-6">
                        <div>
                            <h1 className="text-4xl font-black text-slate-800 dark:text-slate-100 mb-2 tracking-tight">
                                자재 투입 공정률 <span className="text-orange-500">{animatedProgressRate}%</span>
                            </h1>
                            <p className="text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                                전체 계약 물량 <strong className="text-slate-700 dark:text-slate-200">{analysis.totalContractQty.toLocaleString()}</strong>개 중
                                현재까지 <strong className="text-slate-700 dark:text-slate-200">{analysis.totalUsedQty.toLocaleString()}</strong>개가 현장에 투입되었습니다.
                            </p>
                        </div>
                        <div className="text-right">
                            <div className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase mb-1">남은 물량</div>
                            <div className="text-3xl font-black text-slate-800 dark:text-slate-100 flex items-center justify-end gap-2">
                                {analysis.remainingTotal.toLocaleString()}
                                <span className="text-emerald-500 text-xl font-bold">{animatedProgressRate}%</span>
                            </div>
                            <div className="text-xs text-slate-400 dark:text-slate-500 font-medium mt-1">소진율</div>
                        </div>
                    </div>
                    <div className="relative pt-4 pb-2">
                        <div className="h-4 w-full bg-surface-muted dark:bg-slate-700 rounded-full overflow-hidden">
                            <div className="h-full bg-semantic-warning rounded-full transition-all duration-1000 ease-out shadow-lg shadow-orange-500/30" style={{ width: `${Math.min(analysis.progressRate, 100)}%` }}></div>
                        </div>
                        <div className="flex justify-between text-xs font-bold text-slate-400 dark:text-slate-500 mt-3">
                            <span>0% (착공)</span>
                            <span>50%</span>
                            <span>100% (준공)</span>
                        </div>
                    </div>
                </div>

                {/* Quick Actions */}
                <div className={`${CARD.hero} p-6 flex flex-col justify-between`}>
                    <div>
                        <div className="inline-block bg-brand-500/10 text-brand-600 dark:text-brand-400 text-[10px] font-bold px-3 py-1 rounded-full mb-3 tracking-wider">QUICK ACTIONS</div>
                        <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100 mb-4">빠른 작업</h3>
                    </div>
                    <div className="space-y-2">
                        <button onClick={() => onNavigate('orders')} className="w-full flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors text-left">
                            <div className="p-2 bg-blue-500 rounded-lg text-white"><ShoppingCart size={16} /></div>
                            <div>
                                <div className="text-sm font-bold text-slate-700 dark:text-slate-200">발주 관리</div>
                                <div className="text-xs text-slate-400 dark:text-slate-500">발주 현황 보기</div>
                            </div>
                        </button>
                        <button onClick={() => onNavigate('inventory')} className="w-full flex items-center gap-3 p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors text-left">
                            <div className="p-2 bg-emerald-500 rounded-lg text-white"><Package size={16} /></div>
                            <div>
                                <div className="text-sm font-bold text-slate-700 dark:text-slate-200">재고 현황</div>
                                <div className="text-xs text-slate-400 dark:text-slate-500">{materials.length}개 품목</div>
                            </div>
                        </button>
                        <button onClick={() => onNavigate('history')} className="w-full flex items-center gap-3 p-3 bg-orange-50 dark:bg-orange-900/20 rounded-xl hover:bg-orange-100 dark:hover:bg-orange-900/40 transition-colors text-left">
                            <div className="p-2 bg-orange-500 rounded-lg text-white"><History size={16} /></div>
                            <div>
                                <div className="text-sm font-bold text-slate-700 dark:text-slate-200">입출고 이력</div>
                                <div className="text-xs text-slate-400 dark:text-slate-500">전체 기록 조회</div>
                            </div>
                        </button>
                    </div>
                </div>

                {/* Volume Status Section (물량 현황) - full width */}
                <div className={`${CARD.hero} p-8 lg:col-span-4 md:col-span-2`}>
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <div className="inline-block bg-blue-600 text-white text-[10px] font-bold px-3 py-1 rounded-full mb-2 tracking-wider">VOLUME STATUS</div>
                            <h2 className="text-xl font-black text-slate-800 dark:text-slate-100">물량 현황</h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">계약(BOM) 대비 발주/입고 현황 (초과분 별도 표시)</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {/* 전체물량 (BOM) */}
                        <div className="bg-surface-light dark:bg-dark-elevated rounded-2xl p-5 border border-slate-200/50 dark:border-slate-700">
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-sm font-bold text-slate-600 dark:text-slate-300">전체물량 (BOM)</span>
                                <span className="text-xs font-bold text-slate-400 bg-slate-200 dark:bg-slate-600 px-2 py-0.5 rounded-full">100%</span>
                            </div>
                            <div className="text-3xl font-black text-slate-800 dark:text-slate-100 mb-3">
                                {animatedBOM.toLocaleString()}
                                <span className="text-sm font-medium text-slate-400 dark:text-slate-500 ml-1">EA</span>
                            </div>
                            <div className="h-3 w-full bg-surface-muted dark:bg-slate-600 rounded-full overflow-hidden">
                                <div className="h-full bg-slate-500 dark:bg-slate-400 rounded-full" style={{ width: '100%' }}></div>
                            </div>
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">계약 물량 기준</p>
                        </div>

                        {/* 발주물량 (초과 제외) */}
                        <div className="bg-blue-50/50 dark:bg-blue-900/10 rounded-2xl p-5 border border-blue-100 dark:border-blue-800/30 ring-1 ring-blue-500/10">
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-sm font-bold text-blue-700 dark:text-blue-300">발주물량</span>
                                <span className="text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-200 dark:bg-blue-800/50 px-2 py-0.5 rounded-full">
                                    {Math.round(volumeAnalysis.orderRate)}%
                                </span>
                            </div>
                            <div className="text-3xl font-black text-blue-800 dark:text-blue-200 mb-3">
                                {animatedOrdered.toLocaleString()}
                                <span className="text-sm font-medium text-blue-400 dark:text-blue-500 ml-1">EA</span>
                            </div>
                            <div className="h-3 w-full bg-blue-200 dark:bg-blue-800/50 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-blue-500 rounded-full transition-all duration-700"
                                    style={{ width: `${Math.min(volumeAnalysis.orderRate, 100)}%` }}
                                ></div>
                            </div>
                            <p className="text-xs text-blue-400 dark:text-blue-500 mt-2">
                                {volumeAnalysis.totalBOM.toLocaleString()} 중 발주 (초과 제외)
                            </p>
                        </div>

                        {/* 입고물량 (초과 제외) */}
                        <div className="bg-green-50/50 dark:bg-green-900/10 rounded-2xl p-5 border border-green-100 dark:border-green-800/30 ring-1 ring-green-500/10">
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">입고물량</span>
                                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-200 dark:bg-emerald-800/50 px-2 py-0.5 rounded-full">
                                    {Math.round(volumeAnalysis.receiveRate)}%
                                </span>
                            </div>
                            <div className="text-3xl font-black text-emerald-800 dark:text-emerald-200 mb-3">
                                {animatedReceived.toLocaleString()}
                                <span className="text-sm font-medium text-emerald-400 dark:text-emerald-500 ml-1">EA</span>
                            </div>
                            <div className="h-3 w-full bg-emerald-200 dark:bg-emerald-800/50 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-semantic-success rounded-full transition-all duration-700"
                                    style={{ width: `${Math.min(volumeAnalysis.receiveRate, 100)}%` }}
                                ></div>
                            </div>
                            <p className="text-xs text-emerald-400 dark:text-emerald-500 mt-2">
                                {volumeAnalysis.totalBOM.toLocaleString()} 중 입고 (초과 제외)
                            </p>
                        </div>

                        {/* 초과물량 */}
                        <div className="bg-orange-50/50 dark:bg-orange-900/10 rounded-2xl p-5 border border-orange-100 dark:border-orange-800/30 ring-1 ring-orange-500/10">
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-sm font-bold text-amber-700 dark:text-amber-300">초과물량</span>
                                <span className="text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-200 dark:bg-amber-800/50 px-2 py-0.5 rounded-full">
                                    +{Math.round(volumeAnalysis.excessRate)}%
                                </span>
                            </div>
                            <div className="text-3xl font-black text-amber-800 dark:text-amber-200 mb-3">
                                {volumeAnalysis.excessReceived.toLocaleString()}
                                <span className="text-sm font-medium text-amber-400 dark:text-amber-500 ml-1">EA</span>
                            </div>
                            <div className="h-3 w-full bg-amber-200 dark:bg-amber-800/50 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-amber-500 rounded-full transition-all duration-700"
                                    style={{ width: `${Math.min(volumeAnalysis.excessRate * 2, 100)}%` }}
                                ></div>
                            </div>
                            <p className="text-xs text-amber-500 dark:text-amber-400 mt-2">BOM 초과 입고분</p>
                        </div>
                    </div>
                </div>

                {/* Transaction Volume Table (col-span-3 on lg) */}
                <div className={`${CARD.hero} p-6 lg:col-span-3 md:col-span-2 flex flex-col`}>
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-xl text-slate-600 dark:text-slate-400">
                            <CalendarRange size={20} />
                        </div>
                        <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">입/출고 작업 현황</h3>
                    </div>
                    <div className="flex-1 overflow-hidden">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-100 dark:border-slate-700 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">
                                    <th className="text-left py-2 font-medium">구분</th>
                                    <th className="text-center py-2 text-slate-500">주간 (7일)</th>
                                    <th className="text-center py-2 text-slate-600">월간</th>
                                    <th className="text-right py-2 text-slate-800">전체 (Total)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-slate-700">
                                <tr className="group">
                                    <td className="py-3 font-bold text-emerald-600 flex items-center gap-2"><ArrowUpRight size={16} /> 입고</td>
                                    <td className="py-3 text-center font-medium bg-emerald-50/30 dark:bg-emerald-900/20 rounded-lg">{volumeStats.weekly.in}건</td>
                                    <td className="py-3 text-center font-medium dark:text-slate-300">{volumeStats.monthly.in}건</td>
                                    <td className="py-3 text-right font-black text-slate-800 dark:text-slate-100 text-lg">{volumeStats.total.in}</td>
                                </tr>
                                <tr className="group">
                                    <td className="py-3 font-bold text-orange-600 flex items-center gap-2"><ArrowDownLeft size={16} /> 출고</td>
                                    <td className="py-3 text-center font-medium bg-orange-50/30 dark:bg-orange-900/20 rounded-lg">{volumeStats.weekly.out}건</td>
                                    <td className="py-3 text-center font-medium dark:text-slate-300">{volumeStats.monthly.out}건</td>
                                    <td className="py-3 text-right font-black text-slate-800 dark:text-slate-100 text-lg">{volumeStats.total.out}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Delayed Suppliers */}
                <div className={`${CARD.hero} p-6 flex flex-col`}>
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-red-50 rounded-xl text-red-500">
                                <Clock size={20} />
                            </div>
                            <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">입고 지연</h3>
                        </div>
                        {delayedSuppliers.length > 0 && <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{delayedSuppliers.length}곳</span>}
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 max-h-[200px]">
                        {delayedSuppliers.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-emerald-500/50">
                                <CheckCircle2 size={40} className="mb-2" />
                                <p className="text-xs font-bold text-slate-400 dark:text-slate-500">지연된 발주가 없습니다.</p>
                            </div>
                        ) : (
                            <ul className="space-y-2">
                                {delayedSuppliers.map((s, idx) => (
                                    <li key={idx} className="flex justify-between items-center bg-slate-50 dark:bg-slate-700 p-2.5 rounded-xl border border-slate-100 dark:border-slate-600">
                                        <span className="font-bold text-slate-700 dark:text-slate-200 text-sm truncate max-w-[120px]" title={s.name}>{s.name}</span>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] text-slate-400 dark:text-slate-500">({s.orderCount}건)</span>
                                            <span className="bg-red-100 text-red-600 text-xs font-black px-2 py-1 rounded-lg border border-red-200">D+{s.maxDays}</span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

                {/* Category List */}
                <div className={`${CARD.hero} p-8 min-h-[500px] lg:col-span-2 md:col-span-2`}>
                    <div className="flex justify-between items-center mb-10">
                        <div>
                            <h2 className="text-xl font-black text-slate-800 dark:text-slate-100">공종별 물량 한도 현황</h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">계약 물량(BOM) 대비 현재 실 투입량</p>
                        </div>
                        <button className="text-sm text-blue-600 dark:text-blue-400 font-bold hover:underline" onClick={() => onNavigate('inventory')}>상세보기</button>
                    </div>
                    <div className="space-y-8">
                        {analysis.categoryList.map((cat, idx) => (
                            <div key={idx} className="group">
                                <div className="flex justify-between items-end mb-2">
                                    <div className="flex items-center gap-3">
                                        <div className="w-1.5 h-6 bg-semantic-success rounded-full"></div>
                                        <h3 className="font-bold text-lg text-slate-700 dark:text-slate-200">
                                            {cat.name} <span className="text-sm font-normal text-slate-400 dark:text-slate-500 ml-1">({getEnglishCategoryName(cat.name)})</span>
                                        </h3>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-xs text-slate-400 dark:text-slate-500 font-bold mb-0.5">잔여 물량</div>
                                        <div className="font-black text-slate-800 dark:text-slate-100 text-lg">
                                            {cat.remaining.toLocaleString()} <span className="text-xs font-normal text-slate-400 dark:text-slate-500">EA</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="relative h-6 bg-surface-muted dark:bg-slate-700 rounded-full overflow-hidden">
                                    <div className={`h-full ${cat.rate > 100 ? 'bg-semantic-danger' : 'bg-semantic-success'} opacity-90 rounded-r-lg transition-all duration-1000`} style={{ width: `${Math.min(cat.rate, 100)}%` }}></div>
                                </div>
                                <div className="flex justify-between items-center mt-2 text-xs font-bold text-slate-500 dark:text-slate-400 px-1">
                                    <span>{cat.used.toLocaleString()} <span className="font-normal text-slate-400 dark:text-slate-500">/ {cat.contract.toLocaleString()}</span></span>
                                    <span className={`${cat.rate > 100 ? 'text-red-500' : 'text-emerald-600'}`}>{Math.round(cat.rate)}%</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Supplier Delivery Status */}
                <div className={`${CARD.hero} p-8 min-h-[500px] flex flex-col lg:col-span-2 md:col-span-2`}>
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h2 className="text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                <Truck className="text-blue-500" size={24} />
                                거래처별 입고 현황
                            </h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">업체별 총 발주 대비 입고/잔여 현황</p>
                        </div>
                        <button onClick={handleDownloadSupplierStats} className="p-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 rounded-lg transition-colors flex items-center gap-2 text-xs font-bold" title="엑셀 다운로드"><Download size={16} /> 추출</button>
                    </div>
                    <div className="flex-1 overflow-hidden flex flex-col">
                        <div className="overflow-y-auto custom-scrollbar flex-1 pr-2">
                            {supplierStats.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 py-12">
                                    <div className="bg-slate-50 dark:bg-slate-700/50 p-6 rounded-full mb-3">
                                        <Truck size={40} className="text-slate-300 dark:text-slate-500" strokeWidth={1.5} />
                                    </div>
                                    <p className="text-sm font-bold text-slate-600 dark:text-slate-400">데이터가 없습니다</p>
                                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">입고/발주 내역이 있는 거래처가 없습니다.</p>
                                </div>
                            ) : (
                                <table className="w-full text-left border-collapse">
                                    <thead className="bg-surface-light/80 dark:bg-slate-700/50 backdrop-blur-md sticky top-0 z-10 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        <tr>
                                            <th className="p-3 rounded-l-lg">거래처명</th>
                                            <th className="p-3 text-center">총 발주 (Total)</th>
                                            <th className="p-3 text-center">입고 완료</th>
                                            <th className="p-3 rounded-r-lg text-center">잔여/예정</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-sm divide-y divide-slate-100 dark:divide-slate-700">
                                        {supplierStats.map((supplier) => (
                                            <tr key={supplier.id} className="group hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                                                <td className="p-3 font-bold text-slate-700 dark:text-slate-200">{supplier.name}</td>
                                                <td className="p-3 text-center"><span className="font-black text-slate-900 dark:text-slate-100 text-base">{supplier.total.toLocaleString()}</span></td>
                                                <td className="p-3 text-center"><span className={`px-2 py-0.5 rounded-full border text-xs font-bold ${supplier.received > 0 ? 'bg-semantic-success/10 text-semantic-success border-semantic-success/20' : 'bg-slate-50 text-slate-300 border-slate-100'}`}>{supplier.received.toLocaleString()}</span></td>
                                                <td className="p-3 text-center">{supplier.pending > 0 ? (<span className="font-bold text-brand-500 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100 flex items-center justify-center gap-1 mx-auto w-fit">{supplier.pending.toLocaleString()} <ChevronRight size={10} /></span>) : (<span className="text-slate-300 text-xs">-</span>)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </div>

                {/* Inactive Items - horizontal banner */}
                <div onClick={() => onNavigate('inventory')}
                    className="bg-dark-surface lg:col-span-4 md:col-span-2 p-5 rounded-2xl shadow-card border border-slate-700 flex items-center justify-between group cursor-pointer hover:bg-dark-elevated transition-all text-white ring-1 ring-black/10">
                    <div className="flex items-center gap-4">
                        <div className="p-2 bg-slate-700 rounded-xl text-slate-300 group-hover:text-white transition-colors">
                            <PackageX size={20} />
                        </div>
                        <div>
                            <div className="text-slate-400 text-xs font-bold uppercase tracking-wider">미입고/미발주 품목</div>
                            <h3 className="text-lg font-medium text-slate-200">아직 거래 없는 자재</h3>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="text-3xl font-black">{inactiveItemsCount} <span className="text-base font-medium text-slate-500">Items</span></div>
                        <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center group-hover:bg-brand-500 transition-colors">
                            <ChevronRight size={16} />
                        </div>
                    </div>
                </div>

                {/* Low Stock Alert */}
                <LowStockAlert lowStockMaterials={lowStockMaterials} onNavigate={onNavigate} />

                {/* AI Insight Card */}
                <AIInsightCard
                    materials={materials}
                    transactions={transactions}
                    suppliers={suppliers}
                    onNavigate={onNavigate}
                />

            </div>
        </div>
    );
};

export default Dashboard;
