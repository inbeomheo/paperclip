import React from 'react';
import {
  BarChart3,
  Zap,
  ArrowRight,
} from 'lucide-react';
import { SectionContainer, SubSection, StepGuide, TipBox } from '../ManualPrimitives';

const QuantitySection: React.FC = () => (
  <SectionContainer id="quantity" title="물량 현황 (NEW)" icon={BarChart3}>
    <div className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white p-6 rounded-2xl shadow-card relative overflow-hidden mb-6">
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
            <tr className="border-b border-slate-200/60 dark:border-slate-700">
              <td className="py-3 font-medium text-slate-800 dark:text-slate-100">계획</td>
              <td className="py-3">프로젝트 전체에서 필요한 총 물량. 계약 물량과 동일합니다.</td>
              <td className="py-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 px-2 rounded">= Max Stock</td>
            </tr>
            <tr className="border-b border-slate-200/60 dark:border-slate-700">
              <td className="py-3 font-medium text-cyan-600 dark:text-cyan-400">기초</td>
              <td className="py-3">
                프로젝트 시작 시점의 재고량. 이전 프로젝트에서 넘어온 재고 또는 초기 보유량입니다.
                <div className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                  &#9888;&#65039; 음수(-)가 표시되면 데이터 오류 가능성이 있습니다.
                </div>
              </td>
              <td className="py-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 px-2 rounded">= 현재고 + 사용 - 입고</td>
            </tr>
            <tr className="border-b border-slate-200/60 dark:border-slate-700">
              <td className="py-3 font-medium text-purple-600 dark:text-purple-400">발주</td>
              <td className="py-3">해당 자재를 발주한 총 수량. 아직 도착하지 않은 물량도 포함됩니다.</td>
              <td className="py-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 px-2 rounded">{`= \u03A3 발주 트랜잭션`}</td>
            </tr>
            <tr className="border-b border-slate-200/60 dark:border-slate-700">
              <td className="py-3 font-medium text-blue-600 dark:text-blue-400">입고</td>
              <td className="py-3">실제로 창고에 입고된 총 수량. 검수 완료된 물량입니다.</td>
              <td className="py-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 px-2 rounded">{`= \u03A3 입고 트랜잭션`}</td>
            </tr>
            <tr className="border-b border-slate-200/60 dark:border-slate-700">
              <td className="py-3 font-medium text-orange-600 dark:text-orange-400">사용</td>
              <td className="py-3">현장에 불출(출고)된 총 수량. 실제로 공사에 투입된 물량입니다.</td>
              <td className="py-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 px-2 rounded">{`= \u03A3 출고 트랜잭션`}</td>
            </tr>
            <tr className="border-b border-slate-200/60 dark:border-slate-700">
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
              <td className="py-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 px-2 rounded">{`= (사용 \u00F7 계획) \u00D7 100`}</td>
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
);

export default QuantitySection;
