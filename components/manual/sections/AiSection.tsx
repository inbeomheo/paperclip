import React from 'react';
import {
  Sparkles,
  FileText,
  CheckCircle,
} from 'lucide-react';
import { SectionContainer, SubSection, StepGuide, TipBox } from '../ManualPrimitives';

const AiSection: React.FC = () => (
  <SectionContainer id="ai" title="AI 성적서 분석" icon={Sparkles}>
    <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 rounded-2xl shadow-xl relative overflow-hidden mb-6">
        <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl -mr-12 -mt-12"></div>

        <div className="relative z-10 flex flex-col md:flex-row gap-6 items-center">
            <div className="flex-1 space-y-3">
                <div className="inline-flex items-center gap-2 bg-blue-500/20 border border-blue-400/30 px-2 py-0.5 rounded-full text-blue-300 text-[10px] font-bold">
                    <Sparkles size={10} /> Powered by Google Gemini
                </div>
                <h3 className="text-xl font-bold">Heat Number 자동 추출</h3>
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
          title: '결과 확인',
          desc: 'AI가 추출한 Heat No, Lot No가 자동으로 입력됩니다. 결과를 확인하고 필요시 수정합니다.',
          tip: '인식이 잘못된 경우 직접 수정할 수 있습니다.'
        },
        {
          title: '입고 완료',
          desc: '"입고 완료" 버튼으로 저장합니다. 성적서와 Heat No가 해당 입고 건에 연결됩니다.',
        }
      ]} />
    </SubSection>

    <SubSection title="성적서 관리 탭">
      <p className="text-sm mb-3">
        <strong>"성적서 관리"</strong> 메뉴에서 등록된 모든 성적서를 검색하고 조회할 수 있습니다.
      </p>
      <ul className="space-y-2 text-sm">
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> Heat No로 성적서 검색</li>
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 자재별 성적서 이력 조회</li>
        <li className="flex items-center gap-2"><CheckCircle size={16} className="text-brand-500 shrink-0"/> 성적서 파일 다운로드</li>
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

export default AiSection;
