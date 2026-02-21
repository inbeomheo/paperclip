import React from 'react';
import {
  Package,
  List,
  Grid,
  Search,
  Filter,
  QrCode,
  Database,
  Upload,
  Download,
  Columns,
  CheckSquare,
  PanelLeftClose,
} from 'lucide-react';
import { SectionContainer, SubSection, StepGuide, FeatureCard, TipBox } from '../ManualPrimitives';

const InventorySection: React.FC = () => (
  <SectionContainer id="inventory" title="자재 현황" icon={Package}>
    <SubSection title="재고 목록 화면 구성">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200/60 dark:border-slate-600">
          <div className="flex items-center gap-2 mb-2">
            <List size={16} className="text-brand-500" />
            <span className="font-bold text-slate-800 dark:text-slate-100 text-sm">리스트 뷰</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            자재를 세로 목록으로 표시. 한 화면에 많은 항목을 볼 수 있어 빠른 탐색에 유용합니다.
          </p>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200/60 dark:border-slate-600">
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

    <SubSection title="Split View (분할 화면)">
      <div className="flex items-start gap-3 mb-3">
        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
          <PanelLeftClose size={18} />
        </div>
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            xl 이상 화면에서 자동 활성화됩니다. <strong>좌측에 자재 리스트</strong>, <strong>우측에 상세 패널</strong>이 동시에 표시되어
            리스트를 탐색하면서 바로 상세 정보를 확인할 수 있습니다.
          </p>
        </div>
      </div>
      <TipBox type="info">
        자재를 클릭하면 우측 패널에 상세 정보가 표시됩니다. 별도의 모달을 열 필요 없이 빠르게 확인하세요.
      </TipBox>
    </SubSection>

    <SubSection title="다중 선택 및 일괄 작업">
      <div className="flex items-start gap-3 mb-3">
        <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-600 dark:text-green-400">
          <CheckSquare size={18} />
        </div>
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            체크박스로 여러 자재를 선택한 후 하단 <strong>플로팅 바</strong>에서 일괄 작업을 수행할 수 있습니다.
          </p>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            <strong>단축키:</strong> Space로 선택, Ctrl+A로 전체 선택, ↑↓로 이동, Enter로 상세 보기
          </div>
        </div>
      </div>
    </SubSection>

    <SubSection title="컬럼 커스터마이징">
      <div className="flex items-start gap-3 mb-3">
        <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg text-purple-600 dark:text-purple-400">
          <Columns size={18} />
        </div>
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            테이블 헤더 영역의 <strong>컬럼 설정 버튼</strong>으로 표시할 열을 선택할 수 있습니다.
            카테고리, 위치, 거래처 등 필요한 정보만 표시하세요.
          </p>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            열 너비도 드래그로 조절 가능하며, 설정은 자동 저장됩니다.
            Shift+클릭으로 다중 열 정렬도 지원합니다.
          </div>
        </div>
      </div>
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
            <strong className="text-green-800 dark:text-green-200 text-sm">가져오기</strong>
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
            <strong className="text-blue-800 dark:text-blue-200 text-sm">내보내기</strong>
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
);

export default InventorySection;
