import React from 'react';
import {
  ShoppingCart,
  Clock,
  AlertTriangle,
  CheckCircle,
  Edit3,
  TrendingUp,
} from 'lucide-react';
import { SectionContainer, SubSection, StepGuide, TipBox } from '../ManualPrimitives';

const OrdersSection: React.FC = () => (
  <SectionContainer id="orders" title="발주 관리" icon={ShoppingCart}>
    <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
      자재 발주부터 입고 완료까지의 전체 프로세스를 관리합니다.
      <strong> 발주 대시보드</strong>에서 현재 상태를 한눈에 파악하고, 지연 발주를 즉시 확인하세요.
    </p>

    <SubSection title="발주 대시보드" highlight>
      <p className="text-sm mb-4">
        발주 관리 탭 상단에 표시되는 통계 카드로 현재 발주 상황을 요약합니다.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800/50">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
            <Clock size={18} />
          </div>
          <div>
            <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">활성 발주</h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              현재 진행 중인(입고 대기/부분 입고) 발주 건수
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800/50">
          <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg text-red-600 dark:text-red-400">
            <AlertTriangle size={18} />
          </div>
          <div>
            <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">지연 발주</h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              예상 입고일이 지났는데 아직 입고되지 않은 발주
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 p-4 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-800/50">
          <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-600 dark:text-green-400">
            <CheckCircle size={18} />
          </div>
          <div>
            <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">완료 발주</h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              입고가 완료된 발주 건수
            </p>
          </div>
        </div>
      </div>
    </SubSection>

    <SubSection title="발주 상태 흐름">
      <p className="text-sm mb-4">발주는 다음 순서로 상태가 변경됩니다.</p>
      <div className="flex flex-wrap items-center justify-center gap-2 text-sm mb-4">
        <span className="px-3 py-2 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 rounded-lg font-bold">PENDING</span>
        <TrendingUp size={16} className="text-slate-400" />
        <span className="px-3 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-lg font-bold">PARTIAL</span>
        <TrendingUp size={16} className="text-slate-400" />
        <span className="px-3 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg font-bold">COMPLETED</span>
      </div>
      <div className="space-y-2 text-sm">
        <div className="flex items-start gap-3">
          <span className="px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 rounded text-xs font-bold shrink-0">PENDING</span>
          <span className="text-slate-600 dark:text-slate-300">발주 등록 직후. 아직 입고가 시작되지 않은 상태</span>
        </div>
        <div className="flex items-start gap-3">
          <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded text-xs font-bold shrink-0">PARTIAL</span>
          <span className="text-slate-600 dark:text-slate-300">부분 입고 상태. 일부 수량만 입고된 경우</span>
        </div>
        <div className="flex items-start gap-3">
          <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded text-xs font-bold shrink-0">COMPLETED</span>
          <span className="text-slate-600 dark:text-slate-300">전량 입고 완료. 발주 수량만큼 모두 입고됨</span>
        </div>
      </div>
    </SubSection>

    <SubSection title="발주 등록하기">
      <StepGuide steps={[
        {
          title: '새 작업 버튼 클릭',
          desc: '발주 관리 화면 우측 상단의 "새 작업" 또는 키보드 단축키 N을 누릅니다.',
        },
        {
          title: '거래 유형: "발주" 선택',
          desc: '유형 선택에서 "발주"를 선택합니다.',
        },
        {
          title: '자재 선택 및 수량 입력',
          desc: '발주할 자재를 검색하여 선택하고, 발주 수량을 입력합니다. 여러 자재를 한 번에 추가할 수 있습니다.',
          tip: 'QR 스캔으로도 자재를 빠르게 추가할 수 있습니다.'
        },
        {
          title: '거래처 및 예상 입고일 입력',
          desc: '거래처를 선택하고, 예상 입고일을 설정합니다. 메모도 입력 가능합니다.',
          tip: '예상 입고일을 설정하면 지연 발주를 자동으로 추적합니다.'
        },
        {
          title: '저장',
          desc: '"저장" 버튼을 클릭하여 발주를 등록합니다. 대시보드의 "입고 대기" 수량이 증가합니다.',
        }
      ]} />
    </SubSection>

    <SubSection title="발주 수량 수정">
      <div className="flex items-start gap-3 mb-4">
        <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg text-amber-600 dark:text-amber-400">
          <Edit3 size={18} />
        </div>
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            발주 등록 후에도 수량을 수정할 수 있습니다. 단, <strong>이미 입고된 수량 이하로는 줄일 수 없습니다.</strong>
          </p>
        </div>
      </div>
      <StepGuide steps={[
        {
          title: '발주 목록에서 해당 건 선택',
          desc: '수정할 발주를 클릭하여 상세 화면을 엽니다.',
        },
        {
          title: '수량 수정 버튼 클릭',
          desc: 'Grid view 또는 Table view에서 수량 수정 버튼(연필 아이콘)을 클릭합니다.',
        },
        {
          title: '새 수량 입력 후 저장',
          desc: '수정할 수량을 입력합니다. 상태가 자동으로 재계산됩니다.',
          tip: '완료된 발주를 수정하면 경고 다이얼로그가 표시됩니다.'
        }
      ]} />
      <TipBox type="warning">
        <strong>수량 수정 제한:</strong> 이미 입고된 수량보다 적게 수정할 수 없습니다.
        예: 100개 발주, 60개 입고 완료 → 최소 60개까지만 수정 가능
      </TipBox>
    </SubSection>

    <SubSection title="부분 입고 처리">
      <StepGuide steps={[
        {
          title: '발주 목록에서 입고할 건 선택',
          desc: '입고 대기 또는 부분 입고 상태의 발주를 선택합니다.',
        },
        {
          title: '입고 처리 버튼 클릭',
          desc: '상세 화면에서 "입고 처리" 버튼을 클릭합니다.',
        },
        {
          title: '실제 입고 수량 입력',
          desc: '실제로 도착한 수량을 입력합니다. 발주 수량보다 적으면 부분 입고로 처리됩니다.',
          tip: '예: 100개 발주 중 50개 도착 → 50개 입력 → 상태: PARTIAL → 나머지 50개는 계속 대기'
        },
        {
          title: '성적서 첨부 (선택)',
          desc: '입고 시 성적서 PDF/이미지를 첨부할 수 있습니다. AI 분석도 가능합니다.',
        }
      ]} />
    </SubSection>

    <SubSection title="발주 이력 모달">
      <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
        각 발주 건을 클릭하면 <strong>발주 이력 모달</strong>이 열리며, 해당 발주의 전체 히스토리를 확인할 수 있습니다.
      </p>
      <ul className="space-y-2 text-sm">
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 발주일, 거래처, 발주 수량</li>
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 입고 이력 (날짜별 입고 수량)</li>
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 잔여 수량 및 상태 변경 내역</li>
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 첨부된 성적서 목록</li>
      </ul>
    </SubSection>
  </SectionContainer>
);

export default OrdersSection;
