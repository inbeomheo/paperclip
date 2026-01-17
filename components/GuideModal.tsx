
import React, { useState } from 'react';
import { X, BookOpen, Package, ShoppingCart, ArrowRightLeft, Cloud, FileSpreadsheet, QrCode, Sparkles, CheckCircle2, AlertCircle, LayoutDashboard, History, Settings, Search, Activity, HelpCircle } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type GuideTab = 'basics' | 'status' | 'ai' | 'cloud';

const GuideModal: React.FC<GuideModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<GuideTab>('basics');

  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

  if (!isOpen) return null;

  const TabButton = ({ id, label, icon: Icon }: { id: GuideTab; label: string; icon: any }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center gap-2 px-4 py-3 text-sm font-bold transition-all border-b-2 flex-shrink-0 ${
        activeTab === id
          ? 'border-brand-600 text-brand-600 bg-brand-50/50 dark:bg-brand-900/30'
          : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
      }`}
    >
      <Icon size={18} />
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );

  return (
    <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl flex flex-col max-h-[85vh] animate-scale-in overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-700 shrink-0">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <HelpCircle className="text-brand-600" size={24} />
            PipeMaster 도움말
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full transition-colors text-slate-500 dark:text-slate-400">
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-700 overflow-x-auto no-scrollbar shrink-0">
          <TabButton id="basics" label="기본 사용법" icon={LayoutDashboard} />
          <TabButton id="status" label="재고 상태 바 이해" icon={Activity} />
          <TabButton id="ai" label="AI & 성적서" icon={Sparkles} />
          <TabButton id="cloud" label="클라우드 & 팀" icon={Cloud} />
        </div>

        {/* Content Area */}
        <div className="p-6 overflow-y-auto bg-white dark:bg-slate-800 flex-1 custom-scrollbar">

          {/* TAB 1: Basics */}
          {activeTab === 'basics' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-xl border border-slate-100 dark:border-slate-600">
                <h3 className="font-bold text-slate-800 dark:text-white mb-3 flex items-center gap-2"><ArrowRightLeft size={18}/> 업무 흐름 (Process)</h3>
                <div className="flex flex-col md:flex-row gap-4 text-sm">
                    <div className="flex-1 bg-white dark:bg-slate-600 p-3 rounded-lg border border-slate-200 dark:border-slate-500">
                        <span className="text-blue-600 dark:text-blue-400 font-bold block mb-1">1. 발주 (Order)</span>
                        <p className="text-slate-600 dark:text-slate-300 text-xs">자재가 필요할 때 등록합니다. 재고는 늘지 않고 '입고 대기' 상태가 됩니다.</p>
                    </div>
                    <div className="flex-1 bg-white dark:bg-slate-600 p-3 rounded-lg border border-slate-200 dark:border-slate-500">
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold block mb-1">2. 입고 (Inbound)</span>
                        <p className="text-slate-600 dark:text-slate-300 text-xs">물건이 도착하면 입고 처리합니다. 이때 <span className="underline">실제 재고가 증가</span>합니다.</p>
                    </div>
                    <div className="flex-1 bg-white dark:bg-slate-600 p-3 rounded-lg border border-slate-200 dark:border-slate-500">
                        <span className="text-orange-600 dark:text-orange-400 font-bold block mb-1">3. 출고 (Outbound)</span>
                        <p className="text-slate-600 dark:text-slate-300 text-xs">현장으로 자재를 내보냅니다. 재고가 감소하고 '사용량'으로 잡힙니다.</p>
                    </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex gap-3 items-start">
                      <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded text-slate-600 dark:text-slate-300"><QrCode size={20}/></div>
                      <div>
                          <strong className="text-sm text-slate-800 dark:text-white">QR 스캔 활용</strong>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">자재 목록에서 [QR 코드]를 인쇄하여 붙이세요. 모바일에서 스캔하면 즉시 입출고 처리가 가능합니다.</p>
                      </div>
                  </div>
                  <div className="flex gap-3 items-start">
                      <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded text-slate-600 dark:text-slate-300"><FileSpreadsheet size={20}/></div>
                      <div>
                          <strong className="text-sm text-slate-800 dark:text-white">엑셀 가져오기/내보내기</strong>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">우측 상단 아이콘을 통해 자재 목록이나 이력을 엑셀(CSV)로 관리할 수 있습니다.</p>
                      </div>
                  </div>
              </div>
            </div>
          )}

          {/* TAB 2: Status Bar */}
          {activeTab === 'status' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-white dark:bg-slate-700 p-6 rounded-xl border border-slate-200 dark:border-slate-600 shadow-sm">
                <h3 className="font-bold text-slate-800 dark:text-white mb-4 text-center">스마트 상태 바 (Smart Status Bar)</h3>

                {/* Visual Bar Example */}
                <div className="w-full h-8 bg-slate-100 dark:bg-slate-600 rounded-lg overflow-hidden flex border border-slate-200 dark:border-slate-500 mb-6">
                  <div className="bg-orange-400 w-[30%] flex items-center justify-center text-white text-xs font-bold border-r border-white/20">사용 30</div>
                  <div className="bg-emerald-500 w-[40%] flex items-center justify-center text-white text-xs font-bold border-r border-white/20">재고 40</div>
                  <div className="bg-blue-500 w-[20%] flex items-center justify-center text-white text-xs font-bold">대기 20</div>
                </div>

                <div className="space-y-3">
                    <div className="flex items-center gap-3">
                        <div className="w-4 h-4 bg-orange-400 rounded shrink-0"></div>
                        <div>
                            <strong className="text-sm text-slate-800 dark:text-white">주황색 (Used)</strong>
                            <p className="text-xs text-slate-500 dark:text-slate-400">이미 현장에 투입(출고)되어 사용된 누적 수량입니다.</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="w-4 h-4 bg-emerald-500 rounded shrink-0"></div>
                        <div>
                            <strong className="text-sm text-slate-800 dark:text-white">초록색 (Stock)</strong>
                            <p className="text-xs text-slate-500 dark:text-slate-400">현재 창고에 보유 중인 실제 재고입니다. (부족 시 빨간색 경고)</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="w-4 h-4 bg-blue-500 rounded shrink-0"></div>
                        <div>
                            <strong className="text-sm text-slate-800 dark:text-white">파란색 (Pending)</strong>
                            <p className="text-xs text-slate-500 dark:text-slate-400">발주는 했으나 아직 입고되지 않은 대기 수량입니다.</p>
                        </div>
                    </div>
                </div>
              </div>
              <p className="text-center text-xs text-slate-400">
                  * 바 전체의 길이는 '목표 재고(Max Stock)' 또는 '총 물량'을 나타냅니다.
              </p>
            </div>
          )}

          {/* TAB 3: AI */}
          {activeTab === 'ai' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-6 rounded-2xl shadow-lg">
                  <div className="flex items-center gap-2 mb-4">
                      <Sparkles className="text-blue-400" />
                      <h3 className="font-bold text-lg">AI 성적서 분석</h3>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed mb-4">
                      구글 Gemini AI를 활용하여 복잡한 PDF 자재 성적서에서 <strong>Heat Number, Lot Number</strong>를 자동으로 추출합니다.
                  </p>
                  <div className="bg-white/10 p-3 rounded-lg border border-white/10 text-xs">
                      <strong className="block mb-1 text-blue-300">사용 방법:</strong>
                      1. 왼쪽 메뉴의 <strong>[성적서 관리]</strong> 이동<br/>
                      2. PDF 파일 업로드<br/>
                      3. <strong>[AI 분석]</strong> 버튼 클릭<br/>
                      4. 추출된 번호 자동 저장 및 검색 가능
                  </div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-xl text-xs text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                  <strong className="block mb-1 text-slate-800 dark:text-white">⚠️ 주의사항</strong>
                  AI 분석 기능을 사용하려면 Google Gemini API Key가 필요합니다. 왼쪽 하단 메뉴의 <strong>[AI 설정]</strong>에서 키를 입력해주세요.
              </div>
            </div>
          )}

          {/* TAB 4: Cloud */}
          {activeTab === 'cloud' && (
            <div className="space-y-6 animate-fade-in">
                <div className="flex items-center gap-4 p-4 bg-blue-50 dark:bg-blue-900/30 rounded-xl border border-blue-100 dark:border-blue-800">
                    <Cloud className="text-blue-600 dark:text-blue-400 w-10 h-10 shrink-0" />
                    <div>
                        <h3 className="font-bold text-slate-800 dark:text-white text-sm">실시간 데이터 동기화</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                            Supabase 클라우드를 연결하면 PC와 모바일, 여러 사용자 간에 데이터가 실시간으로 공유됩니다.
                        </p>
                    </div>
                </div>

                <div className="space-y-3">
                    <h4 className="font-bold text-slate-800 dark:text-white text-sm">팀원 연결 방법</h4>
                    <ol className="list-decimal pl-5 text-sm text-slate-600 dark:text-slate-300 space-y-2">
                        <li>관리자가 PC에서 <strong>[클라우드 연결]</strong>을 설정합니다.</li>
                        <li>설정 완료 후 나타나는 <strong>QR 코드</strong>를 팀원에게 보여줍니다.</li>
                        <li>팀원은 모바일에서 [클라우드 연결] &gt; <strong>[QR 스캔 로그인]</strong>을 선택합니다.</li>
                        <li>카메라로 QR을 찍으면 즉시 연결됩니다.</li>
                    </ol>
                </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-700 border-t border-slate-100 dark:border-slate-600 text-center shrink-0">
          <button
            onClick={onClose}
            className="px-8 py-2.5 bg-slate-800 dark:bg-slate-600 text-white rounded-lg font-bold hover:bg-slate-900 dark:hover:bg-slate-500 transition-colors shadow-sm text-sm"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
};

export default GuideModal;
