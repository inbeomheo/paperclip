import React from 'react';
import {
  LayoutDashboard,
  Activity,
  AlertTriangle,
  ShoppingCart,
  BarChart2,
  Sparkles,
  Zap,
} from 'lucide-react';
import { SectionContainer, SubSection, TipBox } from '../ManualPrimitives';

const DashboardSection: React.FC = () => (
  <SectionContainer id="dashboard" title="대시보드 & 현황" icon={LayoutDashboard}>
    <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
      앱을 켜자마자 <strong>프로젝트 진행률</strong>과 <strong>위험 요소</strong>를 직관적으로 파악할 수 있습니다.
      대시보드는 여러분의 현장 상황을 한눈에 보여주는 관제탑입니다.
    </p>

    <SubSection title="대시보드 카드 설명" highlight>
      <div className="space-y-4">
        <div className="flex items-start gap-4 p-4 bg-white dark:bg-slate-700 rounded-xl border border-slate-200/60 dark:border-slate-600">
          <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg text-orange-600 dark:text-orange-400">
            <Activity size={20} />
          </div>
          <div>
            <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-1">자재 투입 공정률</h4>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
              전체 계약 물량(Max Stock의 합계) 대비 현재 현장에 투입된(출고된) 물량의 비율입니다.
            </p>
            <div className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 p-2 rounded-lg font-mono">
              공정률 = (총 출고량 / 총 계획량) x 100%
            </div>
            <div className="mt-2 text-xs text-blue-600 dark:text-blue-400">
              <strong>예시:</strong> 파이프 계획 1000m, 출고 300m → 공정률 30%
            </div>
          </div>
        </div>

        <div className="flex items-start gap-4 p-4 bg-white dark:bg-slate-700 rounded-xl border border-slate-200/60 dark:border-slate-600">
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

        <div className="flex items-start gap-4 p-4 bg-white dark:bg-slate-700 rounded-xl border border-slate-200/60 dark:border-slate-600">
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

        <div className="flex items-start gap-4 p-4 bg-white dark:bg-slate-700 rounded-xl border border-slate-200/60 dark:border-slate-600">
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

    <SubSection title="AI 인사이트 카드">
      <div className="flex items-start gap-4 p-4 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-xl border border-purple-200 dark:border-purple-800/50 mb-4">
        <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg text-purple-600 dark:text-purple-400">
          <Sparkles size={20} />
        </div>
        <div>
          <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-1">AI 인사이트</h4>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
            데이터를 분석하여 <strong>재고 부족 예측</strong>, <strong>발주 추천</strong>, <strong>이상 패턴 감지</strong> 등
            실시간 인사이트를 제공합니다.
          </p>
          <div className="text-xs text-purple-600 dark:text-purple-400">
            충분한 데이터가 쌓이면 자동으로 활성화됩니다.
          </div>
        </div>
      </div>
    </SubSection>

    <SubSection title="Quick Actions (빠른 실행)">
      <div className="flex items-start gap-4 p-4 bg-white dark:bg-slate-700 rounded-xl border border-slate-200/60 dark:border-slate-600 mb-4">
        <div className="p-2 bg-brand-100 dark:bg-brand-900/30 rounded-lg text-brand-600 dark:text-brand-400">
          <Zap size={20} />
        </div>
        <div>
          <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-1">Quick Actions 카드</h4>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            대시보드 하단의 Quick Actions 카드에서 자주 사용하는 작업을 바로 실행할 수 있습니다.
            새 발주 등록, 입고 처리, 출고 처리 등을 한 번의 클릭으로 시작하세요.
          </p>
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
);

export default DashboardSection;
