import React from 'react';
import {
  Settings,
  Sun,
  Moon,
  Monitor,
  Smartphone,
} from 'lucide-react';
import { SectionContainer, SubSection, StepGuide, KeyboardShortcut, TipBox } from '../ManualPrimitives';

const SettingsSection: React.FC = () => (
  <SectionContainer id="settings" title="설정 & 팁" icon={Settings}>
    <SubSection title="다크모드 설정">
      <div className="flex items-center gap-6 mb-4">
        <div className="flex gap-2">
          <div className="p-3 bg-white border-2 border-amber-400 rounded-lg shadow-sm cursor-pointer hover:scale-105 transition-transform">
            <Sun size={24} className="text-amber-500" />
            <p className="text-[10px] text-center mt-1 font-bold text-slate-600">라이트</p>
          </div>
          <div className="p-3 bg-slate-800 border-2 border-blue-400 rounded-lg shadow-sm cursor-pointer hover:scale-105 transition-transform">
            <Moon size={24} className="text-blue-400" />
            <p className="text-[10px] text-center mt-1 font-bold text-slate-300">다크</p>
          </div>
          <div className="p-3 bg-gradient-to-br from-white to-slate-800 border-2 border-slate-400 rounded-lg shadow-sm cursor-pointer hover:scale-105 transition-transform">
            <Monitor size={24} className="text-slate-500" />
            <p className="text-[10px] text-center mt-1 font-bold text-slate-500">시스템</p>
          </div>
        </div>
      </div>

      <StepGuide steps={[
        {
          title: '테마 버튼 찾기',
          desc: '좌측 사이드바 하단에 해/달 아이콘이 있습니다.',
        },
        {
          title: '클릭하여 전환',
          desc: '클릭할 때마다 라이트 → 다크 → 시스템 순으로 전환됩니다.',
          tip: '"시스템" 선택 시 기기의 설정(iOS 다크모드, Windows 야간모드 등)을 따릅니다.'
        }
      ]} />
    </SubSection>

    <SubSection title="키보드 단축키" highlight>
      <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
        데스크톱에서 키보드로 빠르게 조작할 수 있습니다. <strong>?</strong> 키를 누르면 단축키 도움말이 표시됩니다.
      </p>
      <div className="space-y-1">
        <KeyboardShortcut keys={['1', '~', '9']} desc="탭 전환 (사이드바 순서)" />
        <KeyboardShortcut keys={['N']} desc="새 작업 등록" />
        <KeyboardShortcut keys={['/']} desc="검색 포커스" />
        <KeyboardShortcut keys={['?']} desc="단축키 도움말" />
        <KeyboardShortcut keys={['Esc']} desc="모달/팝업 닫기" />
        <KeyboardShortcut keys={['↑', '↓']} desc="리스트 항목 이동" />
        <KeyboardShortcut keys={['Enter']} desc="선택한 항목 상세 보기" />
        <KeyboardShortcut keys={['Space']} desc="항목 선택/해제" />
        <KeyboardShortcut keys={['Ctrl', 'A']} desc="전체 선택" />
      </div>
    </SubSection>

    <SubSection title="PWA 설치 (앱처럼 사용하기)">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800/50">
          <div className="flex items-center gap-2 mb-2">
            <Smartphone size={18} className="text-blue-600 dark:text-blue-400" />
            <strong className="text-blue-800 dark:text-blue-200 text-sm">모바일 설치</strong>
          </div>
          <ol className="text-xs text-blue-700 dark:text-blue-300 space-y-1 list-decimal list-inside">
            <li>Chrome/Safari에서 앱 접속</li>
            <li>브라우저 메뉴(&#8942; 또는 공유) 클릭</li>
            <li>"홈 화면에 추가" 선택</li>
            <li>이름 확인 후 "추가" 클릭</li>
          </ol>
        </div>
        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-800/50">
          <div className="flex items-center gap-2 mb-2">
            <Monitor size={18} className="text-green-600 dark:text-green-400" />
            <strong className="text-green-800 dark:text-green-200 text-sm">PC 설치</strong>
          </div>
          <ol className="text-xs text-green-700 dark:text-green-300 space-y-1 list-decimal list-inside">
            <li>Chrome/Edge에서 앱 접속</li>
            <li>주소창 오른쪽 설치 아이콘(&#8853;) 클릭</li>
            <li>"설치" 버튼 클릭</li>
            <li>바탕화면/시작메뉴에서 실행</li>
          </ol>
        </div>
      </div>

      <TipBox type="success">
        <strong>PWA 설치 장점</strong><br/>
        &bull; 전체 화면으로 사용 (브라우저 UI 없음)<br/>
        &bull; 오프라인에서도 기본 기능 동작<br/>
        &bull; 앱 아이콘으로 빠른 접근<br/>
        &bull; 푸시 알림 지원 (향후 업데이트)
      </TipBox>
    </SubSection>

    <SubSection title="데이터 초기화 (주의!)">
      <TipBox type="warning">
        <strong>데이터 초기화는 되돌릴 수 없습니다!</strong><br/>
        실행 전 반드시 백업을 먼저 수행하세요.
      </TipBox>
      <p className="text-sm text-slate-600 dark:text-slate-300 mt-3">
        설정 → "데이터 관리" → "초기화" 버튼으로 모든 데이터를 삭제할 수 있습니다.
        확인 메시지가 두 번 표시되며, 두 번 모두 확인해야 초기화됩니다.
      </p>
    </SubSection>
  </SectionContainer>
);

export default SettingsSection;
