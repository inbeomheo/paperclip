/**
 * OrderStatsDashboard - 발주 통계 대시보드
 * 통계 카드와 파이 차트를 표시합니다.
 */

import React, { useState, useEffect, useRef } from 'react';
import { Clock, CheckCircle, XCircle, Truck, PieChart as PieChartIcon, Loader2 } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Transaction } from '../../types';
import { OrderTab, OrderStats } from './types';

interface OrderStatsDashboardProps {
    orderStats: OrderStats;
    activeTab: OrderTab;
    setActiveTab: (tab: OrderTab) => void;
    transactions: Transaction[];
}

const OrderStatsDashboard: React.FC<OrderStatsDashboardProps> = ({
    orderStats,
    activeTab,
    setActiveTab,
    transactions
}) => {
    const [isChartReady, setIsChartReady] = useState(false);
    const chartContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setIsChartReady(false);

        let animationFrameId: number;
        let timeoutId: ReturnType<typeof setTimeout>;

        const checkDimensions = () => {
            if (!chartContainerRef.current) return;

            const { clientWidth, clientHeight } = chartContainerRef.current;
            if (clientWidth > 10 && clientHeight > 10) {
                setIsChartReady(true);
            } else {
                animationFrameId = requestAnimationFrame(checkDimensions);
            }
        };

        timeoutId = setTimeout(() => {
            checkDimensions();
        }, 500);

        return () => {
            clearTimeout(timeoutId);
            cancelAnimationFrame(animationFrameId);
        };
    }, [transactions, activeTab]);

    const statCards = [
        {
            type: 'active' as const,
            icon: <Clock size={64} className="text-blue-600" />,
            color: 'blue',
            title: '진행 중',
            count: orderStats.active,
            subtitle: `${orderStats.pending} 대기`
        },
        {
            type: 'completed' as const,
            icon: <CheckCircle size={64} className="text-emerald-600" />,
            color: 'emerald',
            title: '완료됨',
            count: orderStats.completed,
            subtitle: `이행률 ${orderStats.completionRate}%`
        },
        {
            type: 'cancelled' as const,
            icon: <XCircle size={64} className="text-slate-500" />,
            color: 'slate',
            title: '취소됨',
            count: orderStats.cancelled,
            subtitle: '취소'
        },
        {
            type: 'all' as const,
            icon: <Truck size={64} className="text-white" />,
            color: 'slate-800',
            title: '총 누적',
            count: orderStats.total,
            subtitle: '누적 합계'
        }
    ];

    return (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 md:gap-6">
            <div className="lg:col-span-3">
                <div className="hidden md:grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                    {statCards.map(({ type, icon, color, title, count, subtitle }) => (
                        <button
                            key={type}
                            onClick={() => setActiveTab(type)}
                            className={`p-4 rounded-xl shadow-sm border relative overflow-hidden group text-left transition-all min-w-0 ${
                                activeTab === type
                                    ? type === 'all'
                                        ? 'bg-slate-800 dark:bg-white/[0.06] text-white ring-1 ring-slate-700 dark:ring-slate-600'
                                        : `bg-${color}-50 dark:bg-${color}-900/20 border-${color}-200 dark:border-${color}-700 ring-1 ring-${color}-200 dark:ring-${color}-700`
                                    : type === 'all'
                                        ? 'bg-white/80 dark:bg-white/[0.04] border-slate-200/60 dark:border-white/[0.3]'
                                        : `bg-white/80 dark:bg-white/[0.04] border-${color}-100 dark:border-${color}-800 hover:border-${color}-200 dark:hover:border-${color}-700`
                            }`}
                        >
                            <div className="absolute right-0 top-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                                {icon}
                            </div>
                            <div className="relative z-10 flex flex-col h-full justify-between">
                                <div>
                                    <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${
                                        activeTab === type && type === 'all'
                                            ? 'text-slate-300'
                                            : `text-${type === 'all' || type === 'cancelled' ? 'slate' : color}-600 dark:text-${type === 'all' || type === 'cancelled' ? 'slate' : color}-400`
                                    }`}>
                                        {title}
                                    </p>
                                    <h3 className={`text-2xl font-black ${
                                        activeTab === type && type === 'all'
                                            ? 'text-white'
                                            : 'text-slate-800 dark:text-slate-100'
                                    }`}>
                                        {count} <span className="text-sm font-normal text-slate-400 dark:text-slate-500">건</span>
                                    </h3>
                                </div>
                                <div className={`mt-2 text-xs font-medium ${
                                    activeTab === type && type === 'all'
                                        ? 'text-slate-400'
                                        : 'text-slate-500 dark:text-slate-400'
                                }`}>
                                    {subtitle}
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            <div className="hidden lg:flex bg-white/80 dark:bg-white/[0.04] p-4 rounded-xl shadow-sm border border-slate-200/60 dark:border-white/[0.3] flex-col justify-center min-h-[160px] min-w-0">
                <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1 uppercase tracking-wider">
                    <PieChartIcon size={14} /> 상태 분포
                </h3>
                <div ref={chartContainerRef} className="h-32 w-full relative min-w-0" style={{ minHeight: '128px' }}>
                    {isChartReady && orderStats.pieData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%" debounce={50}>
                            <PieChart>
                                <Pie
                                    data={orderStats.pieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={35}
                                    outerRadius={55}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {orderStats.pieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{
                                        borderRadius: '8px',
                                        border: 'none',
                                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                                        fontSize: '12px'
                                    }}
                                />
                                <Legend
                                    verticalAlign="middle"
                                    align="right"
                                    layout="vertical"
                                    iconSize={8}
                                    wrapperStyle={{ fontSize: '10px' }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-slate-300 dark:text-slate-600 text-xs">
                            {orderStats.total === 0 ? '데이터 없음' : <Loader2 className="animate-spin" size={20} />}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default React.memo(OrderStatsDashboard);
