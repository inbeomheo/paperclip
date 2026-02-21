import React from 'react';
import {
  FileText,
  Sparkles,
  Search,
  Grid,
  List,
  CheckCircle,
  AlertCircle,
  Zap,
} from 'lucide-react';
import { SectionContainer, SubSection, StepGuide, TipBox } from '../ManualPrimitives';

const DocumentsSection: React.FC = () => (
  <SectionContainer id="documents" title="성적서 관리" icon={FileText}>
    <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 rounded-2xl shadow-card relative overflow-hidden mb-6">
      <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl -mr-12 -mt-12"></div>
      <div className="relative z-10 flex flex-col md:flex-row gap-6 items-center">
        <div className="flex-1 space-y-3">
          <div className="inline-flex items-center gap-2 bg-blue-500/20 border border-blue-400/30 px-2 py-0.5 rounded-full text-blue-300 text-[10px] font-bold">
            <Sparkles size={10} /> Powered by Google Gemini
          </div>
          <h3 className="text-xl font-bold">AI 성적서 자동 분석</h3>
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

    <SubSection title="성적서 라이브러리" highlight>
      <p className="text-sm mb-4">
        등록된 모든 성적서를 한곳에서 관리합니다. 테이블 뷰와 그리드 뷰를 전환하여 사용하세요.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200/60 dark:border-slate-600">
          <div className="flex items-center gap-2 mb-2">
            <List size={16} className="text-brand-500" />
            <span className="font-bold text-slate-800 dark:text-slate-100 text-sm">테이블 뷰</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            성적서를 목록 형태로 표시. Heat No, 자재명, 등록일, 거래처 등 상세 정보를 한눈에 확인합니다.
          </p>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200/60 dark:border-slate-600">
          <div className="flex items-center gap-2 mb-2">
            <Grid size={16} className="text-brand-500" />
            <span className="font-bold text-slate-800 dark:text-slate-100 text-sm">그리드 뷰</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            성적서를 카드 형태로 표시. 썸네일 미리보기와 함께 시각적으로 관리합니다.
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3">
        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
          <Search size={16} />
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          <strong>검색:</strong> Heat No, 자재명, 규격 등으로 성적서를 빠르게 찾을 수 있습니다.
        </p>
      </div>
    </SubSection>

    <SubSection title="미등록 성적서 관리">
      <div className="flex items-start gap-3 mb-3">
        <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg text-amber-600 dark:text-amber-400">
          <AlertCircle size={18} />
        </div>
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            입고 시 성적서가 첨부되지 않은 자재를 자동으로 감지하여 <strong>"미등록 성적서"</strong> 목록에 표시합니다.
            이를 통해 누락된 성적서를 추적하고 관리할 수 있습니다.
          </p>
        </div>
      </div>
      <ul className="space-y-2 text-sm">
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 미등록 자재 목록 자동 생성</li>
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 해당 자재 클릭 시 바로 성적서 등록 가능</li>
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 등록 완료 시 목록에서 자동 제거</li>
      </ul>
    </SubSection>

    <SubSection title="AI 분석 사용 방법">
      <StepGuide steps={[
        {
          title: '입고 처리 시작',
          desc: '발주 건을 선택하여 입고 처리 화면으로 이동합니다.',
        },
        {
          title: '성적서 파일 첨부',
          desc: '"성적서 첨부" 버튼을 클릭하고 PDF 또는 이미지(JPG, PNG) 파일을 선택합니다.',
          tip: 'PDF가 가장 정확한 결과를 제공합니다. 스캔 품질이 좋을수록 인식률이 높아집니다.'
        },
        {
          title: 'AI 분석 버튼 클릭',
          desc: '파일 첨부 후 나타나는 "AI 분석" 버튼을 클릭합니다.',
        },
        {
          title: '결과 확인 및 수정',
          desc: 'AI가 추출한 Heat No, Lot No가 자동으로 입력됩니다. 결과를 확인하고 필요시 수정합니다.',
          tip: '인식이 잘못된 경우 직접 수정할 수 있습니다.'
        },
        {
          title: '입고 완료',
          desc: '"입고 완료" 버튼으로 저장합니다. 성적서와 Heat No가 해당 입고 건에 연결됩니다.',
        }
      ]} />
    </SubSection>

    <SubSection title="간편 등록 모드">
      <div className="flex items-start gap-3 mb-3">
        <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-600 dark:text-green-400">
          <Zap size={18} />
        </div>
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            성적서 관리 탭에서 직접 성적서를 등록할 수도 있습니다.
            자재를 선택하고 성적서 파일을 첨부하면 바로 라이브러리에 추가됩니다.
          </p>
        </div>
      </div>
    </SubSection>

    <SubSection title="성적서 조회 기능">
      <ul className="space-y-2 text-sm">
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> Heat No로 성적서 검색</li>
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 자재별 성적서 이력 조회</li>
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 성적서 파일 다운로드 및 미리보기</li>
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 클라우드 연결 시 팀 전체 공유</li>
      </ul>
    </SubSection>

    <TipBox type="info">
      <strong>AI 분석이 작동하지 않나요?</strong><br/>
      1. 인터넷 연결 확인 (AI 분석은 온라인 필요)<br/>
      2. 파일 크기 확인 (10MB 이하 권장)<br/>
      3. 파일 형식 확인 (PDF, JPG, PNG 지원)
    </TipBox>
  </SectionContainer>
);

export default DocumentsSection;
