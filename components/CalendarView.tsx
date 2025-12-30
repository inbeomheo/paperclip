
import React, { useMemo, useState } from 'react';
import { Transaction, TransactionType } from '../types';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, X, Plus } from 'lucide-react';

interface CalendarViewProps {
  transactions: Transaction[];
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
  onClose: () => void;
  onAddTransaction?: (date: string) => void;
}

const CalendarView: React.FC<CalendarViewProps> = ({ transactions, selectedDate, onSelectDate, onClose, onAddTransaction }) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  // Helper to normalize date string YYYY-MM-DD (Local Time)
  const toDateKey = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Group transactions by date
  const dailyStats = useMemo(() => {
    const stats: Record<string, { inbound: number; outbound: number; others: number }> = {};
    
    transactions.forEach(tx => {
      // Use local date for grouping
      const txDate = new Date(tx.date);
      const dateKey = toDateKey(txDate);
      
      if (!stats[dateKey]) {
        stats[dateKey] = { inbound: 0, outbound: 0, others: 0 };
      }

      if (tx.type === TransactionType.INBOUND) {
        stats[dateKey].inbound += 1;
      } else if (tx.type === TransactionType.OUTBOUND) {
        stats[dateKey].outbound += 1;
      } else {
        stats[dateKey].others += 1;
      }
    });
    return stats;
  }, [transactions]);

  // Calendar Generation Logic
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 = Sun

  const days = [];
  // Padding for previous month
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(null);
  }
  // Current month days
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(new Date(year, month, i));
  }

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleDateClick = (date: Date) => {
    const key = toDateKey(date);
    if (selectedDate === key) {
      onSelectDate(null); // Toggle off
    } else {
      onSelectDate(key);
    }
  };

  const handleAddClick = (e: React.MouseEvent, date: Date) => {
      e.stopPropagation();
      if (onAddTransaction) {
          onAddTransaction(toDateKey(date));
      }
  };

  const weekDays = ['일', '월', '화', '수', '목', '금', '토'];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-slide-up mb-4">
      {/* Header */}
      <div className="p-4 flex items-center justify-between bg-slate-50 border-b border-slate-100">
        <div className="flex items-center gap-4">
          <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
            <CalendarIcon size={20} className="text-slate-500" />
            {year}년 {month + 1}월
          </h3>
          <div className="flex bg-white rounded-lg border border-slate-200 p-0.5">
            <button onClick={handlePrevMonth} className="p-1 hover:bg-slate-100 rounded-md transition-colors"><ChevronLeft size={18} /></button>
            <button onClick={handleNextMonth} className="p-1 hover:bg-slate-100 rounded-md transition-colors"><ChevronRight size={18} /></button>
          </div>
        </div>
        <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
          <X size={20} />
        </button>
      </div>

      {/* Grid */}
      <div className="p-4">
        <div className="grid grid-cols-7 mb-2">
          {weekDays.map((d, i) => (
            <div key={d} className={`text-center text-xs font-bold py-1 ${i === 0 ? 'text-red-500' : i === 6 ? 'text-blue-500' : 'text-slate-400'}`}>
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 md:gap-2">
          {days.map((date, idx) => {
            if (!date) return <div key={`empty-${idx}`} className="aspect-square"></div>;
            
            const dateKey = toDateKey(date);
            const stat = dailyStats[dateKey];
            const isSelected = selectedDate === dateKey;
            const isToday = dateKey === toDateKey(new Date());

            return (
              <div
                key={dateKey}
                onClick={() => handleDateClick(date)}
                className={`aspect-square rounded-xl flex flex-col justify-start pt-1 relative transition-all border cursor-pointer group ${
                  isSelected 
                    ? 'bg-slate-800 text-white border-slate-800 shadow-md z-10' 
                    : isToday
                      ? 'bg-blue-50/50 text-blue-700 border-blue-200'
                      : 'bg-white text-slate-700 border-transparent hover:bg-slate-50 hover:border-slate-200'
                }`}
              >
                <div className="flex justify-between items-start px-2 w-full">
                    <span className={`text-sm font-bold ${!isSelected && (date.getDay() === 0 ? 'text-red-500' : date.getDay() === 6 ? 'text-blue-500' : '')}`}>
                        {date.getDate()}
                    </span>
                    {/* Add Button - Visible on Hover or when selected */}
                    {onAddTransaction && (
                        <button 
                            onClick={(e) => handleAddClick(e, date)}
                            className={`p-0.5 rounded hover:bg-black/20 transition-colors ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} md:opacity-0 md:group-hover:opacity-100`}
                            title="이 날짜에 작업 등록"
                        >
                            <Plus size={14} />
                        </button>
                    )}
                </div>
                
                {/* Desktop Badges */}
                <div className="hidden md:flex flex-col gap-1 mt-1 px-1 w-full overflow-hidden">
                  {stat?.inbound > 0 && (
                    <div className="text-[9px] bg-blue-100 text-blue-700 px-1 rounded font-bold truncate border border-blue-200" title={`입고 ${stat.inbound}건`}>
                        입고 {stat.inbound}
                    </div>
                  )}
                  {stat?.outbound > 0 && (
                    <div className="text-[9px] bg-red-100 text-red-700 px-1 rounded font-bold truncate border border-red-200" title={`출고 ${stat.outbound}건`}>
                        출고 {stat.outbound}
                    </div>
                  )}
                  {stat?.others > 0 && (
                    <div className="text-[9px] bg-slate-100 text-slate-600 px-1 rounded font-bold truncate border border-slate-200">
                        기타 {stat.others}
                    </div>
                  )}
                </div>

                {/* Mobile Dots */}
                <div className="md:hidden flex gap-1 mt-1 flex-wrap justify-center px-1">
                  {stat?.inbound > 0 && (
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                  )}
                  {stat?.outbound > 0 && (
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
                  )}
                  {stat?.others > 0 && (
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      {/* Legend */}
      <div className="bg-slate-50 px-4 py-2 border-t border-slate-100 flex gap-4 text-xs text-slate-500 justify-end">
        <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-blue-500"></div>입고</div>
        <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-red-500"></div>출고</div>
        <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-slate-300"></div>기타</div>
      </div>
    </div>
  );
};

export default CalendarView;
