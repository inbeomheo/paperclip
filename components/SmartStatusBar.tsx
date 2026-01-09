import React, { memo } from 'react';

interface SmartStatusBarProps {
    current: number;
    max: number;
    min: number;
    stats: {
        pendingOrder?: number;
        totalOut?: number;
    };
    unit: string;
}

/**
 * SmartStatusBar - 재고 현황을 시각적으로 표시하는 3-세그먼트 바
 * React.memo로 감싸서 props가 변경될 때만 리렌더링
 */
const SmartStatusBar: React.FC<SmartStatusBarProps> = memo(({
    current,
    max,
    min,
    stats,
    unit
}) => {
    const pending = stats.pendingOrder || 0;
    const usage = stats.totalOut || 0; // "Used"

    const safeCurrent = Math.max(0, current); // Visual clamping to prevent negative width
    const totalVolume = usage + safeCurrent + pending;
    const denominator = max > 0 ? Math.max(max, totalVolume) : (totalVolume || 1);

    const usedPct = (usage / denominator) * 100;
    const currentPct = (safeCurrent / denominator) * 100;
    const pendingPct = (pending / denominator) * 100;

    return (
        <div className="w-full flex flex-col gap-0.5 mt-1">
            <div className="relative w-full h-5 bg-slate-100 dark:bg-slate-700 rounded-md overflow-hidden flex shadow-inner border border-slate-300 dark:border-slate-600">
                {usage > 0 && (
                    <div
                        style={{ width: `${usedPct}%` }}
                        className="bg-orange-400 flex items-center justify-center border-r border-white/20 h-full transition-all duration-500 shrink-0"
                        title={`사용(Used): ${usage.toLocaleString()}`}
                    >
                        <span className="text-[10px] text-white font-bold truncate px-0.5 drop-shadow-sm">{usage}</span>
                    </div>
                )}
                {current > 0 ? (
                    <div
                        style={{ width: `${currentPct}%` }}
                        className="bg-emerald-500 flex items-center justify-center border-r border-white/20 h-full transition-all duration-500 shrink-0"
                        title={`재고(Current): ${current.toLocaleString()}`}
                    >
                        <span className="text-[10px] text-white font-bold truncate px-0.5 drop-shadow-sm">{current}</span>
                    </div>
                ) : current < 0 ? (
                    <div
                        className="flex-1 bg-red-100 dark:bg-red-900/50 flex items-center justify-center text-[10px] text-red-600 dark:text-red-400 font-bold"
                        title={`재고 오류: ${current}`}
                    >
                        !
                    </div>
                ) : null}
                {pending > 0 && (
                    <div
                        style={{ width: `${pendingPct}%` }}
                        className="bg-blue-500 flex items-center justify-center h-full transition-all duration-500 shrink-0"
                        title={`입고대기(Pending): ${pending.toLocaleString()}`}
                    >
                        <span className="text-[10px] text-white font-bold truncate px-0.5 drop-shadow-sm">{pending}</span>
                    </div>
                )}
                {totalVolume === 0 && current >= 0 && (
                    <div className="w-full flex items-center justify-center text-[10px] text-slate-400 dark:text-slate-500 h-full font-medium">
                        0
                    </div>
                )}
            </div>
            <div className="flex justify-end items-center text-[10px] text-slate-400 dark:text-slate-500 px-0.5 gap-1">
                {current < 0 && (
                    <span className="text-red-500 dark:text-red-400 font-bold">
                        수량 오류 ({current})
                    </span>
                )}
                {max > 0 && (
                    <span className={`${(totalVolume / max) > 1 ? 'text-red-500 dark:text-red-400 font-bold' : ''}`}>
                        Max: {max.toLocaleString()}{unit}
                    </span>
                )}
            </div>
        </div>
    );
}, (prevProps, nextProps) => {
    // Custom comparison for better performance
    return (
        prevProps.current === nextProps.current &&
        prevProps.max === nextProps.max &&
        prevProps.min === nextProps.min &&
        prevProps.unit === nextProps.unit &&
        prevProps.stats.pendingOrder === nextProps.stats.pendingOrder &&
        prevProps.stats.totalOut === nextProps.stats.totalOut
    );
});

SmartStatusBar.displayName = 'SmartStatusBar';

export default SmartStatusBar;
