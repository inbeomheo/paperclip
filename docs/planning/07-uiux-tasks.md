# TASKS: PipeMaster UI/UX 전면 개선 50건

## MVP 캡슐

1. **목표**: 기존 PipeMaster의 UI/UX 품질을 전면 개선 — 접근성, 인터랙션, 모바일, 디자인 일관성
2. **페르소나**: 건설현장 배관자재 관리자 (데스크톱 + 현장 모바일)
3. **핵심 가치**: 사용성, 접근성, 일관성, 반응성
4. **범위**: 신규 도메인 기능 없음 — 순수 UI/UX 개선만
5. **제약**: 기존 기능 동작 유지 (회귀 방지), 기존 스타일 패턴 존중
6. **기술 스택**: React 19 + TypeScript + Tailwind CSS (변경 없음)
7. **테스트**: `npm test -- --run` (Vitest), `npm run build` (빌드 검증)
8. **총 항목**: 50건 (XS 18 + S 24 + M 5 + L 3)
9. **예상 기간**: Phase 1~2는 1일, Phase 3~4는 2일, Phase 5~6은 3일
10. **다음 단계**: Phase별 병렬 서브에이전트 실행 → 빌드 검증 → 커밋

---

## 마일스톤 개요

| 마일스톤 | Phase | 설명 | 태스크 수 | 병렬 그룹 |
|----------|-------|------|:---------:|:---------:|
| M0 | Phase 0 | 베이스라인 확인 | 1 | - |
| M1 | Phase 1 | XS 접근성 + 기본 UX (18건) | 5 | 5 병렬 |
| M2 | Phase 2 | S 데스크톱 인터랙션 (10건) | 4 | 4 병렬 |
| M3 | Phase 3 | S 폼/모달 개선 (7건) | 2 | 2 병렬 |
| M4 | Phase 4 | S 모바일 + 기타 화면 (7건) | 2 | 2 병렬 |
| M5 | Phase 5 | M 구조 개선 (5건) | 3 | 3 병렬 |
| M6 | Phase 6 | L 아키텍처 (3건) | 3 | 2 병렬 |

---

## M0: 베이스라인 확인

### [] Phase 0, T0.1: 빌드/테스트 베이스라인

**담당**: frontend-specialist

**작업 내용**:
- `npm test -- --run` 으로 현재 테스트 전체 통과 확인
- `npm run build` 로 빌드 성공 확인
- 실패 항목 있으면 먼저 수정

**산출물**:
- 테스트 통과 로그
- 빌드 성공 로그

**완료 조건**:
- [ ] 모든 Vitest 테스트 통과
- [ ] 빌드 에러 0건

---

## M1: XS 접근성 + 기본 UX (Phase 1)

> 5개 태스크 — **모두 병렬 실행 가능** (파일 겹침 없음)

### [] Phase 1, T1.1: App Shell 접근성 (5건)

**담당**: frontend-specialist
**항목**: #1 브레드크럼, #3 테마 토글, #4 사이드바 토글, #5 로딩 스켈레톤, #2 모바일 토스트

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase1-app-shell -b phase/1-app-shell
cd ../pipemaster-phase1-app-shell
```

**작업 내용**:

1. **브레드크럼 접근성** (`App.tsx:314-319`)
   - `span` 클릭 → `<button>` + `aria-current="page"`
   - `nav` 요소로 감싸기

2. **테마 토글 상태** (`App.tsx:327-349`)
   - `aria-pressed` 추가
   - 현재 선택 상태 텍스트 노출

3. **사이드바 토글** (`AppLayout.tsx:277-286`)
   - `div onClick` → `<button>` + `aria-expanded`
   - 포커스/Enter/Space 동작 보장

4. **로딩 스켈레톤** (`App.tsx:356-357`)
   - 이름 없는 스피너 → 섹션별 스켈레톤
   - `aria-live="polite"` 로딩 안내

5. **모바일 토스트 위치** (`index.tsx:20-22`)
   - `/m` 경로: safe-area 오프셋 적용 또는 하단 배치

**산출물**:
- `App.tsx` (수정)
- `components/AppLayout.tsx` (수정)
- `index.tsx` (수정)

**인수 조건**:
- [ ] 브레드크럼이 button으로 렌더, aria-current 있음
- [ ] 테마 토글에 aria-pressed 있음
- [ ] 사이드바 토글이 button, aria-expanded 있음
- [ ] Suspense fallback이 스켈레톤, aria-live 있음
- [ ] 모바일 토스트가 노치에 안 가림
- [ ] `npm run build` 성공

---

### [] Phase 1, T1.2: DataTable 접근성 (3건)

**담당**: frontend-specialist
**항목**: #10 리사이즈 핸들, #11 페이지네이션 라벨, #15 체크박스 라벨

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase1-datatable -b phase/1-datatable
cd ../pipemaster-phase1-datatable
```

**작업 내용**:

1. **컬럼 리사이즈 핸들** (`DataTableHeader.tsx:104-114`)
   - 시각 `w-1` 유지, hit-area 8-12px 확장
   - hover/focus 시 시각적 강화

2. **페이지네이션 라벨** (`DataTablePagination.tsx:52-67`)
   - 이전/다음 아이콘 버튼에 `aria-label` 추가

3. **체크박스 라벨** (`InventoryTable.tsx:82-96`, `TransactionHistoryTable.tsx:79-91`)
   - 전체선택/행선택에 `aria-label` 추가
   - 혼합 선택 상태(indeterminate) 표시

**산출물**:
- `components/ui/data-table/DataTableHeader.tsx`
- `components/ui/data-table/DataTablePagination.tsx`
- `components/inventory/InventoryTable.tsx`
- `components/history/TransactionHistoryTable.tsx`

**인수 조건**:
- [ ] 리사이즈 핸들 hit-area >= 8px
- [ ] 페이지네이션 버튼에 aria-label 있음
- [ ] 체크박스에 aria-label + indeterminate 지원
- [ ] `npm run build` 성공

---

### [] Phase 1, T1.3: 모달/폼 접근성 (3건)

**담당**: frontend-specialist
**항목**: #6 닫기 라벨, #7 폼 라벨 연결, #8 저장 비활성 사유

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase1-modal-a11y -b phase/1-modal-a11y
cd ../pipemaster-phase1-modal-a11y
```

**작업 내용**:

1. **모달 닫기 라벨** (TransactionModal, ImportModal, ExportModal, BulkEditModal)
   - 모든 X 버튼에 `aria-label="닫기"` + 포커스 링

2. **폼 라벨 연결** (`TransactionModal.tsx:161-326`)
   - 모든 필드에 고유 `id` 부여
   - `<label htmlFor={id}>` 연결

3. **저장 비활성 사유** (`TransactionModal.tsx:342-344`)
   - disabled 시 사유 텍스트 노출
   - 첫 미충족 필드로 포커스 이동

**산출물**:
- `components/TransactionModal.tsx`
- `components/ImportModal.tsx`
- `components/ExportModal.tsx`
- `components/BulkEditModal.tsx`

**인수 조건**:
- [ ] 모든 모달 닫기 버튼에 aria-label 있음
- [ ] 폼 필드-라벨 htmlFor/id 연결됨
- [ ] 저장 불가 시 사유 텍스트 표시
- [ ] `npm run build` 성공

---

### [] Phase 1, T1.4: 모바일 접근성 (3건)

**담당**: frontend-specialist
**항목**: #16 검색 터치, #17 검색 타입, #18 이력 타입 라벨

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase1-mobile-a11y -b phase/1-mobile-a11y
cd ../pipemaster-phase1-mobile-a11y
```

**작업 내용**:

1. **모바일 검색 터치** (`MobileSearchBar.tsx:26-30`)
   - 삭제 버튼 hit-area 44px 이상
   - `aria-label="검색어 지우기"` 추가

2. **모바일 검색 타입** (`MobileSearchBar.tsx:18-23`)
   - `type="search"` + `enterKeyHint="search"` 적용

3. **이력 타입 라벨** (`MobileHistory.tsx:228-240`)
   - 상세 헤더에 영문 원문 대신 한글 라벨 헬퍼 사용

**산출물**:
- `components/mobile/MobileSearchBar.tsx`
- `components/mobile/MobileHistory.tsx`

**인수 조건**:
- [ ] 검색 삭제 버튼 >= 44px
- [ ] input type="search" 적용
- [ ] 이력 상세에서 한글 타입 라벨 표시
- [ ] `npm run build` 성공

---

### [] Phase 1, T1.5: 스타일 기초 (4건)

**담당**: frontend-specialist
**항목**: #9 빈 상태 액션, #12 하이라이트 색, #13 폰트 통일, #14 스크롤바

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase1-styles -b phase/1-styles
cd ../pipemaster-phase1-styles
```

**작업 내용**:

1. **빈 상태 CTA** (`EmptyState.tsx:32-39`, `DataTableEmpty.tsx:28-34`)
   - `size="md"`에서도 액션 버튼 렌더링

2. **검색 하이라이트 색** (`HighlightText.tsx:18-20`)
   - 고정 `yellow-300` → 테마 토큰 기반 (brand 계열)
   - 다크 모드 대응

3. **폰트 스택 통일** (`tailwind.config.ts:13-18`, `index.css:56-59`)
   - Tailwind fontFamily를 Pretendard 기준 단일 스택으로 통일

4. **스크롤바 폭** (`index.css:75-103`)
   - 기본 8px + hover 시 확장 트랜지션

**산출물**:
- `components/ui/EmptyState.tsx`
- `components/ui/data-table/DataTableEmpty.tsx`
- `components/ui/HighlightText.tsx`
- `tailwind.config.ts`
- `index.css`

**인수 조건**:
- [ ] 빈 상태에서 CTA 항상 표시
- [ ] 하이라이트 색이 다크모드 대응
- [ ] 폰트 선언이 한 곳에서만 관리
- [ ] 스크롤바 hover 확장 동작
- [ ] `npm run build` 성공

---

## M2: S 데스크톱 인터랙션 (Phase 2)

> 4개 태스크 — **모두 병렬 실행 가능**

### [] Phase 2, T2.1: DataTable 인터랙션 (3건)

**담당**: frontend-specialist
**항목**: #20 행 키보드, #21 정렬 aria-sort, #24 모바일 페이지네이션

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase2-datatable-ux -b phase/2-datatable-ux
cd ../pipemaster-phase2-datatable-ux
```

**작업 내용**:

1. **테이블 행 키보드** (`DataTableBody.tsx:40-53`)
   - roving tabindex 패턴 적용
   - Arrow Up/Down 행 이동, Enter 활성화

2. **정렬 aria-sort** (`DataTableHeader.tsx:49-78`)
   - 정렬 가능 `th`에 `aria-sort="ascending|descending|none"`
   - 활성 컬럼만 시각 강조, 비활성은 아이콘 숨김

3. **모바일 페이지네이션** (`DataTablePagination.tsx:30-48`)
   - 축약형 범위 텍스트 (`1-10 / 245`)
   - 모바일에서 페이지 크기 선택 바텀시트

**산출물**:
- `components/ui/data-table/DataTableBody.tsx`
- `components/ui/data-table/DataTableHeader.tsx`
- `components/ui/data-table/DataTablePagination.tsx`

**인수 조건**:
- [ ] 키보드로 행 탐색 가능 (Arrow/Enter)
- [ ] aria-sort 속성 적용
- [ ] 모바일에서 범위 텍스트 표시
- [ ] `npm run build` 성공

---

### [] Phase 2, T2.2: 검색/필터 UX (3건)

**담당**: frontend-specialist
**항목**: #22 필터 칩 개별 제거, #25 검색 키보드 탐색, #26 액션 메뉴 뷰포트

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase2-search-filter -b phase/2-search-filter
cd ../pipemaster-phase2-search-filter
```

**작업 내용**:

1. **필터 칩 개별 제거** (`TransactionHistory.tsx:166-188`)
   - 각 활성 필터 칩에 X 버튼 추가
   - 개별 필터 해제 가능

2. **검색 키보드 탐색** (`InventoryList.tsx:391-446`)
   - 자동완성 목록에 active index 관리
   - ArrowUp/Down 이동, Enter 선택, Esc 닫기

3. **액션 메뉴 뷰포트 충돌** (`InventoryList.tsx:259-271`, `TransactionHistory.tsx:147-159`)
   - 뷰포트 경계 감지
   - 하단/우측 → 위쪽 플립 + 좌우 클램핑

**산출물**:
- `components/TransactionHistory.tsx`
- `components/InventoryList.tsx`

**인수 조건**:
- [ ] 필터 칩 개별 제거 동작
- [ ] 검색 Arrow/Enter/Esc 작동
- [ ] 메뉴가 뷰포트 밖으로 안 넘침
- [ ] `npm run build` 성공

---

### [] Phase 2, T2.3: 선택/단축키 (2건)

**담당**: frontend-specialist
**항목**: #19 단축키 예외, #23 전체선택 범위

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase2-shortcuts -b phase/2-shortcuts
cd ../pipemaster-phase2-shortcuts
```

**작업 내용**:

1. **단축키 예외 범위** (`useAppShortcuts.ts:24-27`)
   - `SELECT`, `BUTTON`, `role="combobox"` 예외 추가
   - 모달 내부 포커스 시 비활성

2. **전체선택 범위 명시** (`useInventoryTable.ts:134-142`)
   - 기본: 현재 페이지 행만 선택
   - "전체 N건 선택" 2단계 UX 추가

**산출물**:
- `hooks/app/useAppShortcuts.ts`
- `components/inventory/hooks/useInventoryTable.ts`

**인수 조건**:
- [ ] select/combobox에서 숫자 탭 전환 안 됨
- [ ] Ctrl+A가 현재 페이지만 선택 + 전체 선택 안내
- [ ] `npm run build` 성공

---

### [] Phase 2, T2.4: 기타 화면 UX (2건)

**담당**: frontend-specialist
**항목**: #34 메모 Esc 취소, #35 거래처 수정 발견성

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase2-misc-screens -b phase/2-misc-screens
cd ../pipemaster-phase2-misc-screens
```

**작업 내용**:

1. **메모 Esc 취소** (`OrderManagement.tsx:755-766`)
   - `Escape` 키로 편집 취소
   - 명시적 취소 버튼 추가

2. **거래처 수정 발견성** (`SupplierManagement.tsx:284-300`)
   - 행에 명시적 수정 버튼 추가
   - 행 클릭은 상세 보기로 분리

**산출물**:
- `components/OrderManagement.tsx`
- `components/SupplierManagement.tsx`

**인수 조건**:
- [ ] 메모 편집 중 Esc로 취소 가능
- [ ] 거래처 행에 수정 버튼 표시
- [ ] `npm run build` 성공

---

## M3: S 폼/모달 개선 (Phase 3)

> 2개 태스크 — **병렬 실행 가능**

### [] Phase 3, T3.1: Import/Export 모달 (5건)

**담당**: frontend-specialist
**항목**: #27 alert→인라인, #28 날짜 검증, #30 스텝 표시, #31 오류 이동, #41 일괄변경 기본값

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase3-import-export -b phase/3-import-export
cd ../pipemaster-phase3-import-export
```

**작업 내용**:

1. **Import alert→인라인** (`ImportModal.tsx:89-92, 233-243`)
   - `alert()` → 드롭존 아래 인라인 오류 상태

2. **Export 날짜 검증** (`ExportModal.tsx:114-124, 192-206`)
   - 시작일 > 종료일 즉시 검증
   - 빠른 기간 프리셋 (최근 1주/1달/3달)

3. **Import 스텝 표시** (`ImportModal.tsx:181-196`)
   - `파일 선택 > 검토 > 완료` 스텝 인디케이터

4. **Import 오류 이동** (`ImportModal.tsx:167-178, 377-385`)
   - "오류만 보기" 토글
   - "다음 오류" 버튼 + 첫 오류 자동 스크롤

5. **일괄변경 기본값** (`BulkEditModal.tsx:29-39`)
   - 비활성 필드: 값 대신 placeholder 표시

**산출물**:
- `components/ImportModal.tsx`
- `components/ExportModal.tsx`
- `components/BulkEditModal.tsx`

**인수 조건**:
- [ ] Import 오류가 인라인으로 표시
- [ ] Export 날짜 역전 시 에러 메시지
- [ ] Import에 스텝 인디케이터 표시
- [ ] 오류 이동 기능 작동
- [ ] 비활성 필드에 placeholder만 표시
- [ ] `npm run build` 성공

---

### [] Phase 3, T3.2: TransactionModal + 기타 (3건)

**담당**: frontend-specialist
**항목**: #29 dirty guard, #32 일괄변경 확인, #33 AI 분석 진행

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase3-modal-ux -b phase/3-modal-ux
cd ../pipemaster-phase3-modal-ux
```

**작업 내용**:

1. **모달 dirty guard** (`TransactionModal.tsx:111-114, 134, 341-344`)
   - dirty state 계산 (입력값 변경 여부)
   - 변경 시 닫기 → "저장 안 함 / 계속 편집" 확인 모달

2. **일괄변경 확인 단계** (`BulkEditModal.tsx:245-269, 316-323`)
   - 적용 전 대상 수 + 변경값 요약
   - "정말 적용?" 확인 단계

3. **AI 분석 진행 표시** (`DocumentManagement.tsx:193-241, 741-750`)
   - 스피너 → 단계별 진행 문구
   - `aria-live` 상태 안내

**산출물**:
- `components/TransactionModal.tsx`
- `components/BulkEditModal.tsx`
- `components/DocumentManagement.tsx`

**인수 조건**:
- [ ] 입력 중 닫기 시 확인 모달 표시
- [ ] 일괄 적용 전 요약 확인 단계
- [ ] AI 분석 진행 상태 텍스트 표시
- [ ] `npm run build` 성공

---

## M4: S 모바일 + 수량현황 (Phase 4)

> 2개 태스크 — **병렬 실행 가능**

### [] Phase 4, T4.1: 모바일 인터랙션 (6건)

**담당**: frontend-specialist
**항목**: #36 정렬 표시, #37 필터 칩, #38 수량 키패드, #39 스캔 자동닫힘, #40 카드 키보드, #42 수량현황 카드

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase4-mobile-ux -b phase/4-mobile-ux
cd ../pipemaster-phase4-mobile-ux
```

**작업 내용**:

1. **모바일 정렬 표시** (`MobileInventory.tsx:148-183`)
   - 기준 + 방향을 함께 보여주는 드롭다운

2. **모바일 필터 칩** (`MobileInventory.tsx:186-247`)
   - 검색창 아래 활성 필터 칩 + 개별 제거

3. **모바일 수량 키패드** (`MobileScan.tsx:149-173`)
   - `inputMode="numeric"`, `pattern="[0-9]*"`, `min`, `step`

4. **스캔 성공 자동닫힘** (`MobileScan.tsx:55-63, 81-93`)
   - 자동 2초 닫힘 → 수동 닫기 + undo 버튼

5. **모바일 카드 키보드** (`MobileInventory.tsx:264-327` 외)
   - `div onClick` → `<button>` 래퍼 + pressed/focus 상태

6. **수량현황 모바일 카드** (`QuantityStatus.tsx:258-274`)
   - `grid-cols-3` → 모바일 2열 + 숫자 타이포 확대

**산출물**:
- `components/mobile/MobileInventory.tsx`
- `components/mobile/MobileScan.tsx`
- `components/mobile/MobileHistory.tsx`
- `components/mobile/MobileOrders.tsx`
- `components/QuantityStatus.tsx`

**인수 조건**:
- [ ] 정렬 기준+방향 명시
- [ ] 활성 필터 칩 + 개별 제거
- [ ] 숫자 입력 시 키패드 표시
- [ ] 스캔 성공 후 수동닫기+undo
- [ ] 모바일 카드가 button으로 래핑
- [ ] 수량 카드 모바일 2열
- [ ] `npm run build` 성공

---

### [] Phase 4, T4.2: 대시보드 외 화면 (1건)

**담당**: frontend-specialist
**항목**: #33은 T3.2에서 처리. 여기서는 추가 누락건 검증만.

> 이 태스크는 M3 완료 후 빌드 검증 + 누락 점검 용도입니다.

**작업 내용**:
- Phase 3, 4 결과물 통합 빌드 검증
- 기존 테스트 전체 통과 확인

**완료 조건**:
- [ ] `npm test -- --run` 전체 통과
- [ ] `npm run build` 성공

---

## M5: M 구조 개선 (Phase 5)

> 3개 태스크 — **모두 병렬 실행 가능**

### [] Phase 5, T5.1: 탭 URL + 검색 포커스 (2건)

**담당**: frontend-specialist
**항목**: #43 탭 URL 동기화, #44 검색 포커스 ref

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase5-navigation -b phase/5-navigation
cd ../pipemaster-phase5-navigation
```

**TDD 사이클**:

1. **RED**: 테스트 작성
   ```bash
   # 테스트 파일: src/__tests__/hooks/useTabNavigation.test.ts
   npm test -- --run src/__tests__/hooks/useTabNavigation
   # Expected: FAILED
   ```

2. **GREEN**: 최소 구현
   - 탭 상태 → URL hash 동기화 (`#inventory`, `#orders` 등)
   - 뒤로가기/앞으로가기 → 탭 전환
   - `/` 단축키: placeholder 폴링 → ref 기반 포커스

3. **REFACTOR**: 정리

**산출물**:
- `App.tsx` (수정)
- `hooks/app/useAppNavigationState.ts` (수정)
- `src/__tests__/hooks/useTabNavigation.test.ts` (신규)

**인수 조건**:
- [ ] 테스트 먼저 작성됨 (RED)
- [ ] URL 변경 시 탭 전환
- [ ] 브라우저 뒤로가기 동작
- [ ] 검색 포커스가 ref 기반
- [ ] 모든 테스트 통과 (GREEN)
- [ ] `npm run build` 성공

---

### [] Phase 5, T5.2: 모달 접근성 통일 (2건)

**담당**: frontend-specialist
**항목**: #45 ModalShell 접근성, #46 TransactionModal 포커스 트랩

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase5-modal-a11y -b phase/5-modal-a11y
cd ../pipemaster-phase5-modal-a11y
```

**TDD 사이클**:

1. **RED**: 테스트 작성
   ```bash
   # 테스트 파일: src/__tests__/components/ModalShell.test.tsx
   npm test -- --run src/__tests__/components/ModalShell
   # Expected: FAILED
   ```

2. **GREEN**: 최소 구현
   - ModalShell: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`
   - 포커스 트랩 (Tab/Shift+Tab 순환)
   - 닫기 후 포커스 복귀
   - 배경 스크롤 잠금

3. **REFACTOR**: 정리

**산출물**:
- `components/ui/ModalShell.tsx` (수정)
- `components/TransactionModal.tsx` (수정)
- `src/__tests__/components/ModalShell.test.tsx` (신규)

**인수 조건**:
- [ ] 테스트 먼저 작성됨 (RED)
- [ ] role="dialog" + aria-modal 적용
- [ ] Tab 포커스 트랩 동작
- [ ] 닫기 후 이전 요소로 포커스 복귀
- [ ] 모든 테스트 통과 (GREEN)
- [ ] `npm run build` 성공

---

### [] Phase 5, T5.3: 대시보드 정보 위계 (1건)

**담당**: frontend-specialist
**항목**: #47 대시보드 KPI 분리 + drill-down

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase5-dashboard -b phase/5-dashboard
cd ../pipemaster-phase5-dashboard
```

**작업 내용**:

1. **대시보드 정보 위계** (`Dashboard.tsx:249-600`, `AIInsightCard.tsx:51-100`)
   - 1차 KPI (재고총액, 부족 건수, 발주대기) 분리 강조
   - 2차 상세 (차트, 테이블) 접기/펼치기
   - KPI 클릭 → 해당 탭으로 필터 적용 이동
   - AI 인사이트에 severity, 생성 시점, 근거 문구 추가

**산출물**:
- `components/Dashboard.tsx` (수정)
- `components/AIInsightCard.tsx` (수정)
- `selectors/inventorySelectors.ts` (필요 시 수정)

**인수 조건**:
- [ ] 1차 KPI 영역이 시각적으로 구분
- [ ] KPI 클릭 시 관련 탭으로 이동
- [ ] AI 카드에 severity/시점 표시
- [ ] `npm run build` 성공

---

## M6: L 아키텍처 (Phase 6)

> 3개 태스크 — T6.1, T6.2 병렬 → T6.3은 T6.1 완료 후

### [] Phase 6, T6.1: 모달 스택 관리 (1건)

**담당**: frontend-specialist
**항목**: #48 ModalContext 단일 활성 정책

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase6-modal-stack -b phase/6-modal-stack
cd ../pipemaster-phase6-modal-stack
```

**TDD 사이클**:

1. **RED**: 테스트 작성
   ```bash
   npm test -- --run src/__tests__/contexts/ModalContext
   ```

2. **GREEN**: 최소 구현
   - `openModal` 호출 시 기존 모달 자동 닫기 또는 스택 관리
   - z-index 규칙 통일
   - overlay 중첩 방지

3. **REFACTOR**: 정리

**산출물**:
- `contexts/ModalContext.tsx` (수정)
- `src/__tests__/contexts/ModalContext.test.tsx` (신규)

**인수 조건**:
- [ ] 테스트 먼저 작성됨 (RED)
- [ ] 동시에 모달 2개 이상 열리지 않음 (또는 명시적 스택)
- [ ] z-index 충돌 없음
- [ ] 모든 테스트 통과 (GREEN)
- [ ] `npm run build` 성공

---

### [] Phase 6, T6.2: 모바일 시트 통일 (1건)

**담당**: frontend-specialist
**항목**: #49 공통 모바일 시트 패턴

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase6-mobile-sheet -b phase/6-mobile-sheet
cd ../pipemaster-phase6-mobile-sheet
```

**작업 내용**:

1. **공통 MobileSheet 컴포넌트 생성**
   - 드래그 핸들, 헤더 액션, safe-area, 스크롤 통합
   - 애니메이션 패턴 통일 (framer-motion 또는 CSS)

2. **기존 시트 마이그레이션**
   - MobileInventory, MobileHistory, MobileOrders, MobileScan의 시트를 공통 패턴으로 교체

**산출물**:
- `components/mobile/MobileSheet.tsx` (신규)
- `components/mobile/MobileInventory.tsx` (수정)
- `components/mobile/MobileHistory.tsx` (수정)
- `components/mobile/MobileOrders.tsx` (수정)
- `components/mobile/MobileScan.tsx` (수정)

**인수 조건**:
- [ ] MobileSheet 공통 컴포넌트 존재
- [ ] 모든 모바일 시트가 동일 패턴
- [ ] 드래그 닫기, safe-area 처리 통일
- [ ] `npm run build` 성공

---

### [] Phase 6, T6.3: 디자인 토큰 완전 통합 (1건)

**담당**: frontend-specialist
**항목**: #50 버튼/입력/모달/시트/상태색 토큰

**의존성**: T6.1 (모달 구조), T6.2 (시트 구조) — 완료 후 진행 권장

**Git Worktree 설정**:
```bash
git worktree add ../pipemaster-phase6-design-tokens -b phase/6-design-tokens
cd ../pipemaster-phase6-design-tokens
```

**작업 내용**:

1. **인터랙션 토큰 계층 설계**
   - 버튼 (primary/secondary/danger/ghost)
   - 입력 필드 (default/focus/error/disabled)
   - 모달/시트 (배경, 테두리, 그림자)
   - 상태 색상 (success/warning/danger/info)
   - 포커스 링, 반경, 모션 토큰

2. **`utils/designTokens.ts` 확장**
   - 기존 CARD/SELECT/TABLE/MODAL에 BUTTON/INPUT/SHEET/STATUS 추가

3. **컴포넌트 마이그레이션**
   - 하드코딩된 Tailwind 클래스 → 토큰 참조

**산출물**:
- `utils/designTokens.ts` (수정)
- 주요 컴포넌트 파일 다수 (수정)

**인수 조건**:
- [ ] 토큰이 버튼/입력/시트/상태까지 커버
- [ ] 다크 모드 일관성 확인
- [ ] `npm run build` 성공

---

## 의존성 그래프

```mermaid
flowchart TD
    T0.1[Phase 0: 베이스라인] --> T1.1 & T1.2 & T1.3 & T1.4 & T1.5

    T1.1[T1.1 App Shell A11y] --> T2.3
    T1.2[T1.2 DataTable A11y] --> T2.1
    T1.3[T1.3 Modal A11y] --> T3.1 & T3.2
    T1.4[T1.4 Mobile A11y] --> T4.1
    T1.5[T1.5 Styles] --> T2.2

    T2.1[T2.1 DataTable UX] --> T5.1
    T2.2[T2.2 Search/Filter]
    T2.3[T2.3 Shortcuts]
    T2.4[T2.4 Misc Screens]

    T3.1[T3.1 Import/Export] --> T4.2
    T3.2[T3.2 Modal UX] --> T5.2

    T4.1[T4.1 Mobile UX] --> T6.2
    T4.2[T4.2 검증]

    T5.1[T5.1 Tab URL]
    T5.2[T5.2 Modal A11y 통일] --> T6.1
    T5.3[T5.3 Dashboard]

    T6.1[T6.1 Modal Stack] --> T6.3
    T6.2[T6.2 Mobile Sheet] --> T6.3
    T6.3[T6.3 Design Tokens]
```

## 병렬 실행 가능 태스크

| Phase | 병렬 그룹 | 태스크 |
|:-----:|:---------:|--------|
| 1 | 5개 동시 | T1.1, T1.2, T1.3, T1.4, T1.5 |
| 2 | 4개 동시 | T2.1, T2.2, T2.3, T2.4 |
| 3 | 2개 동시 | T3.1, T3.2 |
| 4 | 2개 동시 | T4.1, T4.2 |
| 5 | 3개 동시 | T5.1, T5.2, T5.3 |
| 6 | 2→1 | T6.1+T6.2 동시 → T6.3 |

## 검증 명령어

```bash
# 각 Phase 완료 시 실행
npm test -- --run          # Vitest 전체 테스트
npm run build              # 프로덕션 빌드 검증
```
