// 앱 버전 정보 및 업데이트 내역
export const APP_VERSION = '1.5.0';

export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  type: 'feature' | 'fix' | 'improve' | 'breaking';
  changes: string[];
}

export const changelog: ChangelogEntry[] = [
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
