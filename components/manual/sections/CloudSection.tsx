import React from 'react';
import {
  Cloud,
  HardDrive,
  Download,
  Upload,
  WifiOff,
} from 'lucide-react';
import { SectionContainer, SubSection, StepGuide, TipBox } from '../ManualPrimitives';

const CloudSection: React.FC = () => (
  <SectionContainer id="cloud" title="클라우드 & 팀 협업" icon={Cloud}>
    <SubSection title="클라우드 연결 설정">
      <StepGuide steps={[
        {
          title: '클라우드 연결 버튼 클릭',
          desc: '좌측 사이드바 하단의 "클라우드" 아이콘 또는 설정에서 "클라우드 연결"을 클릭합니다.',
        },
        {
          title: '연결 방식 선택',
          desc: '새 프로젝트 생성 또는 기존 프로젝트 참여 중 선택합니다.',
        },
        {
          title: '(새 프로젝트) 프로젝트 이름 설정',
          desc: '프로젝트 이름을 입력하고 "생성" 버튼을 클릭합니다.',
          tip: '프로젝트명은 나중에 변경할 수 있습니다.'
        },
        {
          title: '(기존 참여) QR 스캔 또는 코드 입력',
          desc: '관리자가 공유한 QR 코드를 스캔하거나, 초대 코드를 직접 입력합니다.',
        },
        {
          title: '연결 완료',
          desc: '연결이 완료되면 모든 데이터가 실시간으로 동기화됩니다.',
          tip: '클라우드 아이콘이 활성화(색상 변경)되면 연결 성공!'
        }
      ]} />
    </SubSection>

    <SubSection title="팀원 초대하기">
      <StepGuide steps={[
        {
          title: '설정 → 팀 관리',
          desc: '좌측 메뉴 하단의 "설정" → "팀 관리" 탭으로 이동합니다.',
        },
        {
          title: '초대 QR 코드 생성',
          desc: '"팀원 초대" 버튼을 클릭하면 QR 코드가 생성됩니다.',
        },
        {
          title: 'QR 코드 공유',
          desc: '생성된 QR 코드를 팀원에게 보여주거나 캡처해서 전송합니다.',
          tip: 'QR 코드는 일정 시간 후 만료됩니다. 필요시 새로 생성하세요.'
        },
        {
          title: '팀원의 QR 스캔',
          desc: '팀원이 앱에서 "클라우드 연결" → "QR 스캔 로그인"으로 스캔합니다.',
        },
        {
          title: '팀원 목록 확인',
          desc: '팀 관리에서 연결된 팀원 목록을 확인할 수 있습니다.',
        }
      ]} />
    </SubSection>

    <SubSection title="데이터 백업 & 복원">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-800/50">
          <div className="flex items-center gap-2 mb-3">
            <HardDrive size={18} className="text-green-600 dark:text-green-400" />
            <strong className="text-green-800 dark:text-green-200">자동 백업</strong>
          </div>
          <ul className="text-xs text-green-700 dark:text-green-300 space-y-1">
            <li>• 매일 자동으로 로컬 백업 생성</li>
            <li>• 최근 7일간의 백업 보관</li>
            <li>• 브라우저 저장소에 안전하게 보관</li>
          </ul>
        </div>
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800/50">
          <div className="flex items-center gap-2 mb-3">
            <Download size={18} className="text-blue-600 dark:text-blue-400" />
            <strong className="text-blue-800 dark:text-blue-200">수동 백업</strong>
          </div>
          <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-1">
            <li>• 설정 → "데이터 백업" 클릭</li>
            <li>• JSON 파일로 전체 데이터 다운로드</li>
            <li>• 외부 저장소에 보관 권장</li>
          </ul>
        </div>
      </div>

      <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-xl border border-purple-200 dark:border-purple-800/50">
        <div className="flex items-center gap-2 mb-3">
          <Upload size={18} className="text-purple-600 dark:text-purple-400" />
          <strong className="text-purple-800 dark:text-purple-200">데이터 복원</strong>
        </div>
        <ol className="text-xs text-purple-700 dark:text-purple-300 space-y-1 list-decimal list-inside">
          <li>설정 → "데이터 복원" 클릭</li>
          <li>백업 JSON 파일 선택</li>
          <li>버전 호환성 자동 확인</li>
          <li>"복원" 버튼 클릭</li>
        </ol>
        <TipBox type="warning">
          복원 시 현재 데이터가 덮어쓰기됩니다. 중요한 데이터는 먼저 백업하세요!
        </TipBox>
      </div>
    </SubSection>

    <SubSection title="오프라인 모드">
      <div className="flex items-start gap-4 mb-4">
        <div className="p-3 bg-slate-100 dark:bg-slate-700 rounded-xl">
          <WifiOff size={24} className="text-slate-500 dark:text-slate-400" />
        </div>
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
            인터넷 연결이 끊어져도 기본 기능은 계속 사용할 수 있습니다.
            연결이 복구되면 자동으로 데이터가 동기화됩니다.
          </p>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <strong>오프라인에서 가능:</strong> 재고 조회, 입출고 기록, 검색<br/>
            <strong>온라인 필요:</strong> AI 분석, 클라우드 동기화, 팀원 초대
          </div>
        </div>
      </div>
    </SubSection>
  </SectionContainer>
);

export default CloudSection;
