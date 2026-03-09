# PipeMaster 전체 코드베이스 리뷰

> 작성일: 2026-03-10
> 대상: `251231_PipeMaster`
> 범위: 현재 체크아웃된 루트 React 앱 전체

## 검토 절차

1. 프로젝트 루트 구조, `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, CI 워크플로우, Dockerfile을 확인했다.
2. 진입점 [`index.tsx#L10`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/index.tsx#L10)에서 [`App.tsx#L35`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/App.tsx#L35), [`components/mobile/MobileApp.tsx#L15`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/mobile/MobileApp.tsx#L15), [`hooks/useInventoryData.ts#L47`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L47) 흐름을 따라 읽었다.
3. 핵심 화면과 데이터 계층, 클라우드 연동, 백업, 문서 분석, 가져오기/내보내기 경로를 직접 검토했다.
4. `npm run build`, `npm run test -- --run`, `npx run build`를 실행해 빌드/테스트/CI 스크립트 상태를 검증했다.

## 요약

- 전체 건강도: 하
- 긴급 이슈 수: 5개
- 개선 권장 수: 5개

현재 앱은 기능 밀도는 높고 실제 사용을 염두에 둔 기능도 많다. 다만 운영 기준으로 보면 보안 모델, 데이터 정합성, 수정/삭제 플로우, CI 검증, 대형 컴포넌트 구조가 동시에 불안정하다. 특히 클라우드 연결과 거래 수정/삭제 경로는 즉시 손봐야 한다.

## 이슈 목록

### [긴급도: 높음] [보안] 팀 공유용 클라우드 연결이 사실상 공개 읽기/쓰기 데이터베이스다

- 파일: [components/CloudConnectModal.tsx#L22](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/CloudConnectModal.tsx#L22), [components/CloudConnectModal.tsx#L76](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/CloudConnectModal.tsx#L76), [components/CloudConnectModal.tsx#L80](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/CloudConnectModal.tsx#L80), [components/CloudConnectModal.tsx#L84](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/CloudConnectModal.tsx#L84), [components/CloudConnectModal.tsx#L168](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/CloudConnectModal.tsx#L168), [components/CloudConnectModal.tsx#L171](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/CloudConnectModal.tsx#L171)
- 문제: 초기화 SQL이 기존 테이블을 `DROP`하고 모든 테이블에 `FOR ALL USING (true)` 정책을 만든다. 동시에 URL/API 키를 QR과 복사 기능으로 그대로 배포한다. 이 설계는 인증된 사용자 공유가 아니라, 키를 가진 누구나 전체 데이터를 읽고 쓰고 삭제할 수 있는 구조다.
- 수정 방향: 관리자 초기화와 팀원 초대를 분리하고, 공개 정책을 제거한 뒤 사용자 인증 기반 정책으로 바꿔야 한다. 최소한 서비스 키/공개 키 역할을 분리하고 QR에는 세션 토큰만 전달해야 한다.

### [긴급도: 높음] [버그/데이터 유실] 거래 수정 시 원본을 먼저 취소/삭제한다

- 파일: [App.tsx#L280](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/App.tsx#L280), [App.tsx#L282](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/App.tsx#L282), [App.tsx#L306](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/App.tsx#L306), [App.tsx#L308](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/App.tsx#L308), [components/OrderManagement.tsx#L327](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/OrderManagement.tsx#L327)
- 문제: 입고 수정은 `revertInboundTransaction`을 먼저 호출한 뒤 수정 모달을 열고, 일반 거래 수정은 `deleteTransaction`을 먼저 호출한 뒤 모달을 연다. 사용자가 취소하거나 새 저장이 실패하면 원본 데이터가 이미 사라진다.
- 수정 방향: 수정은 원본 보존 상태에서 초안 편집을 열고, 새 저장이 성공한 뒤에만 교체하도록 바꿔야 한다. 서버 트랜잭션이 없다면 임시 draft와 최종 commit 단계를 분리해야 한다.

### [긴급도: 높음] [비동기 처리/정합성] 클라우드 쓰기 경로가 비원자적이라 부분 실패 시 재고와 이력이 갈라진다

- 파일: [hooks/useInventoryData.ts#L388](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L388), [hooks/useInventoryData.ts#L389](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L389), [hooks/useInventoryData.ts#L393](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L393), [hooks/useInventoryData.ts#L454](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L454), [hooks/useInventoryData.ts#L455](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L455), [hooks/useInventoryData.ts#L458](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L458), [hooks/useInventoryData.ts#L561](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L561), [hooks/useInventoryData.ts#L566](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L566), [hooks/inventory/useImportData.ts#L141](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/inventory/useImportData.ts#L141), [hooks/inventory/useImportData.ts#L167](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/inventory/useImportData.ts#L167)
- 문제: 입고 처리, 입고 취소, 거래 삭제, 가져오기가 각각 거래 저장, 상태 갱신, 자재 수량 갱신을 여러 개의 분리된 호출로 수행한다. 중간 한 단계만 실패해도 발주 상태, 거래 이력, 재고 수량이 서로 다른 상태로 남는다.
- 수정 방향: Supabase RPC 또는 서버 API에서 트랜잭션으로 묶어야 한다. 그 전까지는 보상 롤백을 구현하고, 각 단계의 성공/실패를 사용자에게 명확히 알려야 한다.

### [긴급도: 높음] [에러 핸들링/환경 의존성] 잘못된 Supabase 자격증명으로 앱이 빈 상태로 고정될 수 있다

- 파일: [components/CloudConnectModal.tsx#L137](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/CloudConnectModal.tsx#L137), [services/supabase.ts#L22](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/services/supabase.ts#L22), [hooks/useInventoryData.ts#L49](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L49), [hooks/useInventoryData.ts#L61](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L61), [hooks/useInventoryData.ts#L76](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L76), [services/supabase.ts#L62](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/services/supabase.ts#L62), [services/supabase.ts#L108](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/services/supabase.ts#L108)
- 문제: 연결 확인은 사실상 `createClient` 성공만 보는 수준이다. 이후 데이터 훅은 상태를 먼저 빈 배열로 초기화하고 구독 fetch 실패를 복구 흐름으로 연결하지 않는다. 잘못된 URL/키가 저장되면 사용자는 빈 목록만 보게 될 수 있다.
- 수정 방향: 연결 시 실제 읽기 검증을 수행하고, 최초 fetch 성공 전에는 기존 상태를 유지해야 한다. 실패하면 즉시 로컬 모드로 복귀하고 저장된 잘못된 자격증명을 제거해야 한다.

### [긴급도: 높음] [검증 체계] CI가 실제 앱 변경을 검증하지 못하고 현재 테스트 게이트도 깨져 있다

- 파일: [.github/workflows/copilot-setup-steps.yml#L5](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/.github/workflows/copilot-setup-steps.yml#L5), [.github/workflows/copilot-setup-steps.yml#L7](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/.github/workflows/copilot-setup-steps.yml#L7), [.github/workflows/copilot-setup-steps.yml#L33](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/.github/workflows/copilot-setup-steps.yml#L33), [package.json#L8](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/package.json#L8), [package.json#L10](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/package.json#L10), [package.json#L13](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/package.json#L13), [src/__tests__/hooks/useBackup.test.ts#L499](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/src/__tests__/hooks/useBackup.test.ts#L499), [src/__tests__/hooks/useInventoryData.test.ts#L2540](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/src/__tests__/hooks/useInventoryData.test.ts#L2540)
- 문제: CI 워크플로우는 자기 파일 변경에만 반응하고 빌드 명령이 `npx run build`라 실제로 실패한다. 현재 `vitest`도 `useBackup` 3건, `useInventoryData` 1건이 실패한다. 즉 로컬과 CI 모두 품질 게이트가 신뢰할 수 없는 상태다.
- 수정 방향: 워크플로우 트리거를 앱 경로 전체로 넓히고 `typecheck`, `vitest run`, `build`를 순서대로 강제해야 한다. 테스트 실패를 방치한 채 배포되지 않도록 Docker/CI 게이트를 맞춰야 한다.

### [긴급도: 중간] [버그] 재고 목록의 Ctrl/Cmd+A 선택 로직이 훅 계약을 깨뜨린다

- 파일: [components/inventory/hooks/useInventoryKeyboard.ts#L105](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/inventory/hooks/useInventoryKeyboard.ts#L105), [components/inventory/hooks/useInventoryKeyboard.ts#L108](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/inventory/hooks/useInventoryKeyboard.ts#L108), [components/InventoryList.tsx#L173](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/InventoryList.tsx#L173), [components/InventoryList.tsx#L180](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/InventoryList.tsx#L180)
- 문제: 키보드 훅은 보이는 항목들의 ID Set을 전달하지만, 어댑터는 그 Set을 실제로 반영하지 않고 `toggleSelectAll()`로 치환한다. 보이는 항목 선택과 전체 선택의 의미가 섞여 있다.
- 수정 방향: `setSelectedIds`를 진짜 setter로 맞추거나 `selectVisibleIds(ids)`와 `clearSelection()` 같은 명시적 API로 바꿔야 한다.

### [긴급도: 중간] [코드 품질/구조] 대형 화면 컴포넌트들이 상태·도메인 규칙·브라우저 API를 한 파일에 과도하게 결합한다

- 파일: [components/InventoryList.tsx#L40](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/InventoryList.tsx#L40), [components/OrderManagement.tsx#L57](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/OrderManagement.tsx#L57), [components/TransactionHistory.tsx#L42](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/TransactionHistory.tsx#L42), [components/DocumentManagement.tsx#L69](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/DocumentManagement.tsx#L69), [components/ImportModal.tsx#L136](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/ImportModal.tsx#L136)
- 문제: 필터링, 선택, 페이징, 모달, 업로드, 줌/팬, 분석, 브라우저 전역 호출, 도메인 액션이 한 컴포넌트에 섞여 있다. 테스트 경계가 흐려지고 작은 수정도 넓은 회귀 위험을 만든다.
- 수정 방향: `container`, `filters`, `actions`, `viewer`, `table`, `storage-adapter` 레이어로 나눠 단일 책임을 회복해야 한다.

### [긴급도: 중간] [성능] 반복 `find`와 큰 번들이 큰 데이터에서 비용을 키운다

- 파일: [components/DocumentManagement.tsx#L95](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/DocumentManagement.tsx#L95), [components/DocumentManagement.tsx#L115](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/DocumentManagement.tsx#L115), [components/OrderManagement.tsx#L170](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/OrderManagement.tsx#L170), [components/TransactionHistory.tsx#L128](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/TransactionHistory.tsx#L128), [components/inventory/hooks/useInventoryFilters.ts#L184](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/inventory/hooks/useInventoryFilters.ts#L184), [services/export/exportData.ts#L216](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/services/export/exportData.ts#L216), [services/export/exportData.ts#L312](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/services/export/exportData.ts#L312)
- 문제: 렌더, 검색, 정렬, export 단계에서 `materials.find`, `suppliers.find`가 반복된다. 실제 빌드에서도 `DocumentManagement` 458.91kB, 메인 청크 570.77kB, `exceljs` 940.20kB 경고가 재현됐다.
- 수정 방향: `materialById`, `supplierById` 셀렉터를 공통화하고, Excel 기능은 더 강하게 분리 로드하거나 별도 worker 전략으로 빼야 한다.

### [긴급도: 중간] [비동기 처리/테스트 안정성] 자동 백업 훅이 현재 회귀 테스트를 통과하지 못한다

- 파일: [hooks/inventory/useBackup.ts#L48](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/inventory/useBackup.ts#L48), [hooks/inventory/useBackup.ts#L105](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/inventory/useBackup.ts#L105), [hooks/inventory/useBackup.ts#L162](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/inventory/useBackup.ts#L162), [src/__tests__/hooks/useBackup.test.ts#L465](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/src/__tests__/hooks/useBackup.test.ts#L465), [src/__tests__/hooks/useBackup.test.ts#L527](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/src/__tests__/hooks/useBackup.test.ts#L527)
- 문제: 현재 테스트 기준으로 최신 ref 사용과 22시 자동 백업 시나리오가 실패한다. 훅 자체는 ref를 쓰고 있지만 검증 가능한 동작이 안정적이지 않다.
- 수정 방향: 백업 스냅샷 계산 경로를 단일 함수로 고정하고, 타이머와 ref 동기화가 테스트에서 동일하게 재현되도록 구조를 단순화해야 한다.

### [긴급도: 중간] [환경 의존성/테스트 난이도] 브라우저 전역 API와 민감값 저장이 UI 내부에 직접 박혀 있다

- 파일: [components/AppLayout.tsx#L117](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/AppLayout.tsx#L117), [components/AppLayout.tsx#L123](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/AppLayout.tsx#L123), [components/AppLayout.tsx#L212](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/AppLayout.tsx#L212), [services/geminiService.ts#L7](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/services/geminiService.ts#L7), [components/CloudConnectModal.tsx#L115](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/CloudConnectModal.tsx#L115), [components/CloudConnectModal.tsx#L171](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/CloudConnectModal.tsx#L171)
- 문제: `localStorage`, `window.location`, `navigator.clipboard`, `alert`, `confirm`을 직접 호출하고 Gemini/Supabase 관련 민감값을 평문 저장한다. 단위 테스트는 전역 mock에 묶이고 공유 기기 보안도 약하다.
- 수정 방향: `storage`, `navigation`, `clipboard`, `uiFeedback` 어댑터를 도입하고, 민감한 키는 최소한 세션 범위 또는 별도 입력 플로우로 제한해야 한다.

## 잘된 부분

- [`App.tsx#L9`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/App.tsx#L9)에서 주요 화면을 `React.lazy()`로 분리한 점은 초기 렌더 부담을 줄이는 방향으로 맞다.
- [`contexts/ModalContext.tsx#L103`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/contexts/ModalContext.tsx#L103)의 모달 중앙집중화는 유지할 가치가 있다.
- [`components/InventoryList.tsx#L14`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/InventoryList.tsx#L14)의 훅 분리 시도는 구조 개선의 출발점으로 좋다.
- [`components/TransactionHistory.tsx#L119`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/TransactionHistory.tsx#L119), [`hooks/inventory/useBackup.ts#L174`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/inventory/useBackup.ts#L174)처럼 이벤트/타이머 cleanup을 챙긴 코드들은 유지해야 한다.

## 리팩토링 로드맵

### Phase 1 (즉시)

- 공개 Supabase 정책과 키 공유 구조를 제거한다.
- 거래 수정 시 원본을 먼저 지우는 플로우를 중단한다.
- 입고/삭제/가져오기 경로를 서버 트랜잭션 또는 보상 롤백 구조로 바꾼다.
- 잘못된 자격증명 저장 시 로컬 fallback이 되도록 연결 검증과 복구를 넣는다.
- CI 빌드 명령과 실패 테스트를 먼저 복구해 품질 게이트를 다시 세운다.

### Phase 2 (이번 주)

- `InventoryList`, `OrderManagement`, `TransactionHistory`, `DocumentManagement`, `ImportModal`을 컨테이너/훅/뷰어/테이블 단위로 분리한다.
- `window.confirm`, `alert`, `localStorage`, `window.location`, `navigator.clipboard`를 어댑터로 감싼다.
- 자재/거래처 조회용 selector map을 공통화한다.

### Phase 3 (다음 스프린트)

- Supabase realtime의 전체 테이블 재조회 패턴을 델타 기반 또는 서버 집계 기반으로 개선한다.
- `exceljs`, 문서 분석, 차트 기능의 번들 전략을 재설계한다.
- 백업, 권한, 감사 로그를 서버 주도 구조로 재정리한다.

## 검증 결과

- `npm run build`: 통과
- 빌드 경고:
  - `DocumentManagement` 청크 약 458.91kB
  - 메인 청크 약 570.77kB
  - `exceljs` 청크 약 940.20kB
- `npm run test -- --run`: 실패
  - `src/__tests__/hooks/useBackup.test.ts` 3건 실패
  - `src/__tests__/hooks/useInventoryData.test.ts` 1건 실패
- `npx run build`: 실패
  - CI 워크플로우의 현재 빌드 명령 오류 재현

## 참고 문서

- 심층 리뷰: [2026-03-10-deep-app-review.md](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/docs/reviews/2026-03-10-deep-app-review.md)
- 성능 리뷰: [2026-03-10-root-react-performance-review.md](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/docs/reviews/2026-03-10-root-react-performance-review.md)
