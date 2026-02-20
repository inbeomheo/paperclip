import React from 'react';
import {
  Building2,
  Plus,
  Edit3,
  Trash2,
  Search,
  ShoppingCart,
  CheckCircle,
} from 'lucide-react';
import { SectionContainer, SubSection, StepGuide, TipBox } from '../ManualPrimitives';

const SuppliersSection: React.FC = () => (
  <SectionContainer id="suppliers" title="거래처 관리" icon={Building2}>
    <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
      자재를 공급하는 거래처 정보를 등록하고 관리합니다.
      거래처별 발주 현황을 확인하여 납품 상황을 추적하세요.
    </p>

    <SubSection title="거래처 등록" highlight>
      <StepGuide steps={[
        {
          title: '거래처 관리 메뉴 접속',
          desc: '좌측 사이드바에서 "거래처 관리"를 클릭합니다.',
        },
        {
          title: '새 거래처 추가',
          desc: '우측 상단의 "+" 버튼을 클릭하여 등록 양식을 엽니다.',
        },
        {
          title: '거래처 정보 입력',
          desc: '거래처명(필수), 사업자등록번호, 담당자, 연락처, 주소를 입력합니다.',
          tip: '사업자등록번호는 세금계산서 발행에 필요합니다.'
        },
        {
          title: '저장',
          desc: '"저장" 버튼을 클릭하여 거래처를 등록합니다.',
        }
      ]} />
    </SubSection>

    <SubSection title="거래처 수정 및 삭제">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800/50">
          <div className="flex items-center gap-2 mb-2">
            <Edit3 size={16} className="text-blue-600 dark:text-blue-400" />
            <strong className="text-blue-800 dark:text-blue-200 text-sm">수정</strong>
          </div>
          <p className="text-xs text-blue-700 dark:text-blue-300">
            거래처 목록에서 해당 거래처를 클릭하면 편집 모드로 전환됩니다.
            정보를 수정한 후 저장 버튼을 클릭하세요.
          </p>
        </div>
        <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800/50">
          <div className="flex items-center gap-2 mb-2">
            <Trash2 size={16} className="text-red-600 dark:text-red-400" />
            <strong className="text-red-800 dark:text-red-200 text-sm">삭제</strong>
          </div>
          <p className="text-xs text-red-700 dark:text-red-300">
            거래처 편집 화면에서 삭제 버튼을 클릭합니다.
            확인 메시지가 표시되며, 확인 시 영구 삭제됩니다.
          </p>
        </div>
      </div>
      <TipBox type="warning">
        거래처를 삭제해도 기존 발주/입고 이력의 거래처 정보는 유지됩니다.
        단, 새로운 거래에서는 해당 거래처를 선택할 수 없게 됩니다.
      </TipBox>
    </SubSection>

    <SubSection title="거래처별 발주 현황">
      <div className="flex items-start gap-3 mb-3">
        <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg text-purple-600 dark:text-purple-400">
          <ShoppingCart size={18} />
        </div>
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            각 거래처를 선택하면 해당 거래처에 대한 <strong>발주 현황 요약</strong>을 확인할 수 있습니다.
          </p>
        </div>
      </div>
      <ul className="space-y-2 text-sm">
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 총 발주 건수 및 금액</li>
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 입고 완료율</li>
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 진행 중인 발주 목록</li>
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 지연 발주 현황</li>
      </ul>
    </SubSection>

    <SubSection title="거래처 검색">
      <div className="flex items-start gap-3 mb-3">
        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
          <Search size={18} />
        </div>
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            거래처명, 담당자, 연락처로 검색할 수 있습니다.
            상단의 검색창에 키워드를 입력하면 실시간으로 필터링됩니다.
          </p>
        </div>
      </div>
    </SubSection>

    <SubSection title="엑셀 일괄 등록">
      <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
        여러 거래처를 한 번에 등록하고 싶다면 엑셀 가져오기 기능을 활용하세요.
      </p>
      <StepGuide steps={[
        {
          title: '"가져오기" 버튼 클릭',
          desc: '거래처 관리 화면 상단의 "가져오기" 버튼을 클릭합니다.',
        },
        {
          title: '템플릿 다운로드',
          desc: '"템플릿 다운로드"로 양식을 확인하고, 엑셀에서 거래처 정보를 작성합니다.',
        },
        {
          title: '파일 업로드 및 적용',
          desc: '작성한 엑셀 파일을 업로드하고, 미리보기 확인 후 "적용" 버튼을 클릭합니다.',
          tip: '기존 거래처와 이름이 동일한 경우 중복 경고가 표시됩니다.'
        }
      ]} />
    </SubSection>

    <TipBox type="info">
      자재 등록/편집 시 거래처를 선택하면 발주 시 기본 거래처로 자동 설정됩니다.
    </TipBox>
  </SectionContainer>
);

export default SuppliersSection;
