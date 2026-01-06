
import React from 'react';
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
  QrCode,
  FileText,
  ArrowDown,
  Camera,
  Activity,
  Sparkles,
  Cloud,
  Database,
  Users,
  AlertTriangle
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

const Manual: React.FC = () => {
  return (
    <div className="min-h-full bg-slate-100 dark:bg-slate-900 font-sans text-slate-800 dark:text-slate-100 pb-10 transition-colors duration-300">
      
      {/* Top Bar for Branding */}
      <div className="h-1 bg-gradient-to-r from-brand-400 to-brand-600 w-full sticky top-0 z-10"></div>
      
      <div className="max-w-4xl mx-auto bg-white dark:bg-slate-800 min-h-screen shadow-xl border-x border-slate-300 dark:border-slate-700">
        
        {/* Header / Hero Area */}
        <header className="bg-gradient-to-b from-brand-50/50 dark:from-brand-900/20 to-white dark:to-slate-800 pt-12 pb-8 px-6 md:px-12 text-center relative overflow-hidden">
          {/* Decor */}
          <div className="absolute top-[-10%] left-[-10%] w-[30%] h-[30%] bg-brand-100/20 dark:bg-brand-500/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] bg-blue-100/20 dark:bg-blue-500/10 rounded-full blur-3xl"></div>

          <div className="relative z-10 animate-fade-in">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-slate-700 shadow-sm text-brand-700 dark:text-brand-400 text-[10px] font-bold mb-4 border border-brand-200 dark:border-brand-700">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse"></span>
              PipeMaster User Guide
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
                { label: '스마트 발주', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800' },
                { label: 'AI 분석', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800' },
                { label: '클라우드 동기화', color: 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600' },
              ].map((tag, i) => (
                <span key={i} className={`px-2.5 py-1 rounded-md border font-bold text-[10px] md:text-xs ${tag.color}`}>
                  {tag.label}
                </span>
              ))}
            </div>
          </div>
        </header>

        <div className="px-6 md:px-12 pb-16">
          
          {/* 1. DASHBOARD */}
          <SectionContainer id="dashboard" title="대시보드 & 현황" icon={LayoutDashboard}>
            <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              앱을 켜자마자 <strong>프로젝트 진행률</strong>과 <strong>위험 요소</strong>를 직관적으로 파악할 수 있습니다.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <FeatureCard 
                  title="자재 투입 공정률" 
                  desc="전체 계약 물량(Max Stock) 대비 현재 현장에 투입된(출고된) 물량을 퍼센트로 보여줍니다." 
                  icon={Activity}
               />
               <FeatureCard 
                  title="재고 부족 알림" 
                  desc="설정해둔 '최소 안전 재고' 밑으로 떨어진 자재 개수를 즉시 알려주어 적기 발주를 돕습니다." 
                  icon={AlertTriangle}
               />
               <FeatureCard 
                  title="입고 대기 현황" 
                  desc="발주는 했으나 아직 도착하지 않은 자재 수량을 추적하여 공사 지연을 방지합니다." 
                  icon={ShoppingCart}
               />
               <FeatureCard 
                  title="계약 물량 초과 경고" 
                  desc="계획된 물량보다 더 많이 사용된 자재를 감지하여 비용 낭비를 막습니다." 
                  icon={BarChart2}
               />
            </div>
          </SectionContainer>

          {/* 2. INVENTORY */}
          <SectionContainer id="inventory" title="스마트 재고 관리" icon={Package}>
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
              <p className="text-sm">
                전체 프로젝트 물량 중에서 <strong>얼마나 썼고(주황)</strong>, <strong>얼마나 가지고 있고(초록)</strong>, <strong>얼마나 오고 있는지(파랑)</strong>를 하나의 바에서 확인하세요.
              </p>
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
          </SectionContainer>

          {/* 3. AI & DOCUMENTS */}
          <SectionContainer id="ai" title="AI 성적서 분석" icon={Sparkles}>
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 rounded-2xl shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl -mr-12 -mt-12"></div>
                
                <div className="relative z-10 flex flex-col md:flex-row gap-6 items-center">
                    <div className="flex-1 space-y-3">
                        <div className="inline-flex items-center gap-2 bg-blue-500/20 border border-blue-400/30 px-2 py-0.5 rounded-full text-blue-300 text-[10px] font-bold">
                            <Sparkles size={10} /> Powered by Gemini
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
          </SectionContainer>

          {/* 4. TEAM & CLOUD */}
          <SectionContainer id="cloud" title="클라우드 & 팀 협업" icon={Cloud}>
            <SubSection title="QR 코드로 간편 팀원 연결">
              <div className="flex flex-col md:flex-row items-center gap-6">
                  <div className="flex-1 space-y-3">
                      <p className="text-sm">
                          관리자가 <strong>[클라우드 연결]</strong> 설정을 완료하면 초대용 QR 코드가 생성됩니다.
                          팀원들은 앱에서 [클라우드 연결] &gt; <strong>[QR 스캔 로그인]</strong>을 통해 즉시 접속할 수 있습니다.
                      </p>
                      <ul className="space-y-1.5 text-xs md:text-sm text-slate-600 dark:text-slate-300">
                          <li className="flex items-center gap-2"><CheckCircle size={14} className="text-brand-500"/> 별도의 계정 공유 불필요</li>
                          <li className="flex items-center gap-2"><CheckCircle size={14} className="text-brand-500"/> 실시간 전 기기 데이터 동기화</li>
                          <li className="flex items-center gap-2"><CheckCircle size={14} className="text-brand-500"/> 현장 사진 실시간 업로드/공유</li>
                      </ul>
                  </div>
                  <div className="bg-white dark:bg-slate-700 p-3 rounded-xl shadow-md border border-slate-300 dark:border-slate-600 flex flex-col items-center shrink-0">
                      <QrCode size={80} className="text-slate-800 dark:text-slate-200" />
                      <span className="text-[9px] font-bold text-slate-400 mt-1">Team Invite QR</span>
                  </div>
              </div>
            </SubSection>
          </SectionContainer>

          {/* 5. PROCESS */}
          <SectionContainer id="process" title="업무 프로세스" icon={Activity}>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bg-blue-50 dark:bg-blue-900/20 p-5 rounded-xl border border-blue-200 dark:border-blue-800/50 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity"><ShoppingCart size={48} /></div>
                    <div className="text-blue-600 dark:text-blue-400 font-black text-3xl mb-1">01</div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 text-base mb-1">발주 (Order)</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                        자재가 필요할 때 발주를 등록합니다. <strong>'입고 대기'</strong> 상태가 되며 재고는 변하지 않습니다.
                    </p>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-900/20 p-5 rounded-xl border border-emerald-200 dark:border-emerald-800/50 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity"><Package size={48} /></div>
                    <div className="text-emerald-600 dark:text-emerald-400 font-black text-3xl mb-1">02</div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 text-base mb-1">입고 (Inbound)</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                        물건이 도착하면 입고 처리합니다. <strong>재고가 증가</strong>하며, 성적서를 첨부할 수 있습니다.
                    </p>
                </div>
                <div className="bg-brand-50 dark:bg-brand-900/20 p-5 rounded-xl border border-brand-200 dark:border-brand-800/50 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity"><Activity size={48} /></div>
                    <div className="text-brand-600 dark:text-brand-400 font-black text-3xl mb-1">03</div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 text-base mb-1">출고 (Outbound)</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                        현장으로 자재를 불출합니다. <strong>재고가 감소</strong>하고 사용 공정률에 반영됩니다.
                    </p>
                </div>
             </div>
          </SectionContainer>

        </div>
      </div>
    </div>
  );
};

export default Manual;
