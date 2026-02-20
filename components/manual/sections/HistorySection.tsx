import React from 'react';
import {
  ClipboardList,
  Search,
  Calendar,
  Paperclip,
  Edit3,
  Trash2,
  ShoppingCart,
  Package,
  Activity,
  ArrowRight,
} from 'lucide-react';
import { SectionContainer, SubSection, StepGuide, TipBox } from '../ManualPrimitives';

const HistorySection: React.FC = () => (
  <SectionContainer id="history" title="입출고 이력" icon={ClipboardList}>
    <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
      모든 발주/입고/출고/이동/반납 기록을 조회하고 관리합니다.
      필터와 검색으로 원하는 이력을 빠르게 찾을 수 있습니다.
    </p>

    <SubSection title="발주 → 입고 → 출고 프로세스" highlight>
      <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
        자재는 <strong>발주 → 입고 → 출고</strong> 3단계 프로세스를 거칩니다.
        각 단계를 정확히 기록하면 완벽한 재고 추적이 가능합니다.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-5 rounded-xl border border-blue-200 dark:border-blue-800/50 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity"><ShoppingCart size={48} /></div>
          <div className="text-blue-600 dark:text-blue-400 font-black text-3xl mb-1">01</div>
          <h4 className="font-bold text-slate-800 dark:text-slate-100 text-base mb-1">발주</h4>
          <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">자재가 필요할 때 발주를 등록합니다.</p>
          <div className="text-xs p-2 bg-blue-100 dark:bg-blue-900/40 rounded-lg text-blue-700 dark:text-blue-300">
            <strong>재고 영향:</strong> 변화 없음<br/>
            <strong>상태:</strong> "입고 대기"로 표시
          </div>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 p-5 rounded-xl border border-emerald-200 dark:border-emerald-800/50 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity"><Package size={48} /></div>
          <div className="text-emerald-600 dark:text-emerald-400 font-black text-3xl mb-1">02</div>
          <h4 className="font-bold text-slate-800 dark:text-slate-100 text-base mb-1">입고</h4>
          <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">물건이 도착하면 입고 처리합니다.</p>
          <div className="text-xs p-2 bg-emerald-100 dark:bg-emerald-900/40 rounded-lg text-emerald-700 dark:text-emerald-300">
            <strong>재고 영향:</strong> 재고 증가 ↑<br/>
            <strong>추가:</strong> 성적서 첨부 가능
          </div>
        </div>
        <div className="bg-brand-50 dark:bg-brand-900/20 p-5 rounded-xl border border-brand-200 dark:border-brand-800/50 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity"><Activity size={48} /></div>
          <div className="text-brand-600 dark:text-brand-400 font-black text-3xl mb-1">03</div>
          <h4 className="font-bold text-slate-800 dark:text-slate-100 text-base mb-1">출고</h4>
          <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">현장으로 자재를 불출합니다.</p>
          <div className="text-xs p-2 bg-brand-100 dark:bg-brand-900/40 rounded-lg text-brand-700 dark:text-brand-300">
            <strong>재고 영향:</strong> 재고 감소 ↓<br/>
            <strong>추가:</strong> 공정률에 반영
          </div>
        </div>
      </div>
      <div className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-xl">
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
          <span className="px-3 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-lg font-bold">발주</span>
          <ArrowRight size={16} className="text-slate-400" />
          <span className="px-3 py-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-lg font-bold">입고</span>
          <ArrowRight size={16} className="text-slate-400" />
          <span className="px-3 py-2 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 rounded-lg font-bold">출고</span>
          <ArrowRight size={16} className="text-slate-400" />
          <span className="px-3 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg font-bold">공정률 반영</span>
        </div>
      </div>
    </SubSection>

    <SubSection title="이력 조회 및 필터">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
          <div className="flex items-center gap-2 mb-2">
            <Search size={16} className="text-brand-500" />
            <strong className="text-slate-800 dark:text-slate-100 text-sm">검색</strong>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            자재명, 규격, 거래처, 메모 등으로 이력을 검색합니다. 실시간으로 필터링됩니다.
          </p>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
          <div className="flex items-center gap-2 mb-2">
            <Calendar size={16} className="text-brand-500" />
            <strong className="text-slate-800 dark:text-slate-100 text-sm">날짜/타입 필터</strong>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            날짜 범위, 거래 타입(발주/입고/출고/이동/반납), 거래처별로 필터링할 수 있습니다.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg text-center">
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">발주</div>
          <div className="text-xs text-slate-500 dark:text-slate-400">거래처에 주문</div>
        </div>
        <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg text-center">
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">입고</div>
          <div className="text-xs text-slate-500 dark:text-slate-400">자재 수령</div>
        </div>
        <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg text-center">
          <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">출고</div>
          <div className="text-xs text-slate-500 dark:text-slate-400">현장 투입</div>
        </div>
      </div>
    </SubSection>

    <SubSection title="캘린더 뷰">
      <div className="flex items-start gap-3 mb-3">
        <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg text-purple-600 dark:text-purple-400">
          <Calendar size={18} />
        </div>
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            이력 화면 상단의 <strong>캘린더 토글 버튼</strong>을 클릭하면 날짜별로 이력을 달력 형태로 확인할 수 있습니다.
            특정 날짜를 클릭하면 해당 날짜의 이력만 필터링됩니다.
          </p>
        </div>
      </div>
    </SubSection>

    <SubSection title="첨부파일 관리">
      <div className="flex items-start gap-3 mb-3">
        <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-600 dark:text-green-400">
          <Paperclip size={18} />
        </div>
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            각 이력 항목에 <strong>사진, 영수증, 성적서</strong> 등 파일을 첨부할 수 있습니다.
            첨부파일 아이콘을 클릭하면 갤러리 모달에서 모든 첨부파일을 확인하고 다운로드할 수 있습니다.
          </p>
        </div>
      </div>
      <TipBox type="info">
        지원 형식: PDF, JPG, PNG (각 파일 10MB 이하 권장). 클라우드 연결 시 Firebase Storage에 자동 업로드됩니다.
      </TipBox>
    </SubSection>

    <SubSection title="인라인 메모 편집">
      <div className="flex items-start gap-3 mb-3">
        <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg text-amber-600 dark:text-amber-400">
          <Edit3 size={18} />
        </div>
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            이력 테이블에서 메모(노트) 셀을 직접 클릭하여 내용을 수정할 수 있습니다.
            별도의 편집 모달 없이 바로 수정 후 자동 저장됩니다.
          </p>
        </div>
      </div>
    </SubSection>

    <SubSection title="다중 선택 삭제">
      <div className="flex items-start gap-3 mb-3">
        <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg text-red-600 dark:text-red-400">
          <Trash2 size={18} />
        </div>
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            여러 이력을 한 번에 삭제할 수 있습니다. 체크박스로 항목을 선택한 후 하단의 <strong>플로팅 바</strong>에서 삭제 버튼을 클릭하세요.
          </p>
        </div>
      </div>
      <StepGuide steps={[
        {
          title: '항목 선택',
          desc: '각 행의 체크박스를 클릭하거나, Ctrl+A로 전체 선택합니다.',
        },
        {
          title: '플로팅 바 확인',
          desc: '하단에 선택된 항목 수와 함께 작업 버튼이 표시됩니다.',
        },
        {
          title: '삭제 실행',
          desc: '삭제 버튼 클릭 후 확인 메시지에서 "삭제"를 선택합니다.',
          tip: '삭제된 이력은 되돌릴 수 없으므로 신중하게 선택하세요.'
        }
      ]} />
      <TipBox type="warning">
        이력 삭제 시 해당 거래로 인한 재고 변동도 함께 되돌려집니다. 재고 수량이 자동으로 재계산됩니다.
      </TipBox>
    </SubSection>
  </SectionContainer>
);

export default HistorySection;
