import React from 'react';
import { Zap, CheckCircle } from 'lucide-react';
import { SectionContainer, SubSection, StepGuide, TipBox } from '../ManualPrimitives';

const GettingStartedSection: React.FC = () => (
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

    <SubSection title="모바일 조회 모드 (/m)">
      <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
        URL 뒤에 <strong>/m</strong>을 붙이면 <strong>모바일 전용 간편 조회 모드</strong>로 접속됩니다.
        현장에서 스마트폰으로 재고를 빠르게 확인할 때 사용하세요.
      </p>
      <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 자재 검색 및 재고 조회</li>
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 터치 최적화 인터페이스</li>
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 가볍고 빠른 로딩</li>
      </ul>
      <TipBox type="info">
        조회 전용 모드이므로 데이터 수정은 불가합니다. 등록/수정은 데스크톱 또는 전체 모드를 사용하세요.
      </TipBox>
    </SubSection>

    <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white p-6 rounded-2xl shadow-card">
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
);

export default GettingStartedSection;
