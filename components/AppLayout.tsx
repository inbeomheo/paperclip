
import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard, Package, ShoppingCart, History, Users,
  Plus, Trash2, Cloud, BookOpen, ChevronUp, FileText, Sparkles, Key, X, Eye, EyeOff, Save, BarChart3, Rocket, Smartphone, Monitor
} from 'lucide-react';
import { Transaction, TransactionType } from '../types';
import { useEscapeKey } from '../hooks/useEscapeKey';

// Mobile Redirect Modal Component
const MobileRedirectModal = ({ isOpen, onClose, onRedirect }: { isOpen: boolean; onClose: () => void; onRedirect: () => void }) => {
  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-70 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-sm shadow-2xl animate-scale-in overflow-hidden">
        <div className="p-6 text-center">
          <div className="w-16 h-16 bg-brand-100 dark:bg-brand-900/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Smartphone className="text-brand-500" size={32} />
          </div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-2">
            모바일 버전 사용하기
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            모바일 기기에서는 <span className="font-medium text-brand-500">간편 조회 모드</span>를 사용해보세요.
            빠른 재고 확인과 QR 스캔이 가능합니다.
          </p>

          <div className="space-y-3">
            <button
              onClick={onRedirect}
              className="w-full py-3 bg-brand-500 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-brand-600 transition-colors"
            >
              <Smartphone size={18} />
              모바일 버전으로 이동
            </button>
            <button
              onClick={onClose}
              className="w-full py-3 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
            >
              <Monitor size={18} />
              PC 버전 계속 사용
            </button>
          </div>

          <p className="text-xs text-slate-400 mt-4">
            이 선택은 기억됩니다. 언제든 /m으로 직접 접속 가능합니다.
          </p>
        </div>
      </div>
    </div>
  );
};

interface AppLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: 'dashboard' | 'inventory' | 'orders' | 'history' | 'suppliers' | 'documents' | 'manual' | 'quantity' | 'updates') => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (isOpen: boolean) => void;
  onOpenNewTransaction: () => void;
  onOpenTrash: () => void;
  onOpenCloud: () => void;
  onOpenGuide: () => void;
  isCloudConnected: boolean;
  transactions: Transaction[];
}

const NavItem = ({ 
  icon, 
  label, 
  active, 
  onClick, 
  badge, 
  collapsed 
}: { 
  icon: React.ReactNode; 
  label: string; 
  active: boolean; 
  onClick: () => void; 
  badge?: number; 
  collapsed?: boolean;
}) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-200 group relative select-none ${
      active 
        ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/30' 
        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
    } ${collapsed ? 'justify-center' : ''}`}
    title={collapsed ? label : undefined}
  >
    <div className={`${active ? 'text-white' : 'text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors'}`}>
      {icon}
    </div>
    {!collapsed && <span className={`text-[15px] ${active ? 'font-bold' : 'font-medium'}`}>{label}</span>}
    {badge ? (
      <span className={`absolute ${collapsed ? 'top-2 right-2 w-2 h-2 p-0' : 'right-3 py-0.5 px-2'} bg-red-500 text-white text-[11px] font-bold rounded-full flex items-center justify-center shadow-sm`}>
        {!collapsed && (badge > 99 ? '99+' : badge)}
      </span>
    ) : null}
  </button>
);

const ApiKeyModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
    const [apiKey, setApiKey] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    // ESC 키로 모달 닫기
    useEscapeKey(isOpen, onClose);

    useEffect(() => {
        if (isOpen) {
            const savedKey = localStorage.getItem('gemini_api_key') || '';
            setApiKey(savedKey);
        }
    }, [isOpen]);

    const handleSave = () => {
        localStorage.setItem('gemini_api_key', apiKey.trim());
        alert('API 키가 저장되었습니다.');
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 z-70 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
            <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-md shadow-2xl animate-scale-in overflow-hidden">
                <div className="p-5 border-b border-slate-200/60 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900">
                    <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                        <Sparkles size={20} className="text-blue-600 dark:text-blue-400" />
                        AI 분석 설정
                    </h2>
                    <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors text-slate-500">
                        <X size={20} />
                    </button>
                </div>
                <div className="p-6 space-y-4">
                    <div className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-xl text-xs text-blue-800 dark:text-blue-200 leading-relaxed border border-blue-100 dark:border-blue-800">
                        성적서 자동 분석 기능을 사용하려면 <strong>Google Gemini API Key</strong>가 필요합니다.<br/>
                        <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="underline font-bold hover:text-blue-600">Google AI Studio</a>에서 키를 발급받아 입력해주세요.
                        <br/>(키는 브라우저에만 저장됩니다)
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Gemini API Key</label>
                        <div className="relative">
                            <Key className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
                            <input
                                type={showPassword ? "text" : "password"}
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                                className="w-full pl-10 pr-10 py-2.5 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-mono bg-white dark:bg-slate-700 dark:text-white"
                                placeholder="AIzaSy..."
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1"
                            >
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                    </div>
                    <button
                        onClick={handleSave}
                        className="w-full bg-slate-800 dark:bg-brand-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-900 dark:hover:bg-brand-700 transition-colors shadow-md"
                    >
                        <Save size={18} /> 저장하기
                    </button>
                </div>
            </div>
        </div>
    );
};

const AppLayout: React.FC<AppLayoutProps> = ({
  children,
  activeTab,
  setActiveTab,
  isSidebarOpen,
  setIsSidebarOpen,
  onOpenNewTransaction,
  onOpenTrash,
  onOpenCloud,
  onOpenGuide,
  isCloudConnected,
  transactions
}) => {
  const pendingOrdersCount = transactions.filter(t => t.type === TransactionType.ORDER && (t.status === 'PENDING' || t.status === 'PARTIAL' || !t.status)).length;

  // Scroll to Top Logic
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [isMobileModalOpen, setIsMobileModalOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  // Mobile device detection and redirect prompt
  useEffect(() => {
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || window.innerWidth < 768;
    const hasSeenPrompt = localStorage.getItem('mobileRedirectChoice');

    if (isMobile && !hasSeenPrompt) {
      setIsMobileModalOpen(true);
    }
  }, []);

  const handleMobileRedirect = () => {
    localStorage.setItem('mobileRedirectChoice', 'mobile');
    window.location.href = '/m';
  };

  const handleStayDesktop = () => {
    localStorage.setItem('mobileRedirectChoice', 'desktop');
    setIsMobileModalOpen(false);
  };

  const getScrollContainer = () => mainRef.current?.querySelector('.overflow-y-auto') as HTMLElement | null;

  useEffect(() => {
    const handleScroll = () => {
      const el = getScrollContainer();
      if (el) {
        setShowScrollTop(el.scrollTop > 300);
      }
    };

    // Use MutationObserver to attach scroll listener after content renders
    const attachListener = () => {
      const el = getScrollContainer();
      if (el) {
        el.addEventListener('scroll', handleScroll);
        return () => el.removeEventListener('scroll', handleScroll);
      }
      return undefined;
    };

    let cleanup = attachListener();

    // Re-attach when children change (tab switch)
    const observer = new MutationObserver(() => {
      cleanup?.();
      cleanup = attachListener();
    });
    if (mainRef.current) observer.observe(mainRef.current, { childList: true, subtree: true });

    return () => {
      cleanup?.();
      observer.disconnect();
    };
  }, []);

  const scrollToTop = () => {
    getScrollContainer()?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-sans overflow-hidden transition-colors duration-300 selection:bg-brand-500/30 selection:text-slate-900 dark:selection:bg-brand-500/50 dark:selection:text-white">
      {/* Mobile Redirect Modal */}
      <MobileRedirectModal
        isOpen={isMobileModalOpen}
        onClose={handleStayDesktop}
        onRedirect={handleMobileRedirect}
      />

      {/* Sidebar (Desktop) - Apple Style Glassmorphism */}
      <aside className={`hidden md:flex flex-col flex-shrink-0 transition-all duration-300 z-50 relative
        bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl backdrop-saturate-[180%] border-r border-slate-200/50 dark:border-slate-700/50
        ${isSidebarOpen ? 'w-[280px]' : 'w-[88px]'}`}>
        
        {/* Top highlight gradient */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/30 dark:via-white/10 to-transparent"></div>

        <div className="h-16 flex items-center justify-between px-6 mb-2">
          <div
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className={`font-bold text-xl tracking-tight flex items-center gap-3 cursor-pointer select-none text-slate-900 dark:text-white ${!isSidebarOpen && 'justify-center w-full'}`}
            title={isSidebarOpen ? "메뉴 최소화" : "메뉴 확장"}
          >
            <div className={`w-9 h-9 bg-gradient-to-br from-brand-400 to-brand-600 rounded-xl flex items-center justify-center text-white shrink-0 shadow-glow transition-transform duration-300 ${!isSidebarOpen ? 'scale-110' : ''}`}>
              <span className="font-heavy text-lg">P</span>
            </div>
            {isSidebarOpen && <span className="animate-fade-in font-display">PipeMaster</span>}
          </div>
        </div>

        <nav className="flex-1 px-4 py-2 space-y-1.5 overflow-y-auto custom-scrollbar">
          <NavItem icon={<LayoutDashboard size={22}/>} label="대시보드" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} collapsed={!isSidebarOpen} />
          <NavItem icon={<Package size={22}/>} label="자재 현황" active={activeTab === 'inventory'} onClick={() => setActiveTab('inventory')} collapsed={!isSidebarOpen} />
          <NavItem icon={<ShoppingCart size={22}/>} label="발주 관리" active={activeTab === 'orders'} onClick={() => setActiveTab('orders')} badge={pendingOrdersCount} collapsed={!isSidebarOpen} />
          <NavItem icon={<BarChart3 size={22}/>} label="물량 현황" active={activeTab === 'quantity'} onClick={() => setActiveTab('quantity')} collapsed={!isSidebarOpen} />
          <NavItem icon={<History size={22}/>} label="입출고 이력" active={activeTab === 'history'} onClick={() => setActiveTab('history')} collapsed={!isSidebarOpen} />
          <NavItem icon={<FileText size={22}/>} label="성적서 관리" active={activeTab === 'documents'} onClick={() => setActiveTab('documents')} collapsed={!isSidebarOpen} />
          <NavItem icon={<Users size={22}/>} label="거래처 관리" active={activeTab === 'suppliers'} onClick={() => setActiveTab('suppliers')} collapsed={!isSidebarOpen} />
          <div className="pt-4 pb-2">
            <div className={`h-px bg-slate-200 dark:bg-white/10 mx-2 mb-4 ${!isSidebarOpen && 'mx-0'}`} />
          </div>
          <NavItem icon={<BookOpen size={22}/>} label="사용 매뉴얼" active={activeTab === 'manual'} onClick={() => setActiveTab('manual')} collapsed={!isSidebarOpen} />
          <NavItem icon={<Rocket size={22}/>} label="업데이트 내역" active={activeTab === 'updates'} onClick={() => setActiveTab('updates')} collapsed={!isSidebarOpen} />
        </nav>

        <div className="p-4 border-t border-slate-200/50 dark:border-slate-700/50 space-y-2 bg-slate-50/50 dark:bg-transparent backdrop-blur-sm">
            <button onClick={onOpenNewTransaction} className={`w-full flex items-center gap-3 p-3.5 rounded-xl transition-all shadow-md hover:shadow-lg active:scale-95 ${isSidebarOpen ? 'bg-gradient-to-r from-brand-500 to-brand-600 text-white' : 'justify-center bg-brand-500 text-white'}`} title="새 작업 등록">
                <Plus size={22} strokeWidth={2.5} />
                {isSidebarOpen && <span className="font-bold text-[15px]">새 작업 등록</span>}
            </button>
            
            <button onClick={() => setIsApiKeyModalOpen(true)} className={`w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 transition-colors text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-white ${!isSidebarOpen && 'justify-center'}`} title="AI 설정">
                <Sparkles size={20} />
                {isSidebarOpen && <span className="font-medium text-sm">AI 설정</span>}
            </button>

            <div className="flex gap-2">
              <button onClick={onOpenCloud} className={`flex-1 flex items-center gap-2 p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 transition-colors ${isCloudConnected ? 'text-green-500 dark:text-green-400' : 'text-slate-500 dark:text-slate-400'} ${!isSidebarOpen && 'justify-center'}`} title="클라우드 설정">
                  <Cloud size={20} />
                  {isSidebarOpen && <div className="flex flex-col items-start leading-none"><span className="font-medium text-sm">{isCloudConnected ? '연결됨' : '끔'}</span></div>}
              </button>

              <button onClick={onOpenTrash} className={`flex-1 flex items-center gap-2 p-3 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-slate-500 hover:text-red-500 ${!isSidebarOpen && 'justify-center'}`} title="휴지통">
                  <Trash2 size={20} />
                  {isSidebarOpen && <span className="font-medium text-sm">휴지통</span>}
              </button>
            </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-50 dark:bg-slate-900 overflow-hidden relative">
        {/* Mobile Header - Apple Style */}
        <header className="md:hidden h-14 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border-b border-slate-200/50 dark:border-slate-700/50 flex items-center justify-between px-4 z-20 shrink-0 sticky top-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-brand-500 to-brand-600 rounded-lg flex items-center justify-center font-bold text-white shadow-sm">P</div>
            <span className="font-bold text-lg text-slate-900 dark:text-white tracking-tight">PipeMaster</span>
          </div>
          <div className="flex items-center gap-1">
             <button onClick={() => setIsApiKeyModalOpen(true)} className="p-2 text-slate-300 hover:text-blue-400" title="AI 설정">
                <Sparkles size={20} />
             </button>
             <button 
                onClick={onOpenCloud} 
                className={`p-2 transition-colors border rounded-full ${isCloudConnected ? 'text-green-500 border-green-200 bg-green-50 dark:bg-green-900/30 dark:border-green-800' : 'text-slate-400 border-transparent hover:bg-slate-100 dark:hover:bg-white/10'}`}
                title="클라우드 설정"
             >
                <Cloud size={20} fill={isCloudConnected ? "currentColor" : "none"} />
             </button>
             <button onClick={onOpenGuide} className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white" title="사용 매뉴얼"><BookOpen size={20} /></button>
          </div>
        </header>

        {/* Content Body */}
        <main ref={mainRef} className="flex-1 flex flex-col overflow-hidden relative">
           {children}

           {/* Scroll To Top Button */}
           <button 
             onClick={scrollToTop}
             className={`fixed bottom-20 right-6 md:bottom-10 md:right-10 p-3 bg-slate-800 text-white rounded-full shadow-float hover:bg-slate-700 hover:scale-110 transition-all duration-300 z-40 border border-slate-700 ${showScrollTop ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'}`}
             aria-label="맨 위로 스크롤"
           >
             <ChevronUp size={24} />
           </button>
        </main>

        {/* Mobile Bottom Navigation - Apple Style */}
        <nav className="md:hidden bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl backdrop-saturate-[180%] border-t border-slate-200/50 dark:border-slate-700/50 pb-safe fixed bottom-0 left-0 right-0 z-30 flex justify-around items-center h-16 shadow-[0_-4px_20px_-4px_rgba(0,0,0,0.05)]">
            <button onClick={() => setActiveTab('dashboard')} className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === 'dashboard' ? 'text-brand-600' : 'text-slate-400'}`}>
                <LayoutDashboard size={20} strokeWidth={activeTab === 'dashboard' ? 2.5 : 2} />
                <span className="text-[10px] font-medium">홈</span>
            </button>
            <button onClick={() => setActiveTab('inventory')} className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === 'inventory' ? 'text-brand-600' : 'text-slate-400'}`}>
                <Package size={20} strokeWidth={activeTab === 'inventory' ? 2.5 : 2} />
                <span className="text-[10px] font-medium">자재</span>
            </button>
            <div className="relative -top-5">
                <button
                    onClick={onOpenNewTransaction}
                    className="w-14 h-14 bg-brand-600 rounded-full flex items-center justify-center text-white shadow-lg shadow-brand-600/40 hover:scale-105 active:scale-95 transition-transform border-4 border-slate-200/60 dark:border-slate-800"
                >
                    <Plus size={28} />
                </button>
            </div>
            <button onClick={() => setActiveTab('documents')} className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === 'documents' ? 'text-brand-600' : 'text-slate-400'}`}>
                <FileText size={20} strokeWidth={activeTab === 'documents' ? 2.5 : 2} />
                <span className="text-[10px] font-medium">성적서</span>
            </button>
            <button onClick={() => setActiveTab('history')} className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === 'history' ? 'text-brand-600' : 'text-slate-400'}`}>
                <History size={20} strokeWidth={activeTab === 'history' ? 2.5 : 2} />
                <span className="text-[10px] font-medium">이력</span>
            </button>
        </nav>
      </div>

      <ApiKeyModal isOpen={isApiKeyModalOpen} onClose={() => setIsApiKeyModalOpen(false)} />
    </div>
  );
};

export default AppLayout;
