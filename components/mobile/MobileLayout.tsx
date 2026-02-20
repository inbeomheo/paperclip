import React from 'react';
import { Home, Package, ArrowLeftRight, History, ShoppingCart } from 'lucide-react';

export type MobileTab = 'home' | 'inventory' | 'scan' | 'history' | 'orders';

interface MobileLayoutProps {
  children: React.ReactNode;
  activeTab: MobileTab;
  onTabChange: (tab: MobileTab) => void;
  pendingOrdersCount?: number;
}

const MobileLayout: React.FC<MobileLayoutProps> = ({
  children,
  activeTab,
  onTabChange,
  pendingOrdersCount = 0
}) => {
  const tabs = [
    { id: 'home' as MobileTab, icon: Home, label: '홈' },
    { id: 'inventory' as MobileTab, icon: Package, label: '재고' },
    { id: 'scan' as MobileTab, icon: ArrowLeftRight, label: '입출고' },
    { id: 'history' as MobileTab, icon: History, label: '이력' },
    { id: 'orders' as MobileTab, icon: ShoppingCart, label: '발주', badge: pendingOrdersCount },
  ];

  return (
    <div className="flex flex-col h-screen bg-slate-50 dark:bg-[#0a0a0a]">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white dark:bg-white/[0.04] border-b border-slate-200 dark:border-white/[0.3] px-4 py-3 safe-area-top">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center text-white font-bold shadow-md">
              P
            </div>
            <span className="font-bold text-slate-800 dark:text-white text-lg">PipeMaster</span>
          </div>
          <span className="text-xs text-slate-400 bg-slate-100 dark:bg-white/[0.06] px-2 py-1 rounded-full">
            조회 모드
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-20 scroll-container">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-white/[0.04] border-t border-slate-200 dark:border-white/[0.3] safe-area-bottom z-50">
        <div className="flex justify-around items-center h-16">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const isScan = tab.id === 'scan';

            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`relative flex flex-col items-center justify-center flex-1 h-full transition-all ${
                  isScan ? 'relative -mt-4' : ''
                }`}
              >
                {isScan ? (
                  // Special Scan Button
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all ${
                    isActive
                      ? 'bg-brand-500 text-white scale-110'
                      : 'bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400'
                  }`}>
                    <Icon size={24} />
                  </div>
                ) : (
                  <>
                    <div className={`relative ${isActive ? 'text-brand-500' : 'text-slate-400'}`}>
                      <Icon size={22} />
                      {tab.badge && tab.badge > 0 && (
                        <span className="absolute -top-1 -right-2 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                          {tab.badge > 9 ? '9+' : tab.badge}
                        </span>
                      )}
                    </div>
                    <span className={`text-[10px] mt-1 font-medium ${
                      isActive ? 'text-brand-500' : 'text-slate-400'
                    }`}>
                      {tab.label}
                    </span>
                  </>
                )}

                {/* Active Indicator */}
                {isActive && !isScan && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-brand-500 rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default MobileLayout;
