import React from 'react';
import {
  Activity,
  ShoppingCart,
  Package,
} from 'lucide-react';
import { SectionContainer, SubSection, StepGuide } from '../ManualPrimitives';

const ProcessSection: React.FC = () => (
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
);

export default ProcessSection;
