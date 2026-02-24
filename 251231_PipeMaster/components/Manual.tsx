
import React, { useState } from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  History,
  PlusCircle,
  Settings,
  Smartphone,
  CheckCircle,
  BarChart2,
  BarChart3,
  QrCode,
  FileText,
  ArrowDown,
  Camera,
  Activity,
  Sparkles,
  Cloud,
  Database,
  Users,
  AlertTriangle,
  Sun,
  Moon,
  Monitor,
  Download,
  Upload,
  Keyboard,
  HardDrive,
  RefreshCw,
  Search,
  Filter,
  Trash2,
  Shield,
  Zap,
  Globe,
  ChevronRight,
  BookOpen,
  Target,
  TrendingUp,
  Clock,
  Calculator,
  HelpCircle,
  Wrench,
  Eye,
  Edit3,
  ArrowRight,
  List,
  Grid,
  Bell,
  Wifi,
  WifiOff,
  Info,
  X,
  Plus,
  Minus,
  RotateCcw,
  Save,
  Printer,
  Share2,
  Clipboard,
  CheckSquare,
  Square,
  ArrowUpDown,
  ExternalLink,
  Layers
} from 'lucide-react';

const SectionContainer = ({ id, title, icon: Icon, children }: { id: string, title: string, icon: any, children?: React.ReactNode }) => (
  <section id={id} className="py-8 md:py-12 border-b border-slate-300 dark:border-slate-700 last:border-0">
    <div className="flex items-center justify-center md:justify-start gap-4 mb-6">
      <div className="p-3 bg-brand-100 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 rounded-xl shadow-sm transform hover:scale-105 transition-transform duration-300">
        {Icon && <Icon className="w-6 h-6 md:w-8 md:h-8" />}
      </div>
      <h2 className="text-xl md:text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">{title}</h2>
    </div>
    <div className="space-y-6 animate-slide-up">
      {children}
    </div>
  </section>
);

const SubSection = ({ title, children, highlight = false }: { title: string, children?: React.ReactNode, highlight?: boolean }) => (
  <div className={`rounded-2xl shadow-sm border overflow-hidden hover:shadow-md transition-all duration-300 group ${highlight ? 'bg-blue-50/50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800/50' : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700'}`}>
    <div className={`px-5 md:px-6 py-3 border-b font-bold text-base md:text-lg flex items-center gap-3 ${highlight ? 'bg-blue-100/50 dark:bg-blue-900/30 text-blue-900 dark:text-blue-300 border-blue-200 dark:border-blue-800/50' : 'bg-slate-50/50 dark:bg-slate-700/50 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-700'}`}>
      <div className={`w-2 h-2 rounded-full ring-2 transition-all ${highlight ? 'bg-blue-500 ring-blue-100 dark:ring-blue-800' : 'bg-brand-500 ring-brand-100 dark:ring-brand-800 group-hover:ring-brand-200'}`}></div>
      {title}
    </div>
    <div className="p-5 md:p-6 text-slate-600 dark:text-slate-300 leading-relaxed space-y-4 text-sm md:text-base">
      {children}
    </div>
  </div>
);

const FeatureCard = ({ title, desc, icon: Icon }: { title: string, desc: string, icon?: any }) => (
  <div className="flex flex-col p-5 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-300 dark:border-slate-600 hover:bg-white dark:hover:bg-slate-700 hover:border-brand-300 dark:hover:border-brand-600 hover:shadow-md transition-all group h-full">
    <div className="flex items-center gap-3 mb-2">
        {Icon && <div className="p-2 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 group-hover:text-brand-600 dark:group-hover:text-brand-400 group-hover:bg-brand-50 dark:group-hover:bg-brand-900/30 transition-colors"><Icon size={18} /></div>}
        <h4 className="font-bold text-slate-900 dark:text-slate-100 text-base group-hover:text-brand-700 dark:group-hover:text-brand-400 transition-colors">{title}</h4>
    </div>
    <p className="text-slate-600 dark:text-slate-300 text-xs md:text-sm leading-relaxed">{desc}</p>
  </div>
);

const StepGuide = ({ steps }: { steps: { title: string, desc: string, tip?: string }[] }) => (
  <div className="space-y-3">
    {steps.map((step, i) => (
      <div key={i} className="flex gap-4 p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200 dark:border-slate-600">
        <div className="shrink-0 w-8 h-8 bg-brand-500 text-white rounded-full flex items-center justify-center font-bold text-sm shadow-sm">
          {i + 1}
        </div>
        <div className="flex-1">
          <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm mb-1">{step.title}</h4>
          <p className="text-xs text-slate-600 dark:text-slate-300">{step.desc}</p>
          {step.tip && (
            <div className="mt-2 flex items-start gap-2 text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 p-2 rounded-lg">
              <Info size={14} className="shrink-0 mt-0.5" />
              <span>{step.tip}</span>
            </div>
          )}
        </div>
      </div>
    ))}
  </div>
);

const KeyboardShortcut = ({ keys, desc }: { keys: string[], desc: string }) => (
  <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-slate-700 last:border-0">
    <span className="text-sm text-slate-600 dark:text-slate-300">{desc}</span>
    <div className="flex gap-1">
      {keys.map((key, i) => (
        <kbd key={i} className="px-2 py-1 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded text-xs font-mono font-bold text-slate-700 dark:text-slate-300 shadow-sm">
          {key}
        </kbd>
      ))}
    </div>
  </div>
);

const FAQItem = ({ q, a }: { q: string, a: string }) => (
  <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200 dark:border-slate-600">
    <div className="flex items-start gap-3 mb-2">
      <div className="shrink-0 p-1.5 bg-amber-100 dark:bg-amber-900/30 rounded-lg text-amber-600 dark:text-amber-400">
        <HelpCircle size={14} />
      </div>
      <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">{q}</h4>
    </div>
    <p className="text-xs text-slate-600 dark:text-slate-300 ml-9 leading-relaxed">{a}</p>
  </div>
);

const NavItem = ({ icon: Icon, label, active, onClick }: { icon: any, label: string, active?: boolean, onClick?: () => void }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${active ? 'bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
  >
    <Icon size={16} />
    <span className="hidden md:inline">{label}</span>
  </button>
);

const TipBox = ({ children, type = 'info' }: { children: React.ReactNode, type?: 'info' | 'warning' | 'success' }) => {
  const styles = {
    info: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300',
    warning: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300',
    success: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-300'
  };
  const icons = {
    info: <Info size={16} />,
    warning: <AlertTriangle size={16} />,
    success: <CheckCircle size={16} />
  };
  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl border text-sm ${styles[type]}`}>
      <span className="shrink-0 mt-0.5">{icons[type]}</span>
      <div>{children}</div>
    </div>
  );
};

const Manual: React.FC = () => {
  const [activeSection, setActiveSection] = useState('intro');

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-full bg-slate-100 dark:bg-slate-900 font-sans text-slate-800 dark:text-slate-100 pb-10 transition-colors duration-300">

      {/* Top Bar for Branding */}
      <div className="h-1 bg-gradient-to-r from-brand-400 via-brand-500 to-brand-600 w-full sticky top-0 z-10"></div>

      <div className="max-w-4xl mx-auto bg-white dark:bg-slate-800 min-h-screen shadow-xl border-x border-slate-300 dark:border-slate-700">

        {/* Header / Hero Area */}
        <header className="bg-gradient-to-b from-brand-50/50 dark:from-brand-900/20 to-white dark:to-slate-800 pt-12 pb-8 px-6 md:px-12 text-center relative overflow-hidden">
          {/* Decor */}
          <div className="absolute top-[-10%] left-[-10%] w-[30%] h-[30%] bg-brand-100/20 dark:bg-brand-500/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] bg-blue-100/20 dark:bg-blue-500/10 rounded-full blur-3xl"></div>

          <div className="relative z-10 animate-fade-in">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-slate-700 shadow-sm text-brand-700 dark:text-brand-400 text-[10px] font-bold mb-4 border border-brand-200 dark:border-brand-700">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse"></span>
              PipeMaster v2.0 Complete User Guide
            </div>

            <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-slate-100 mb-4 leading-tight tracking-tighter">
              자재 관리의 <span className="text-brand-600 dark:text-brand-400">새로운 기준</span>
            </h1>

            <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 max-w-xl mx-auto mb-6 leading-relaxed font-medium">
              복잡한 배관/건설 자재 관리를 쉽고 스마트하게.<br/>
              재고 파악부터 AI 성적서 분석까지 한 곳에서 해결하세요.
            </p>

            <div className="flex flex-wrap justify-center gap-1.5 md:gap-2">
              {[
                { label: '실시간 재고', color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800' },
                { label: '물량 현황', color: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-400 border-cyan-200 dark:border-cyan-800' },
                { label: 'AI 분석', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800' },
                { label: '다크모드', color: 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600' },
                { label: 'PWA 지원', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800' },
              ].map((tag, i) => (
                <span key={i} className={`px-2.5 py-1 rounded-md border font-bold text-[10px] md:text-xs ${tag.color}`}>
                  {tag.label}
                </span>
              ))}
            </div>
          </div>
        </header>

        {/* Quick Navigation */}
        <div className="sticky top-1 z-20 bg-white/80 dark:bg-slate-800/80 backdrop-blur-lg border-b border-slate-200 dark:border-slate-700 px-4 py-2 overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {[
              { id: 'start', icon: Zap, label: '시작하기' },
              { id: 'dashboard', icon: LayoutDashboard, label: '대시보드' },
              { id: 'quantity', icon: BarChart3, label: '물량현황' },
              { id: 'inventory', icon: Package, label: '재고관리' },
              { id: 'process', icon: Activity, label: '프로세스' },
              { id: 'ai', icon: Sparkles, label: 'AI분석' },
              { id: 'cloud', icon: Cloud, label: '클라우드' },
              { id: 'settings', icon: Settings, label: '설정' },
              { id: 'faq', icon: HelpCircle, label: 'FAQ' },
            ].map(item => (
              <NavItem key={item.id} icon={item.icon} label={item.label} active={activeSection === item.id} onClick={() => scrollToSection(item.id)} />
            ))}
          </div>
        </div>

        <div className="px-6 md:px-12 pb-16">

          {/* 0. GETTING STARTED */}
          <SectionContainer id="start" title="시작하기 (Quick Start)" icon={Zap}>
            <TipBox type="info">
              <strong>처음 사용하시나요?</strong> 아래 단계를 따라 5분 안에 기본 설정을 완료하세요.
            </TipBox>

            <SubSection title="1단계: 앱 설치 및 접속">
              <StepGuide steps={[
                {
                  title: '웹 브라우저로 접속',
                  desc: '관리자가 공유한 URL로 접속합니다. Chrome, Safari, Edge 등 최신 브라우저를 권장합니다.',
                  tip: '주소창에 자물쇠 아이콘이 보이면 보안 연결이 완료된 것입니다.'
                },
                {
                  title: '홈 화면에 추가 (선택)',
                  desc: '모바일: 브라우저 메뉴(⋮) → "홈 화면에 추가" / PC: 주소창 오른쪽 설치 아이콘 클릭',
                  tip: '홈 화면에 추가하면 앱처럼 전체화면으로 사용할 수 있고, 오프라인에서도 기본 기능이 작동합니다.'
                },
                {
                  title: '로그인 또는 클라우드 연결',
                  desc: '좌측 사이드바 하단의 "클라우드 연결" 버튼을 클릭합니다. QR 코드 스캔 또는 수동 입력으로 연결합니다.',
                  tip: '처음이라면 관리자에게 QR 코드를 요청하세요. 스캔 한 번으로 바로 연결됩니다.'
                }
              ]} />
            </SubSection>

            <SubSection title="2단계: 기초 데이터 등록">
              <StepGuide steps={[
                {
                  title: '거래처 등록',
                  desc: '좌측 메뉴에서 "거래처 관리" 클릭 → 우측 상단 "+" 버튼 → 거래처명, 담당자, 연락처 입력 → 저장',
                  tip: '나중에 엑셀로 일괄 업로드도 가능합니다.'
                },
                {
                  title: '자재 등록',
                  desc: '"재고 관리" 메뉴 → "+" 버튼 클릭 → 품목명, 규격, 카테고리, 단위, 초기 수량 입력 → 저장',
                  tip: '규격은 "100A", "SCH40" 형식으로 입력하면 검색이 편리합니다.'
                },
                {
                  title: '계획 물량 설정 (선택)',
                  desc: '자재 상세 화면에서 "Max Stock(계획 물량)" 입력 → 물량 현황에서 진행률 확인 가능',
                  tip: '계획 물량을 설정하면 프로젝트 진행률을 자동으로 계산해줍니다.'
                }
              ]} />
            </SubSection>

            <SubSection title="3단계: 첫 번째 거래 등록">
              <StepGuide steps={[
                {
                  title: '발주 등록 (자재 주문 시)',
                  desc: '"발주/입출고" 메뉴 → "새 작업" 버튼 → 유형: "발주" 선택 → 자재와 수량 입력 → 저장',
                  tip: '발주를 등록하면 "입고 대기" 수량으로 표시됩니다. 아직 재고에는 반영되지 않습니다.'
                },
                {
                  title: '입고 처리 (물건 도착 시)',
                  desc: '발주 목록에서 해당 항목 클릭 → "입고 처리" 버튼 → 실제 도착 수량 입력 → 완료',
                  tip: '부분 입고도 가능합니다. 100개 발주 중 50개만 도착했다면 50개만 입고 처리하세요.'
                },
                {
                  title: '출고 처리 (현장 불출 시)',
                  desc: '"발주/입출고" → "새 작업" → 유형: "출고" → 자재/수량/사용처(공정) 입력 → 저장',
                  tip: '출고 시 "공정" 또는 "사용처"를 입력하면 나중에 어디에 사용되었는지 추적할 수 있습니다.'
                }
              ]} />
            </SubSection>

            <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white p-6 rounded-2xl shadow-xl">
              <h3 className="text-lg font-bold mb-2 flex items-center gap-2">
                <CheckCircle size={20} />
                축하합니다! 기본 설정이 완료되었습니다.
              </h3>
              <p className="text-sm text-green-100">
                이제 대시보드에서 재고 현황을 확인하고, 물량 현황에서 프로젝트 진행률을 모니터링할 수 있습니다.
                아래 섹션에서 각 기능에 대한 자세한 설명을 확인하세요.
              </p>
            </div>
          </SectionContainer>

          {/* 1. DASHBOARD */}
          <SectionContainer id="dashboard" title="대시보드 & 현황" icon={LayoutDashboard}>
            <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
              앱을 켜자마자 <strong>프로젝트 진행률</strong>과 <strong>위험 요소</strong>를 직관적으로 파악할 수 있습니다.
              대시보드는 여러분의 현장 상황을 한눈에 보여주는 관제탑입니다.
            </p>

            <SubSection title="대시보드 카드 설명" highlight>
              <div className="space-y-4">
                <div className="flex items-start gap-4 p-4 bg-white dark:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-600">
                  <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg text-orange-600 dark:text-orange-400">
                    <Activity size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-1">자재 투입 공정률</h4>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
                      전체 계약 물량(Max Stock의 합계) 대비 현재 현장에 투입된(출고된) 물량의 비율입니다.
                    </p>
                    <div className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 p-2 rounded-lg font-mono">
                      공정률 = (총 출고량 ÷ 총 계획량) × 100%
                    </div>
                    <div className="mt-2 text-xs text-blue-600 dark:text-blue-400">
                      <strong>예시:</strong> 파이프 계획 1000m, 출고 300m → 공정률 30%
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 bg-white dark:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-600">
                  <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg text-red-600 dark:text-red-400">
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-1">재고 부족 알림</h4>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
                      설정해둔 '최소 안전 재고(Min Stock)' 밑으로 떨어진 자재 개수입니다.
                      클릭하면 해당 자재 목록을 바로 확인할 수 있습니다.
                    </p>
                    <TipBox type="warning">
                      숫자가 0이 아니면 바로 발주를 검토하세요! 공사 지연의 원인이 됩니다.
                    </TipBox>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 bg-white dark:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-600">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
                    <ShoppingCart size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-1">입고 대기 현황</h4>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
                      발주는 했으나 아직 도착하지 않은 자재 수량입니다.
                      거래처별로 발주 현황을 추적할 수 있습니다.
                    </p>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <strong>계산:</strong> 발주 수량 - 입고 수량 = 입고 대기
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 bg-white dark:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-600">
                  <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg text-purple-600 dark:text-purple-400">
                    <BarChart2 size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-1">계약 물량 초과 경고</h4>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
                      계획된 물량(Max Stock)보다 더 많이 사용된 자재 개수입니다.
                      예산 초과의 신호일 수 있습니다.
                    </p>
                    <div className="text-xs text-red-600 dark:text-red-400">
                      <strong>주의:</strong> 초과 사용 시 추가 비용이 발생할 수 있으므로 원인 파악이 필요합니다.
                    </div>
                  </div>
                </div>
              </div>
            </SubSection>

            <SubSection title="거래처별 분석">
              <p className="text-sm mb-4">
                거래처별 <strong>발주/입고 현황</strong>과 <strong>납기 준수율</strong>을 한눈에 파악하세요.
                지연 발생 시 즉각적인 대응이 가능합니다.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg text-sm">
                  <strong className="text-slate-800 dark:text-slate-100">발주 현황:</strong>
                  <span className="text-slate-600 dark:text-slate-300 ml-2">거래처별 총 발주 금액/수량</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg text-sm">
                  <strong className="text-slate-800 dark:text-slate-100">입고 현황:</strong>
                  <span className="text-slate-600 dark:text-slate-300 ml-2">거래처별 입고 완료율</span>
                </div>
              </div>
            </SubSection>
          </SectionContainer>

          {/* 2. QUANTITY STATUS - NEW! */}
          <SectionContainer id="quantity" title="물량 현황 (NEW)" icon={BarChart3}>
            <div className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white p-6 rounded-2xl shadow-xl relative overflow-hidden mb-6">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-8 -mt-8"></div>
              <div className="relative z-10">
                <div className="inline-flex items-center gap-2 bg-white/20 px-2 py-0.5 rounded-full text-cyan-100 text-[10px] font-bold mb-3">
                  <Zap size={10} /> 신규 기능
                </div>
                <h3 className="text-xl font-bold mb-2">프로젝트 물량 한눈에 파악</h3>
                <p className="text-sm text-cyan-100 leading-relaxed">
                  자재별 <strong>계획 → 기초 → 발주 → 입고 → 사용 → 재고</strong> 흐름을
                  테이블 형태로 명확하게 확인하세요.
                </p>
              </div>
            </div>

            <SubSection title="물량 현황 테이블 컬럼 상세 설명" highlight>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b-2 border-slate-300 dark:border-slate-600">
                      <th className="text-left py-3 font-bold text-slate-700 dark:text-slate-200 w-20">컬럼</th>
                      <th className="text-left py-3 font-bold text-slate-700 dark:text-slate-200">의미</th>
                      <th className="text-left py-3 font-bold text-slate-700 dark:text-slate-200 w-32">계산 방식</th>
                    </tr>
                  </thead>
                  <tbody className="text-slate-600 dark:text-slate-300">
                    <tr className="border-b border-slate-100 dark:border-slate-700">
                      <td className="py-3 font-medium text-slate-800 dark:text-slate-100">계획</td>
                      <td className="py-3">프로젝트 전체에서 필요한 총 물량. 계약 물량과 동일합니다.</td>
                      <td className="py-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 px-2 rounded">= Max Stock</td>
                    </tr>
                    <tr className="border-b border-slate-100 dark:border-slate-700">
                      <td className="py-3 font-medium text-cyan-600 dark:text-cyan-400">기초</td>
                      <td className="py-3">
                        프로젝트 시작 시점의 재고량. 이전 프로젝트에서 넘어온 재고 또는 초기 보유량입니다.
                        <div className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                          ⚠️ 음수(-)가 표시되면 데이터 오류 가능성이 있습니다.
                        </div>
                      </td>
                      <td className="py-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 px-2 rounded">= 현재고 + 사용 - 입고</td>
                    </tr>
                    <tr className="border-b border-slate-100 dark:border-slate-700">
                      <td className="py-3 font-medium text-purple-600 dark:text-purple-400">발주</td>
                      <td className="py-3">해당 자재를 발주한 총 수량. 아직 도착하지 않은 물량도 포함됩니다.</td>
                      <td className="py-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 px-2 rounded">= Σ 발주 트랜잭션</td>
                    </tr>
                    <tr className="border-b border-slate-100 dark:border-slate-700">
                      <td className="py-3 font-medium text-blue-600 dark:text-blue-400">입고</td>
                      <td className="py-3">실제로 창고에 입고된 총 수량. 검수 완료된 물량입니다.</td>
                      <td className="py-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 px-2 rounded">= Σ 입고 트랜잭션</td>
                    </tr>
                    <tr className="border-b border-slate-100 dark:border-slate-700">
                      <td className="py-3 font-medium text-orange-600 dark:text-orange-400">사용</td>
                      <td className="py-3">현장에 불출(출고)된 총 수량. 실제로 공사에 투입된 물량입니다.</td>
                      <td className="py-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 px-2 rounded">= Σ 출고 트랜잭션</td>
                    </tr>
                    <tr className="border-b border-slate-100 dark:border-slate-700">
                      <td className="py-3 font-medium text-green-600 dark:text-green-400">재고</td>
                      <td className="py-3">현재 창고에 보유 중인 수량. 출고 가능한 물량입니다.</td>
                      <td className="py-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 px-2 rounded">= 현재 Quantity</td>
                    </tr>
                    <tr>
                      <td className="py-3 font-medium">진행률</td>
                      <td className="py-3">
                        계획 물량 대비 사용량의 비율. 프로젝트 진행 상황을 나타냅니다.
                        <div className="flex items-center gap-2 mt-2">
                          <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded text-xs">100%+ 완료</span>
                          <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded text-xs">70%+ 진행</span>
                          <span className="px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 rounded text-xs">30%+ 초기</span>
                        </div>
                      </td>
                      <td className="py-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 px-2 rounded">= (사용 ÷ 계획) × 100</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </SubSection>

            <SubSection title="물량 현황 사용 방법">
              <StepGuide steps={[
                {
                  title: '물량 현황 탭 접속',
                  desc: '좌측 사이드바에서 "물량 현황" 메뉴를 클릭합니다.',
                },
                {
                  title: '검색 및 필터링',
                  desc: '상단 검색창에 품목명이나 규격을 입력하고, 카테고리 드롭다운으로 필터링합니다.',
                  tip: '검색어는 실시간으로 적용됩니다. 예: "100A", "밸브"'
                },
                {
                  title: '정렬 변경',
                  desc: '테이블 헤더(계획, 기초, 발주 등)를 클릭하면 해당 컬럼 기준으로 정렬됩니다. 한 번 더 클릭하면 역순 정렬.',
                },
                {
                  title: 'CSV 내보내기',
                  desc: '우측 상단 "CSV 내보내기" 버튼을 클릭하면 현재 필터링된 데이터가 엑셀에서 열 수 있는 CSV 파일로 다운로드됩니다.',
                  tip: '보고서 작성 시 유용합니다. 파일명에 날짜가 자동으로 포함됩니다.'
                }
              ]} />
            </SubSection>

            <SubSection title="물량 데이터 흐름 이해하기">
              <div className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-xl">
                <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
                  <span className="px-3 py-2 bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-400 rounded-lg font-bold">기초재고</span>
                  <ArrowRight size={16} className="text-slate-400" />
                  <span className="px-3 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-lg font-bold">+ 입고</span>
                  <ArrowRight size={16} className="text-slate-400" />
                  <span className="px-3 py-2 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 rounded-lg font-bold">- 사용</span>
                  <ArrowRight size={16} className="text-slate-400" />
                  <span className="px-3 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg font-bold">= 현재고</span>
                </div>
                <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-3">
                  물량의 흐름: 기초재고에 입고를 더하고 사용(출고)을 빼면 현재고가 됩니다.
                </p>
              </div>
            </SubSection>

            <TipBox type="warning">
              <strong>기초 재고가 음수(-)로 표시되나요?</strong><br/>
              입고 기록이 과다하거나 출고 기록이 누락된 경우입니다. 해당 자재의 트랜잭션 내역을 확인하세요.
            </TipBox>
          </SectionContainer>

          {/* 3. INVENTORY */}
          <SectionContainer id="inventory" title="스마트 재고 관리" icon={Package}>
            <SubSection title="재고 목록 화면 구성">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200 dark:border-slate-600">
                  <div className="flex items-center gap-2 mb-2">
                    <List size={16} className="text-brand-500" />
                    <span className="font-bold text-slate-800 dark:text-slate-100 text-sm">리스트 뷰</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    자재를 세로 목록으로 표시. 한 화면에 많은 항목을 볼 수 있어 빠른 탐색에 유용합니다.
                  </p>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200 dark:border-slate-600">
                  <div className="flex items-center gap-2 mb-2">
                    <Grid size={16} className="text-brand-500" />
                    <span className="font-bold text-slate-800 dark:text-slate-100 text-sm">카드 뷰</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    자재를 카드 형태로 표시. 각 자재의 상세 정보를 시각적으로 확인하기 좋습니다.
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                화면 우측 상단의 <strong>뷰 전환 버튼</strong>으로 원하는 형태로 변경할 수 있습니다.
              </p>
            </SubSection>

            <SubSection title="3색 스마트 상태 바 (Smart Status Bar)" highlight>
              <div className="mb-4 bg-white dark:bg-slate-700 p-4 rounded-xl border border-slate-300 dark:border-slate-600 shadow-sm">
                <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
                    <span>100A 파이프 (예시)</span>
                    <span>Max: 100</span>
                </div>
                <div className="flex h-6 rounded-md overflow-hidden w-full bg-slate-100 dark:bg-slate-800 shadow-inner border border-slate-300 dark:border-slate-600">
                    <div className="bg-orange-400 w-[30%] flex items-center justify-center text-white text-[10px] font-bold border-r border-white/20">사용 30</div>
                    <div className="bg-emerald-500 w-[40%] flex items-center justify-center text-white text-[10px] font-bold border-r border-white/20">재고 40</div>
                    <div className="bg-blue-500 w-[20%] flex items-center justify-center text-white text-[10px] font-bold">대기 20</div>
                </div>
                <div className="flex gap-3 mt-2 text-[10px] text-slate-500 dark:text-slate-400 justify-center">
                    <span className="flex items-center gap-1"><div className="w-2 h-2 bg-orange-400 rounded-sm"></div>현장 투입</span>
                    <span className="flex items-center gap-1"><div className="w-2 h-2 bg-emerald-500 rounded-sm"></div>현재고</span>
                    <span className="flex items-center gap-1"><div className="w-2 h-2 bg-blue-500 rounded-sm"></div>입고대기</span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-4 h-4 bg-orange-400 rounded shrink-0 mt-0.5"></div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-100">주황색 - 현장 투입(사용)</strong>
                    <p className="text-xs text-slate-600 dark:text-slate-300">이미 현장으로 출고된 물량. 계획 대비 얼마나 공사가 진행되었는지 보여줍니다.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-4 h-4 bg-emerald-500 rounded shrink-0 mt-0.5"></div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-100">초록색 - 현재고</strong>
                    <p className="text-xs text-slate-600 dark:text-slate-300">창고에 보유 중인 물량. 바로 출고 가능한 수량입니다.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-4 h-4 bg-blue-500 rounded shrink-0 mt-0.5"></div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-100">파랑색 - 입고 대기</strong>
                    <p className="text-xs text-slate-600 dark:text-slate-300">발주했지만 아직 도착하지 않은 물량. 곧 들어올 예정입니다.</p>
                  </div>
                </div>
              </div>

              <TipBox type="info">
                3색 바의 합계가 Max Stock(계획 물량)을 넘으면 초과 발주 상태입니다.
                비어있는 회색 부분은 아직 발주하지 않은 물량입니다.
              </TipBox>
            </SubSection>

            <SubSection title="자재 등록 방법">
              <StepGuide steps={[
                {
                  title: '새 자재 추가 버튼 클릭',
                  desc: '재고 관리 화면 우측 상단의 "+" 버튼을 클릭합니다.',
                },
                {
                  title: '기본 정보 입력',
                  desc: '품목명(필수), 규격, 카테고리를 입력합니다. 규격은 "100A", "DN100", "4인치" 등 현장에서 사용하는 용어로 입력하세요.',
                  tip: '품목명과 규격 조합이 검색의 핵심입니다. 일관된 명명 규칙을 사용하세요.'
                },
                {
                  title: '수량 관련 설정',
                  desc: '단위(EA, M, KG 등), 현재 수량, 최소 재고(Min Stock), 계획 물량(Max Stock)을 입력합니다.',
                  tip: 'Min Stock: 이 수량 밑으로 떨어지면 알림 / Max Stock: 프로젝트에 필요한 총 물량'
                },
                {
                  title: '추가 정보 (선택)',
                  desc: '위치(창고 위치), 거래처, QR 고정 수량, 메모 등 필요한 정보를 입력합니다.',
                },
                {
                  title: '저장',
                  desc: '"저장" 버튼을 클릭하여 완료합니다.',
                }
              ]} />
            </SubSection>

            <SubSection title="자재 검색 및 필터">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                  <div className="flex items-center gap-2 mb-2">
                    <Search size={16} className="text-brand-500" />
                    <strong className="text-slate-800 dark:text-slate-100 text-sm">검색</strong>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">
                    검색창에 품목명, 규격, 메모 내용 등을 입력하면 실시간으로 필터링됩니다.
                  </p>
                  <div className="text-xs text-blue-600 dark:text-blue-400">
                    예: "100A", "밸브", "게이트"
                  </div>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                  <div className="flex items-center gap-2 mb-2">
                    <Filter size={16} className="text-brand-500" />
                    <strong className="text-slate-800 dark:text-slate-100 text-sm">필터</strong>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">
                    카테고리, 재고 상태(부족/정상/과잉)로 필터링할 수 있습니다.
                  </p>
                  <div className="text-xs text-blue-600 dark:text-blue-400">
                    "재고 부족" 필터: Min Stock 미만인 자재만 표시
                  </div>
                </div>
              </div>
            </SubSection>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FeatureCard
                    title="QR 코드 라벨링"
                    desc="자재별 QR 코드를 생성하고 인쇄하세요. 고정 수량을 설정하면 스캔 한 번으로 입/출고 수량이 자동 입력됩니다."
                    icon={QrCode}
                />
                <FeatureCard
                    title="엑셀(Excel) 연동"
                    desc="대량의 자재 데이터와 거래처 정보를 엑셀 템플릿으로 한 번에 업로드하거나, 현재 재고를 다운로드할 수 있습니다."
                    icon={Database}
                />
            </div>

            <SubSection title="QR 코드 활용 가이드">
              <StepGuide steps={[
                {
                  title: 'QR 코드 생성',
                  desc: '자재 상세 화면에서 "QR 코드 보기" 버튼을 클릭합니다.',
                },
                {
                  title: 'QR 고정 수량 설정 (선택)',
                  desc: '자재 편집에서 "QR 고정 수량"을 설정하면, 스캔 시 해당 수량이 자동으로 입력됩니다.',
                  tip: '예: 파이프 1박스 = 20개 → QR 고정 수량 20 설정'
                },
                {
                  title: 'QR 코드 인쇄',
                  desc: '"인쇄" 버튼으로 라벨 프린터 또는 일반 프린터로 출력합니다.',
                },
                {
                  title: 'QR 스캔으로 입출고',
                  desc: '발주/입출고 화면의 "QR 스캔" 버튼 → 카메라로 QR 촬영 → 자동으로 자재와 수량 입력',
                  tip: '현장에서 빠르게 출고 처리할 때 매우 유용합니다!'
                }
              ]} />
            </SubSection>

            <SubSection title="엑셀 가져오기/내보내기">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-800/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Upload size={16} className="text-green-600 dark:text-green-400" />
                    <strong className="text-green-800 dark:text-green-200 text-sm">가져오기 (Import)</strong>
                  </div>
                  <ol className="text-xs text-green-700 dark:text-green-300 space-y-1 list-decimal list-inside">
                    <li>"가져오기" 버튼 클릭</li>
                    <li>"템플릿 다운로드"로 양식 확인</li>
                    <li>엑셀에서 데이터 작성</li>
                    <li>작성한 파일 업로드</li>
                    <li>미리보기 확인 후 "적용"</li>
                  </ol>
                </div>
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Download size={16} className="text-blue-600 dark:text-blue-400" />
                    <strong className="text-blue-800 dark:text-blue-200 text-sm">내보내기 (Export)</strong>
                  </div>
                  <ol className="text-xs text-blue-700 dark:text-blue-300 space-y-1 list-decimal list-inside">
                    <li>"내보내기" 버튼 클릭</li>
                    <li>현재 필터 적용된 데이터 다운로드</li>
                    <li>Excel에서 열어 편집/보고 가능</li>
                  </ol>
                  <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                    파일명: 자재목록_YYYY-MM-DD.xlsx
                  </p>
                </div>
              </div>
            </SubSection>
          </SectionContainer>

          {/* 4. PROCESS */}
          <SectionContainer id="process" title="업무 프로세스" icon={Activity}>
             <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
               자재는 <strong>발주 → 입고 → 출고</strong> 3단계 프로세스를 거칩니다.
               각 단계를 정확히 기록하면 완벽한 재고 추적이 가능합니다.
             </p>

             <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
                <div className="bg-blue-50 dark:bg-blue-900/20 p-5 rounded-xl border border-blue-200 dark:border-blue-800/50 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity"><ShoppingCart size={48} /></div>
                    <div className="text-blue-600 dark:text-blue-400 font-black text-3xl mb-1">01</div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 text-base mb-1">발주 (Order)</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">
                        자재가 필요할 때 발주를 등록합니다.
                    </p>
                    <div className="text-xs p-2 bg-blue-100 dark:bg-blue-900/40 rounded-lg text-blue-700 dark:text-blue-300">
                      <strong>재고 영향:</strong> 변화 없음<br/>
                      <strong>상태:</strong> "입고 대기"로 표시
                    </div>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-900/20 p-5 rounded-xl border border-emerald-200 dark:border-emerald-800/50 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity"><Package size={48} /></div>
                    <div className="text-emerald-600 dark:text-emerald-400 font-black text-3xl mb-1">02</div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 text-base mb-1">입고 (Inbound)</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">
                        물건이 도착하면 입고 처리합니다.
                    </p>
                    <div className="text-xs p-2 bg-emerald-100 dark:bg-emerald-900/40 rounded-lg text-emerald-700 dark:text-emerald-300">
                      <strong>재고 영향:</strong> 재고 증가 ↑<br/>
                      <strong>추가:</strong> 성적서 첨부 가능
                    </div>
                </div>
                <div className="bg-brand-50 dark:bg-brand-900/20 p-5 rounded-xl border border-brand-200 dark:border-brand-800/50 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity"><Activity size={48} /></div>
                    <div className="text-brand-600 dark:text-brand-400 font-black text-3xl mb-1">03</div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 text-base mb-1">출고 (Outbound)</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">
                        현장으로 자재를 불출합니다.
                    </p>
                    <div className="text-xs p-2 bg-brand-100 dark:bg-brand-900/40 rounded-lg text-brand-700 dark:text-brand-300">
                      <strong>재고 영향:</strong> 재고 감소 ↓<br/>
                      <strong>추가:</strong> 공정률에 반영
                    </div>
                </div>
             </div>

             <SubSection title="발주 등록하기">
               <StepGuide steps={[
                 {
                   title: '발주/입출고 메뉴 접속',
                   desc: '좌측 사이드바에서 "발주/입출고" 메뉴를 클릭합니다.',
                 },
                 {
                   title: '새 작업 버튼 클릭',
                   desc: '화면 우측 상단의 "새 작업" 또는 "+" 버튼을 클릭합니다.',
                 },
                 {
                   title: '거래 유형 선택',
                   desc: '"발주"를 선택합니다.',
                 },
                 {
                   title: '자재 선택',
                   desc: '발주할 자재를 검색하여 선택합니다. 여러 자재를 한 번에 발주할 수 있습니다.',
                   tip: 'QR 스캔으로도 자재를 추가할 수 있습니다.'
                 },
                 {
                   title: '수량 및 정보 입력',
                   desc: '발주 수량, 거래처, 예상 입고일, 메모 등을 입력합니다.',
                 },
                 {
                   title: '저장',
                   desc: '"저장" 버튼을 클릭하여 발주를 등록합니다.',
                   tip: '발주 후 "입고 대기" 수량이 증가합니다.'
                 }
               ]} />
             </SubSection>

             <SubSection title="입고 처리하기">
               <StepGuide steps={[
                 {
                   title: '발주 목록에서 선택',
                   desc: '발주/입출고 탭에서 입고할 발주 건을 찾아 클릭합니다.',
                 },
                 {
                   title: '입고 처리 버튼 클릭',
                   desc: '상세 화면에서 "입고 처리" 버튼을 클릭합니다.',
                 },
                 {
                   title: '실제 입고 수량 입력',
                   desc: '실제로 도착한 수량을 입력합니다. 발주 수량과 다를 수 있습니다.',
                   tip: '부분 입고: 100개 발주 중 50개만 도착 → 50개 입력 → 나머지 50개는 계속 "입고 대기"'
                 },
                 {
                   title: '성적서 첨부 (선택)',
                   desc: '"성적서 첨부" 버튼으로 PDF 또는 이미지 파일을 업로드합니다.',
                   tip: 'AI 분석을 활성화하면 Heat No, Lot No가 자동 추출됩니다!'
                 },
                 {
                   title: '완료',
                   desc: '"입고 완료" 버튼을 클릭합니다.',
                   tip: '재고가 입고 수량만큼 증가합니다.'
                 }
               ]} />
             </SubSection>

             <SubSection title="출고 처리하기">
               <StepGuide steps={[
                 {
                   title: '새 작업 생성',
                   desc: '발주/입출고 → "새 작업" 버튼 클릭',
                 },
                 {
                   title: '출고 유형 선택',
                   desc: '거래 유형에서 "출고"를 선택합니다.',
                 },
                 {
                   title: '출고할 자재 선택',
                   desc: '자재를 검색하거나 QR 스캔으로 선택합니다.',
                 },
                 {
                   title: '출고 수량 입력',
                   desc: '현장으로 불출할 수량을 입력합니다.',
                   tip: '재고보다 많은 수량은 입력할 수 없습니다 (음수 재고 방지)'
                 },
                 {
                   title: '사용처/공정 입력 (권장)',
                   desc: '"공정" 또는 "사용처" 필드에 어디에 사용되는지 기록합니다.',
                   tip: '예: "1층 배관", "보일러실", "A동 기계실"'
                 },
                 {
                   title: '저장',
                   desc: '"저장" 버튼 클릭. 재고가 감소하고 물량 현황의 "사용"에 반영됩니다.',
                 }
               ]} />
             </SubSection>

             <SubSection title="트랜잭션 내역 확인">
               <p className="text-sm mb-3">
                 모든 발주/입고/출고 기록은 <strong>"트랜잭션 기록"</strong> 메뉴에서 확인할 수 있습니다.
               </p>
               <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                 <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg text-center">
                   <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">발주</div>
                   <div className="text-xs text-slate-500 dark:text-slate-400">ORDER</div>
                 </div>
                 <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg text-center">
                   <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">입고</div>
                   <div className="text-xs text-slate-500 dark:text-slate-400">INBOUND</div>
                 </div>
                 <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg text-center">
                   <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">출고</div>
                   <div className="text-xs text-slate-500 dark:text-slate-400">OUTBOUND</div>
                 </div>
               </div>
             </SubSection>
          </SectionContainer>

          {/* 5. AI & DOCUMENTS */}
          <SectionContainer id="ai" title="AI 성적서 분석" icon={Sparkles}>
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 rounded-2xl shadow-xl relative overflow-hidden mb-6">
                <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl -mr-12 -mt-12"></div>

                <div className="relative z-10 flex flex-col md:flex-row gap-6 items-center">
                    <div className="flex-1 space-y-3">
                        <div className="inline-flex items-center gap-2 bg-blue-500/20 border border-blue-400/30 px-2 py-0.5 rounded-full text-blue-300 text-[10px] font-bold">
                            <Sparkles size={10} /> Powered by Google Gemini
                        </div>
                        <h3 className="text-xl font-bold">Heat Number 자동 추출</h3>
                        <p className="text-sm text-slate-300 leading-relaxed">
                            성적서 PDF를 첨부하고 <strong>[AI 분석]</strong> 버튼만 누르세요.
                            AI가 문서에서 Heat No, Lot No를 자동으로 찾아내어 데이터베이스에 저장합니다.
                        </p>
                    </div>
                    <div className="bg-white/5 p-3 rounded-lg backdrop-blur-sm border border-white/10 w-full md:w-auto min-w-[160px]">
                        <div className="flex items-center gap-2 mb-2 border-b border-white/10 pb-1.5">
                            <FileText size={14} className="text-blue-300"/>
                            <span className="text-xs font-bold text-blue-200">분석 예시</span>
                        </div>
                        <div className="space-y-1">
                            <div className="bg-blue-500/20 px-1.5 py-0.5 rounded text-[10px] font-mono text-blue-100">HEAT-2403-A01</div>
                            <div className="bg-blue-500/20 px-1.5 py-0.5 rounded text-[10px] font-mono text-blue-100">LOT-8892-KR</div>
                        </div>
                    </div>
                </div>
            </div>

            <SubSection title="AI 분석 사용 방법">
              <StepGuide steps={[
                {
                  title: '입고 처리 시작',
                  desc: '발주 건을 선택하여 입고 처리 화면으로 이동합니다.',
                },
                {
                  title: '성적서 파일 첨부',
                  desc: '"성적서 첨부" 버튼을 클릭하고 PDF 또는 이미지(JPG, PNG) 파일을 선택합니다.',
                  tip: 'PDF가 가장 정확한 결과를 제공합니다. 스캔 품질이 좋을수록 인식률이 높아집니다.'
                },
                {
                  title: 'AI 분석 버튼 클릭',
                  desc: '파일 첨부 후 나타나는 "AI 분석" 버튼을 클릭합니다.',
                },
                {
                  title: '결과 확인',
                  desc: 'AI가 추출한 Heat No, Lot No가 자동으로 입력됩니다. 결과를 확인하고 필요시 수정합니다.',
                  tip: '인식이 잘못된 경우 직접 수정할 수 있습니다.'
                },
                {
                  title: '입고 완료',
                  desc: '"입고 완료" 버튼으로 저장합니다. 성적서와 Heat No가 해당 입고 건에 연결됩니다.',
                }
              ]} />
            </SubSection>

            <SubSection title="성적서 관리 탭">
              <p className="text-sm mb-3">
                <strong>"성적서 관리"</strong> 메뉴에서 등록된 모든 성적서를 검색하고 조회할 수 있습니다.
              </p>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> Heat No로 성적서 검색</li>
                <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 자재별 성적서 이력 조회</li>
                <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 성적서 파일 다운로드</li>
                <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 클라우드 연결 시 팀 전체 공유</li>
              </ul>
            </SubSection>

            <TipBox type="info">
              <strong>AI 분석이 작동하지 않나요?</strong><br/>
              1. 인터넷 연결 확인 (AI 분석은 온라인 필요)<br/>
              2. 파일 크기 확인 (10MB 이하 권장)<br/>
              3. 파일 형식 확인 (PDF, JPG, PNG 지원)
            </TipBox>
          </SectionContainer>

          {/* 6. TEAM & CLOUD */}
          <SectionContainer id="cloud" title="클라우드 & 팀 협업" icon={Cloud}>
            <SubSection title="클라우드 연결 설정">
              <StepGuide steps={[
                {
                  title: '클라우드 연결 버튼 클릭',
                  desc: '좌측 사이드바 하단의 "클라우드" 아이콘 또는 설정에서 "클라우드 연결"을 클릭합니다.',
                },
                {
                  title: '연결 방식 선택',
                  desc: '새 프로젝트 생성 또는 기존 프로젝트 참여 중 선택합니다.',
                },
                {
                  title: '(새 프로젝트) 프로젝트 이름 설정',
                  desc: '프로젝트 이름을 입력하고 "생성" 버튼을 클릭합니다.',
                  tip: '프로젝트명은 나중에 변경할 수 있습니다.'
                },
                {
                  title: '(기존 참여) QR 스캔 또는 코드 입력',
                  desc: '관리자가 공유한 QR 코드를 스캔하거나, 초대 코드를 직접 입력합니다.',
                },
                {
                  title: '연결 완료',
                  desc: '연결이 완료되면 모든 데이터가 실시간으로 동기화됩니다.',
                  tip: '클라우드 아이콘이 활성화(색상 변경)되면 연결 성공!'
                }
              ]} />
            </SubSection>

            <SubSection title="팀원 초대하기">
              <StepGuide steps={[
                {
                  title: '설정 → 팀 관리',
                  desc: '좌측 메뉴 하단의 "설정" → "팀 관리" 탭으로 이동합니다.',
                },
                {
                  title: '초대 QR 코드 생성',
                  desc: '"팀원 초대" 버튼을 클릭하면 QR 코드가 생성됩니다.',
                },
                {
                  title: 'QR 코드 공유',
                  desc: '생성된 QR 코드를 팀원에게 보여주거나 캡처해서 전송합니다.',
                  tip: 'QR 코드는 일정 시간 후 만료됩니다. 필요시 새로 생성하세요.'
                },
                {
                  title: '팀원의 QR 스캔',
                  desc: '팀원이 앱에서 "클라우드 연결" → "QR 스캔 로그인"으로 스캔합니다.',
                },
                {
                  title: '팀원 목록 확인',
                  desc: '팀 관리에서 연결된 팀원 목록을 확인할 수 있습니다.',
                }
              ]} />
            </SubSection>

            <SubSection title="데이터 백업 & 복원">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-800/50">
                  <div className="flex items-center gap-2 mb-3">
                    <HardDrive size={18} className="text-green-600 dark:text-green-400" />
                    <strong className="text-green-800 dark:text-green-200">자동 백업</strong>
                  </div>
                  <ul className="text-xs text-green-700 dark:text-green-300 space-y-1">
                    <li>• 매일 자동으로 로컬 백업 생성</li>
                    <li>• 최근 7일간의 백업 보관</li>
                    <li>• 브라우저 저장소에 안전하게 보관</li>
                  </ul>
                </div>
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800/50">
                  <div className="flex items-center gap-2 mb-3">
                    <Download size={18} className="text-blue-600 dark:text-blue-400" />
                    <strong className="text-blue-800 dark:text-blue-200">수동 백업</strong>
                  </div>
                  <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-1">
                    <li>• 설정 → "데이터 백업" 클릭</li>
                    <li>• JSON 파일로 전체 데이터 다운로드</li>
                    <li>• 외부 저장소에 보관 권장</li>
                  </ul>
                </div>
              </div>

              <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-xl border border-purple-200 dark:border-purple-800/50">
                <div className="flex items-center gap-2 mb-3">
                  <Upload size={18} className="text-purple-600 dark:text-purple-400" />
                  <strong className="text-purple-800 dark:text-purple-200">데이터 복원</strong>
                </div>
                <ol className="text-xs text-purple-700 dark:text-purple-300 space-y-1 list-decimal list-inside">
                  <li>설정 → "데이터 복원" 클릭</li>
                  <li>백업 JSON 파일 선택</li>
                  <li>버전 호환성 자동 확인</li>
                  <li>"복원" 버튼 클릭</li>
                </ol>
                <TipBox type="warning">
                  복원 시 현재 데이터가 덮어쓰기됩니다. 중요한 데이터는 먼저 백업하세요!
                </TipBox>
              </div>
            </SubSection>

            <SubSection title="오프라인 모드">
              <div className="flex items-start gap-4 mb-4">
                <div className="p-3 bg-slate-100 dark:bg-slate-700 rounded-xl">
                  <WifiOff size={24} className="text-slate-500 dark:text-slate-400" />
                </div>
                <div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
                    인터넷 연결이 끊어져도 기본 기능은 계속 사용할 수 있습니다.
                    연결이 복구되면 자동으로 데이터가 동기화됩니다.
                  </p>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <strong>오프라인에서 가능:</strong> 재고 조회, 입출고 기록, 검색<br/>
                    <strong>온라인 필요:</strong> AI 분석, 클라우드 동기화, 팀원 초대
                  </div>
                </div>
              </div>
            </SubSection>
          </SectionContainer>

          {/* 7. SETTINGS & TIPS */}
          <SectionContainer id="settings" title="설정 & 팁" icon={Settings}>
            <SubSection title="다크모드 설정">
              <div className="flex items-center gap-6 mb-4">
                <div className="flex gap-2">
                  <div className="p-3 bg-white border-2 border-amber-400 rounded-lg shadow-sm cursor-pointer hover:scale-105 transition-transform">
                    <Sun size={24} className="text-amber-500" />
                    <p className="text-[10px] text-center mt-1 font-bold text-slate-600">라이트</p>
                  </div>
                  <div className="p-3 bg-slate-800 border-2 border-blue-400 rounded-lg shadow-sm cursor-pointer hover:scale-105 transition-transform">
                    <Moon size={24} className="text-blue-400" />
                    <p className="text-[10px] text-center mt-1 font-bold text-slate-300">다크</p>
                  </div>
                  <div className="p-3 bg-gradient-to-br from-white to-slate-800 border-2 border-slate-400 rounded-lg shadow-sm cursor-pointer hover:scale-105 transition-transform">
                    <Monitor size={24} className="text-slate-500" />
                    <p className="text-[10px] text-center mt-1 font-bold text-slate-500">시스템</p>
                  </div>
                </div>
              </div>

              <StepGuide steps={[
                {
                  title: '테마 버튼 찾기',
                  desc: '좌측 사이드바 하단에 해/달 아이콘이 있습니다.',
                },
                {
                  title: '클릭하여 전환',
                  desc: '클릭할 때마다 라이트 → 다크 → 시스템 순으로 전환됩니다.',
                  tip: '"시스템" 선택 시 기기의 설정(iOS 다크모드, Windows 야간모드 등)을 따릅니다.'
                }
              ]} />
            </SubSection>

            <SubSection title="키보드 단축키" highlight>
              <div className="space-y-1">
                <KeyboardShortcut keys={['Ctrl', 'K']} desc="새 작업 등록 모달 열기" />
                <KeyboardShortcut keys={['Alt', 'K']} desc="커맨드 팔레트 (빠른 검색)" />
                <KeyboardShortcut keys={['Ctrl', 'F']} desc="현재 페이지 내 검색" />
                <KeyboardShortcut keys={['Esc']} desc="모달/팝업 닫기" />
                <KeyboardShortcut keys={['Tab']} desc="다음 입력 필드로 이동" />
                <KeyboardShortcut keys={['Enter']} desc="선택/확인" />
              </div>
            </SubSection>

            <SubSection title="PWA 설치 (앱처럼 사용하기)">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Smartphone size={18} className="text-blue-600 dark:text-blue-400" />
                    <strong className="text-blue-800 dark:text-blue-200 text-sm">모바일 설치</strong>
                  </div>
                  <ol className="text-xs text-blue-700 dark:text-blue-300 space-y-1 list-decimal list-inside">
                    <li>Chrome/Safari에서 앱 접속</li>
                    <li>브라우저 메뉴(⋮ 또는 공유) 클릭</li>
                    <li>"홈 화면에 추가" 선택</li>
                    <li>이름 확인 후 "추가" 클릭</li>
                  </ol>
                </div>
                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-800/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Monitor size={18} className="text-green-600 dark:text-green-400" />
                    <strong className="text-green-800 dark:text-green-200 text-sm">PC 설치</strong>
                  </div>
                  <ol className="text-xs text-green-700 dark:text-green-300 space-y-1 list-decimal list-inside">
                    <li>Chrome/Edge에서 앱 접속</li>
                    <li>주소창 오른쪽 설치 아이콘(⊕) 클릭</li>
                    <li>"설치" 버튼 클릭</li>
                    <li>바탕화면/시작메뉴에서 실행</li>
                  </ol>
                </div>
              </div>

              <TipBox type="success">
                <strong>PWA 설치 장점</strong><br/>
                • 전체 화면으로 사용 (브라우저 UI 없음)<br/>
                • 오프라인에서도 기본 기능 동작<br/>
                • 앱 아이콘으로 빠른 접근<br/>
                • 푸시 알림 지원 (향후 업데이트)
              </TipBox>
            </SubSection>

            <SubSection title="거래처 관리">
              <StepGuide steps={[
                {
                  title: '거래처 관리 메뉴 접속',
                  desc: '좌측 사이드바에서 "거래처 관리"를 클릭합니다.',
                },
                {
                  title: '새 거래처 추가',
                  desc: '"+" 버튼 클릭 → 거래처명, 사업자등록번호, 담당자, 연락처, 주소 입력',
                  tip: '사업자등록번호는 세금계산서 발행에 필요합니다.'
                },
                {
                  title: '기본 거래처 지정',
                  desc: '자재 등록/편집 시 해당 거래처를 선택하면 발주 시 자동으로 설정됩니다.',
                },
                {
                  title: '엑셀 일괄 업로드',
                  desc: '"가져오기" 버튼으로 여러 거래처를 한 번에 등록할 수 있습니다.',
                }
              ]} />
            </SubSection>

            <SubSection title="데이터 초기화 (주의!)">
              <TipBox type="warning">
                <strong>데이터 초기화는 되돌릴 수 없습니다!</strong><br/>
                실행 전 반드시 백업을 먼저 수행하세요.
              </TipBox>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-3">
                설정 → "데이터 관리" → "초기화" 버튼으로 모든 데이터를 삭제할 수 있습니다.
                확인 메시지가 두 번 표시되며, 두 번 모두 확인해야 초기화됩니다.
              </p>
            </SubSection>
          </SectionContainer>

          {/* 8. FAQ */}
          <SectionContainer id="faq" title="자주 묻는 질문 (FAQ)" icon={HelpCircle}>
            <div className="space-y-3">
              <FAQItem
                q="재고가 마이너스(-)로 표시됩니다. 왜 그런가요?"
                a="출고 수량이 입고 수량보다 많은 경우입니다. 입고 기록이 누락되었거나, 초기 재고 설정이 잘못되었을 수 있습니다. 해당 자재의 트랜잭션 내역을 확인하고, 누락된 입고 건을 추가하거나 초기 수량을 조정하세요."
              />
              <FAQItem
                q="클라우드 연결 후에도 다른 기기에서 데이터가 안 보여요."
                a="1) 두 기기 모두 같은 프로젝트에 연결되어 있는지 확인하세요. 2) 새로고침(당겨서 새로고침 또는 F5)을 해보세요. 3) 인터넷 연결 상태를 확인하세요. 4) 앱을 완전히 종료 후 다시 실행해보세요."
              />
              <FAQItem
                q="QR 코드가 인식되지 않아요."
                a="1) 카메라 권한이 허용되어 있는지 확인하세요. 2) QR 코드가 깨끗하고 조명이 충분한지 확인하세요. 3) 카메라와 QR 코드 사이 거리를 조절해보세요 (약 10-30cm 권장). 4) 다른 QR 스캐너 앱으로 코드 자체가 유효한지 테스트해보세요."
              />
              <FAQItem
                q="AI 분석 결과가 정확하지 않아요."
                a="AI 분석 정확도는 문서 품질에 따라 달라집니다. 1) 고해상도 스캔/촬영을 권장합니다. 2) PDF 파일이 이미지보다 인식률이 높습니다. 3) 문서가 기울어지지 않게 촬영하세요. 4) 분석 결과는 항상 확인 후 필요시 수동 수정하세요."
              />
              <FAQItem
                q="실수로 데이터를 삭제했어요. 복구할 수 있나요?"
                a="삭제된 항목은 '휴지통'에 30일간 보관됩니다. 설정 → '휴지통'에서 삭제된 항목을 확인하고 복원할 수 있습니다. 30일이 지나면 영구 삭제됩니다."
              />
              <FAQItem
                q="엑셀 가져오기 시 오류가 발생해요."
                a="1) 먼저 '템플릿 다운로드'로 정확한 양식을 확인하세요. 2) 필수 항목(품목명 등)이 비어있지 않은지 확인하세요. 3) 숫자 필드에 문자가 입력되지 않았는지 확인하세요. 4) 파일 형식이 .xlsx인지 확인하세요(.xls 미지원)."
              />
              <FAQItem
                q="앱이 느려졌어요. 어떻게 해야 하나요?"
                a="1) 브라우저 캐시를 삭제해보세요 (Ctrl+Shift+Delete). 2) 불필요한 브라우저 탭을 닫으세요. 3) 앱을 완전히 종료 후 다시 시작하세요. 4) 데이터가 많은 경우 필터링을 활용하세요. 5) 오래된 트랜잭션은 주기적으로 정리(내보내기 후 삭제)하는 것을 권장합니다."
              />
              <FAQItem
                q="발주와 입고의 수량이 다를 때 어떻게 처리하나요?"
                a="부분 입고를 사용하세요. 예: 100개 발주, 80개 도착 → 입고 처리 시 80개만 입력. 나머지 20개는 '입고 대기' 상태로 유지됩니다. 추후 나머지가 도착하면 추가 입고 처리하면 됩니다."
              />
            </div>

            <SubSection title="문제 해결 가이드">
              <div className="space-y-4">
                <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800/50">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle size={16} className="text-red-600 dark:text-red-400" />
                    <strong className="text-red-800 dark:text-red-200 text-sm">앱이 로딩되지 않을 때</strong>
                  </div>
                  <ol className="text-xs text-red-700 dark:text-red-300 space-y-1 list-decimal list-inside">
                    <li>인터넷 연결 확인</li>
                    <li>브라우저 캐시 삭제 (Ctrl+Shift+Delete)</li>
                    <li>다른 브라우저로 시도</li>
                    <li>PWA 앱 삭제 후 재설치</li>
                  </ol>
                </div>

                <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800/50">
                  <div className="flex items-center gap-2 mb-2">
                    <RefreshCw size={16} className="text-amber-600 dark:text-amber-400" />
                    <strong className="text-amber-800 dark:text-amber-200 text-sm">데이터가 동기화되지 않을 때</strong>
                  </div>
                  <ol className="text-xs text-amber-700 dark:text-amber-300 space-y-1 list-decimal list-inside">
                    <li>페이지 새로고침 (F5 또는 당겨서 새로고침)</li>
                    <li>클라우드 연결 상태 확인 (사이드바 아이콘)</li>
                    <li>로그아웃 후 다시 연결</li>
                    <li>다른 기기에서 동일한 계정으로 로그인 확인</li>
                  </ol>
                </div>

                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield size={16} className="text-blue-600 dark:text-blue-400" />
                    <strong className="text-blue-800 dark:text-blue-200 text-sm">권한 문제 (카메라, 알림 등)</strong>
                  </div>
                  <ol className="text-xs text-blue-700 dark:text-blue-300 space-y-1 list-decimal list-inside">
                    <li>브라우저 주소창 왼쪽 자물쇠 아이콘 클릭</li>
                    <li>"사이트 설정" 또는 "권한" 선택</li>
                    <li>카메라/알림 등 필요한 권한 "허용"으로 변경</li>
                    <li>페이지 새로고침</li>
                  </ol>
                </div>
              </div>
            </SubSection>
          </SectionContainer>

          {/* Footer */}
          <div className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-700 text-center">
            <div className="inline-flex items-center gap-2 text-slate-400 dark:text-slate-500 text-sm">
              <BookOpen size={16} />
              <span>PipeMaster User Guide v2.0</span>
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
              문의사항은 관리자에게 연락해 주세요.
            </p>
            <p className="text-xs text-slate-300 dark:text-slate-600 mt-4">
              Last updated: {new Date().toLocaleDateString('ko-KR')}
            </p>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Manual;
