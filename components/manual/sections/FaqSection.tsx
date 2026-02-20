import React from 'react';
import {
  HelpCircle,
  AlertTriangle,
  RefreshCw,
  Shield,
} from 'lucide-react';
import { SectionContainer, SubSection, FAQItem } from '../ManualPrimitives';

const FaqSection: React.FC = () => (
  <SectionContainer id="faq" title="자주 묻는 질문 (FAQ)" icon={HelpCircle}>
    <div className="space-y-3">
      <FAQItem
        q="재고가 마이너스(-)로 표시됩니다. 왜 그런가요?"
        a="출고 수량이 입고 수량보다 많은 경우입니다. 입고 기록이 누락되었거나, 초기 재고 설정이 잘못되었을 수 있습니다. 해당 자재의 트랜잭션 내역을 확인하고, 누락된 입고 건을 추가하거나 초기 수량을 조정하세요."
      />
      <FAQItem
        q="클라우드 연결 후에도 다른 기기에서 데이터가 안 보여요."
        a="1) 두 기기 모두 같은 프로젝트에 연결되어 있는지 확인하세요. 2) 새로고침(당겨서 새로고침 또는 F5)을 해보세요. 3) 인터넷 연결 상태를 확인하세요. 4) 앱을 완전히 종료 후 다시 실행해보세요."
      />
      <FAQItem
        q="QR 코드가 인식되지 않아요."
        a="1) 카메라 권한이 허용되어 있는지 확인하세요. 2) QR 코드가 깨끗하고 조명이 충분한지 확인하세요. 3) 카메라와 QR 코드 사이 거리를 조절해보세요 (약 10-30cm 권장). 4) 다른 QR 스캐너 앱으로 코드 자체가 유효한지 테스트해보세요."
      />
      <FAQItem
        q="AI 분석 결과가 정확하지 않아요."
        a="AI 분석 정확도는 문서 품질에 따라 달라집니다. 1) 고해상도 스캔/촬영을 권장합니다. 2) PDF 파일이 이미지보다 인식률이 높습니다. 3) 문서가 기울어지지 않게 촬영하세요. 4) 분석 결과는 항상 확인 후 필요시 수동 수정하세요."
      />
      <FAQItem
        q="실수로 데이터를 삭제했어요. 복구할 수 있나요?"
        a="삭제된 항목은 '휴지통'에 30일간 보관됩니다. 설정 → '휴지통'에서 삭제된 항목을 확인하고 복원할 수 있습니다. 30일이 지나면 영구 삭제됩니다."
      />
      <FAQItem
        q="엑셀 가져오기 시 오류가 발생해요."
        a="1) 먼저 '템플릿 다운로드'로 정확한 양식을 확인하세요. 2) 필수 항목(품목명 등)이 비어있지 않은지 확인하세요. 3) 숫자 필드에 문자가 입력되지 않았는지 확인하세요. 4) 파일 형식이 .xlsx인지 확인하세요(.xls 미지원)."
      />
      <FAQItem
        q="앱이 느려졌어요. 어떻게 해야 하나요?"
        a="1) 브라우저 캐시를 삭제해보세요 (Ctrl+Shift+Delete). 2) 불필요한 브라우저 탭을 닫으세요. 3) 앱을 완전히 종료 후 다시 시작하세요. 4) 데이터가 많은 경우 필터링을 활용하세요. 5) 오래된 트랜잭션은 주기적으로 정리(내보내기 후 삭제)하는 것을 권장합니다."
      />
      <FAQItem
        q="모바일에서 간편하게 재고만 확인하고 싶어요."
        a="URL 뒤에 /m을 붙여 모바일 조회 모드로 접속하세요. 터치에 최적화된 간편한 인터페이스로 재고를 빠르게 검색하고 확인할 수 있습니다. 단, 조회 전용이므로 데이터 수정은 전체 모드에서 진행하세요."
      />
      <FAQItem
        q="키보드 단축키가 동작하지 않아요."
        a="1) 검색창이나 입력 필드에 포커스가 있으면 단축키가 동작하지 않을 수 있습니다. ESC를 눌러 포커스를 해제하세요. 2) 모달이 열려 있으면 일부 단축키가 비활성화됩니다. 3) ? 키를 눌러 사용 가능한 단축키 목록을 확인하세요."
      />
      <FAQItem
        q="발주와 입고의 수량이 다를 때 어떻게 처리하나요?"
        a="부분 입고를 사용하세요. 예: 100개 발주, 80개 도착 → 입고 처리 시 80개만 입력. 나머지 20개는 '입고 대기' 상태로 유지됩니다. 추후 나머지가 도착하면 추가 입고 처리하면 됩니다."
      />
    </div>

    <SubSection title="문제 해결 가이드">
      <div className="space-y-4">
        <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800/50">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={16} className="text-red-600 dark:text-red-400" />
            <strong className="text-red-800 dark:text-red-200 text-sm">앱이 로딩되지 않을 때</strong>
          </div>
          <ol className="text-xs text-red-700 dark:text-red-300 space-y-1 list-decimal list-inside">
            <li>인터넷 연결 확인</li>
            <li>브라우저 캐시 삭제 (Ctrl+Shift+Delete)</li>
            <li>다른 브라우저로 시도</li>
            <li>PWA 앱 삭제 후 재설치</li>
          </ol>
        </div>

        <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800/50">
          <div className="flex items-center gap-2 mb-2">
            <RefreshCw size={16} className="text-amber-600 dark:text-amber-400" />
            <strong className="text-amber-800 dark:text-amber-200 text-sm">데이터가 동기화되지 않을 때</strong>
          </div>
          <ol className="text-xs text-amber-700 dark:text-amber-300 space-y-1 list-decimal list-inside">
            <li>페이지 새로고침 (F5 또는 당겨서 새로고침)</li>
            <li>클라우드 연결 상태 확인 (사이드바 아이콘)</li>
            <li>로그아웃 후 다시 연결</li>
            <li>다른 기기에서 동일한 계정으로 로그인 확인</li>
          </ol>
        </div>

        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800/50">
          <div className="flex items-center gap-2 mb-2">
            <Shield size={16} className="text-blue-600 dark:text-blue-400" />
            <strong className="text-blue-800 dark:text-blue-200 text-sm">권한 문제 (카메라, 알림 등)</strong>
          </div>
          <ol className="text-xs text-blue-700 dark:text-blue-300 space-y-1 list-decimal list-inside">
            <li>브라우저 주소창 왼쪽 자물쇠 아이콘 클릭</li>
            <li>"사이트 설정" 또는 "권한" 선택</li>
            <li>카메라/알림 등 필요한 권한 "허용"으로 변경</li>
            <li>페이지 새로고침</li>
          </ol>
        </div>
      </div>
    </SubSection>
  </SectionContainer>
);

export default FaqSection;
