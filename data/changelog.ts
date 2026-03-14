// 앱 버전 정보 및 업데이트 내역
export const APP_VERSION = '2.4.0';

export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  type: 'feature' | 'fix' | 'improve' | 'breaking';
  changes: string[];
}

export const changelog: ChangelogEntry[] = [
  {
    version: '2.4.0',
    date: '2026-03-14',
    title: '전체 검토 기반 보안·성능·접근성 개선',
    type: 'improve',
    changes: [
      'API 키 보안 강화 — 환경변수 우선, sessionStorage 전환, localStorage 레거시 자동 마이그레이션',
      'Supabase 구독 자동 재연결 — exponential backoff (최대 5회, 1~30초)',
      'Supabase 초기화 실패 시 Toast 알림 및 로컬 모드 자동 전환',
      '입력 검증 강화 — 자재명/규격 길이 제한, 수량 숫자 검증, 이메일 형식, 파일 MIME 타입 검증',
      '에러 메시지 표준화 — 17개 에러 코드 한글 메시지 맵, 영문 코드 UI 노출 방지',
      '폼 접근성 개선 — label/htmlFor 연결, aria-required, role="alert" (4개 주요 모달)',
      'React.memo 적용 — 6개 대형 탭 컴포넌트 불필요 리렌더링 방지',
      'InventoryList UI 상태 useReducer 통합 — 15개 useState → 1개 리듀서',
      'ErrorBoundary + TabLoadingFallback — 탭 로드 실패 시 에러 UI 및 재시도 버튼',
      '다크모드 WCAG AA 대비 개선 — 80건+ 색상 조정 (텍스트/placeholder 가독성 향상)',
      '테이블 컬럼 리사이즈 개선 — 고정 컬럼(체크박스/카테고리/보관위치/거래처), 더블클릭 자동 맞춤, 경계선 핸들',
      '레거시 데드코드 정리 — hooks/app/ 미사용 파일 3개 삭제',
    ]
  },
  {
        version: '2.3.0',
        date: '2026-03-09',
        title: '전체 물량 업데이트 기능 및 코드 개선',
        type: 'feature',
        changes: [
                '전체 물량 업데이트 모달 컴포넌트 추가',
                '전체 물량 업데이트 엑셀 파싱/매칭 유틸 추가',
                '전체 물량 업데이트 기능 + 내보내기 발주량 컬럼 추가',
                '전체 물량 업데이트 모달에 엑셀 템플릿 다운로드 추가',
                '물량 템플릿 다운로드 revokeURL 타이밍/에러 핸들링 수정',
                '코드리뷰 12건 수정 — DataTable 코어, 접근성, SQL 멱등성, 클린업',
                'import 시 같은 materialId 중복 삽입 버그 수정',
              ]
  },
  {
    version: '2.2.1',
    date: '2026-02-24',
    title: '재고 정합성 · 안정성 버그 수정',
    type: 'fix',
    changes: [
      '거래 삭제/편집 시 재고가 되돌려지지 않던 이중 계산 버그 수정',
      '클라우드 모드 일괄 가져오기 시 자재 수량 미반영 버그 수정',
      '로컬 백업 복원 시 await 누락으로 완료 전 반환되던 문제 수정',
      '발주 입고 처리 클라우드 쓰기를 순차 실행으로 변경 (부분 실패 추적 가능)',
      '미사용 Lucide 아이콘 15개 제거 (InventoryList, Dashboard)',
      '거래처 검색 필터에 useMemo 적용 (불필요한 재계산 방지)',
    ]
  },
  {
    version: '2.2.0',
    date: '2026-02-24',
    title: 'DataTable 통합 — 테이블 UI 일원화',
    type: 'improve',
    changes: [
      '공용 DataTable 컴포넌트 신규 생성 (TanStack Table v8 기반)',
      '6개 테이블 컴포넌트 통합 마이그레이션 (자재현황, 발주관리, 입출고이력, 거래처, 서류관리, 수량현황)',
      '기능 옵트인 방식 — 정렬, 선택, 페이지네이션, 컬럼 리사이즈, 컬럼 가시성 선택적 활성화',
      '테이블 정렬/선택/페이지네이션 UI 전체 통일',
      '빈 상태 표시, 컬럼 리사이즈 핸들, 다중 정렬 인디케이터 공용화',
      '다크모드/라이트모드 전환 시 모든 영역 동시 전환 (깜빡임 제거)',
      '테이블 헤더 텍스트 가운데 정렬 통일',
      'storageKey 한 줄로 컬럼 리사이즈 + 너비 자동 저장/복원 (5개 테이블 적용)',
      '기본 컬럼 너비 브라우저 자동 분배, 사용자 조절 시에만 고정',
    ]
  },
  {
    version: '2.1.0',
    date: '2026-02-21',
    title: '코드 리팩토링 및 UI/UX 통일',
    type: 'improve',
    changes: [
      '6단계 코드 리팩토링 — 2,976줄 감소 및 번들 62% 경량화',
      'UI 전체 영어→한국어 통일 (TransactionType 데이터 정규화)',
      '다크모드 색상 체계 전면 통일 (선택색, 테이블 border)',
      '전체 페이지 래퍼 패딩 통일 (p-4 md:p-6)',
      '페이지네이션 UI 개선 및 빈 상태 표시 추가',
      '텍스트 드래그 선택 시 다크모드 가시성 향상',
      '검색(/) 키 포커스 React.lazy 로딩 대기 폴링 추가',
      '모달 z-index 헤더 겹침 문제 수정',
      '컴포넌트 모듈화 (TransactionHistory, TransactionModal, Manual 분해)',
    ]
  },
  {
    version: '2.0.0',
    date: '2026-02-10',
    title: '디자인 시스템 전면 업그레이드',
    type: 'feature',
    changes: [
      '다크모드 5단계 계층 시스템 적용 (Apple HIG 기반)',
      '디자인 토큰 체계 구축 (색상, 카드, 모달, 버튼 일관성 통일)',
      'z-index 7단계 체계화 (모달 겹침 문제 해결)',
      '대시보드 Bento Grid 레이아웃 (Quick Actions 카드 추가)',
      'AI 인사이트 카드 (재고 부족 예측, 발주 추천, 이상 패턴 감지)',
      '숫자 카운터 애니메이션 (대시보드 핵심 수치)',
      '토스트 알림 시스템 도입',
      'Crystal Interface 글래스모피즘 강화',
      'Motion 라이브러리 도입 (모달 spring 애니메이션)',
      'TanStack Table 도입 (테이블 상태 관리 현대화)',
      'Tailwind CSS CDN → npm 빌드 전환 (성능 및 안정성 향상)',
      '하드코딩 색상 30+ 곳 시맨틱 토큰으로 교체',
    ]
  },
  {
    version: '1.5.0',
    date: '2026-01-31',
    title: '안정성 및 성능 대폭 개선',
    type: 'fix',
    changes: [
      '일괄 업로드 시 규격 다른 자재가 잘못 매칭되던 문제 수정',
      '다크모드 테마 적용 안정화',
      '자동 백업 타이밍 문제 해결',
      '발주 입고 처리 속도 개선 (병렬 처리)',
      '재고 재계산 성능 100배 향상',
      '키보드 단축키 응답성 개선',
      '메모리 누수 문제 해결 (파일 다운로드)',
      '클라우드 동기화 안정성 향상'
    ]
  },
  {
    version: '1.4.1',
    date: '2026-01-15',
    title: '입출고 이력 페이지네이션 및 입력 UX 개선',
    type: 'fix',
    changes: [
      '입출고 이력 페이지네이션 UI 추가 (10/20/50/100개씩 보기)',
      '숫자 입력 필드 마우스 휠 스크롤 방지 (의도치 않은 수량 변경 방지)',
      '페이지네이션 위치 버그 수정 (테이블 하단에 올바르게 표시)'
    ]
  },
  {
    version: '1.4.0',
    date: '2026-01-14',
    title: '데스크톱 UX 대폭 개선',
    type: 'feature',
    changes: [
      'ESC 키로 모든 모달 닫기 (18개 모달)',
      '전역 단축키 추가 (1-9 탭전환, N 새작업, / 검색, ? 도움말)',
      '키보드로 리스트 탐색 (↑↓ 이동, Enter 상세, Space 선택, Ctrl+A 전체선택)',
      'Split View: xl 화면에서 좌측 리스트 + 우측 상세 패널',
      '열 표시/숨김 설정 (카테고리, 위치, 거래처)',
      '열 너비 드래그 조절 (설정 자동 저장)',
      '다중 열 정렬 (Shift+클릭으로 보조 정렬 추가)',
      '우클릭 컨텍스트 메뉴 지원'
    ]
  },
  {
    version: '1.3.0',
    date: '2026-01-14',
    title: '발주 수량 수정 기능 개선',
    type: 'feature',
    changes: [
      '발주 아이템 수량 수정 시 상태 자동 계산 (PENDING/PARTIAL/COMPLETED/CANCELLED)',
      '완료된 발주 수정 시 경고 다이얼로그 추가',
      'Grid view 및 Table view에 수량 수정 버튼 추가',
      '입고량 이하로 수량 감소 방지 검증 로직 추가',
      '업데이트 내역 탭 추가'
    ]
  },
  {
    version: '1.2.1',
    date: '2026-01-13',
    title: '시간 고정 문제 해결',
    type: 'fix',
    changes: [
      '입출고/발주 등록 시 시간이 09:00으로 고정되던 문제 해결',
      '엑셀 가져오기 시 현재 시간 반영'
    ]
  },
  {
    version: '1.2.0',
    date: '2026-01-10',
    title: '사용 매뉴얼 대폭 업데이트',
    type: 'improve',
    changes: [
      '사용 매뉴얼 v2.0 업데이트',
      '각 기능별 상세 설명 추가',
      '자주 묻는 질문(FAQ) 섹션 추가'
    ]
  },
  {
    version: '1.1.0',
    date: '2026-01-05',
    title: '서비스 워커 개선',
    type: 'improve',
    changes: [
      '서비스 워커 Network First 전략으로 변경',
      '오프라인 모드 안정성 향상',
      '캐시 관리 개선'
    ]
  },
  {
    version: '1.0.0',
    date: '2026-01-01',
    title: '정식 출시',
    type: 'feature',
    changes: [
      '자재 현황 관리 기능',
      '발주 관리 및 입고 처리',
      '입출고 이력 관리',
      '거래처 관리',
      '성적서 관리 (AI 분석 지원)',
      '클라우드 동기화 (Supabase)',
      '데이터 백업/복원',
      '엑셀 가져오기/내보내기'
    ]
  }
];

// 타입별 라벨 및 색상
export const typeConfig = {
  feature: { label: '새 기능', color: 'emerald' },
  fix: { label: '버그 수정', color: 'red' },
  improve: { label: '개선', color: 'blue' },
  breaking: { label: '중요 변경', color: 'orange' }
};
