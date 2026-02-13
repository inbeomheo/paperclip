# PipeMaster 버그 수정 플랜

> Codex MCP 5-agent 병렬 분석 결과 기반 (2026-02-14)
> 총 73건 발견 → 중복 제거 후 **63건 확정**

## 요약

| 심각도 | 건수 | 설명 |
|--------|------|------|
| Critical | 2 | 보안 취약점, 데이터 오염 |
| High | 17 | 데이터 손실, 레이스 컨디션, 보안 |
| Medium | 31 | 로직 오류, 비동기 미처리, 검증 누락 |
| Low | 13 | 메모리 누수, 미사용 코드, UI 미세 오류 |

---

## Phase 1: Critical Security (3건) — 즉시 수정

### 1.1 [Critical] CloudConnectModal.tsx — RLS 완전 공개 정책
- **위치**: :76, :80, :84, :92, :99
- **문제**: Setup SQL이 `FOR ALL USING (true)` RLS 정책 생성 → 모든 클라이언트가 전체 데이터 읽기/쓰기/삭제 가능
- **수정**: `auth.uid()` 기반 제한 정책으로 교체

### 1.2 [High] CloudConnectModal.tsx — API 키 QR/클립보드 노출
- **위치**: :168, :171, :227
- **문제**: Supabase API 키가 QR 페이로드와 클립보드에 직접 포함
- **수정**: 프로젝트 URL + 단기 초대 토큰만 공유, raw key 제거

### 1.3 [High] services/geminiService.ts — API 키 localStorage 노출
- **위치**: :7
- **문제**: Gemini API 키가 localStorage에 저장 → XSS 시 탈취 가능
- **수정**: 서버 프록시 또는 환경변수 기반으로 전환 (현재 아키텍처상 .env.local 사용 권장)

---

## Phase 2: Data Integrity (8건) — 최우선 수정

### 2.1 [High] App.tsx:226 — 편집 시 원본 삭제 후 데이터 손실
- **문제**: 거래 편집 시 원본을 먼저 삭제 → 모달 취소/저장 실패 시 원본 유실
- **수정**: 새 저장 성공 후에만 원본 삭제 (replace 패턴)

### 2.2 [High] useInventoryData.ts:225,256,360-366 — 클라우드 쓰기 비원자성
- **문제**: 트랜잭션/발주/자재가 별도 저장 → 부분 실패 시 영구 불일치
- **수정**: 실패 시 보상 롤백 로직 추가

### 2.3 [High] useInventoryData.ts:234 — 재고 업데이트 레이스 컨디션
- **문제**: 캡처된 materials 스냅샷에서 delta 계산 → stale 기준 수량
- **수정**: functional updater(`prev =>`) 내부에서 계산

### 2.4 [High] useInventoryData.ts:480,488 — 삭제 시 재고 역보정 누락
- **문제**: 소프트 삭제 시 재고 영향 미역전 → 수동 재계산 전까지 부정확
- **수정**: 삭제 시 자동 역방향 재고 조정

### 2.5 [Critical] OrderReceiveModal.tsx:128,207 — 음수 수량 허용
- **문제**: 음수 입력이 검증 없이 통과 → 입고 데이터 오염
- **수정**: `Math.max(0, qty)` 클램핑 + 제출 전 `< 0` 거부

### 2.6 [High] import/utils.ts:186 — 미인식 거래유형을 OUTBOUND로 반환
- **문제**: CSV 파싱 시 미매칭 → 기본값 OUTBOUND → 의도치 않은 재고 차감
- **수정**: `null` 반환 또는 throw로 변경

### 2.7 [Medium] BulkEditModal.tsx:109,114,119 — 잘못된 입력 0 강제 변환
- **문제**: `isNaN(val) ? 0 : val`로 빈/잘못된 입력이 재고 0으로 덮어씀
- **수정**: 잘못된 입력 거부, 검증 에러로 저장 차단

### 2.8 [Medium] useInventoryData.ts:604-605 — 숫자 0값 무시
- **문제**: Import 시 truthy 검사로 유효한 `0`이 무시됨
- **수정**: nullish 검사(`!== undefined && !== null`)

---

## Phase 3: Race Conditions & Async (8건)

### 3.1 [High] OrderReceiveModal.tsx:203,460 — 이중 제출 경쟁
- **수정**: 함수 시작부에 `if (isSaving) return;` 조기 탈출 가드

### 3.2 [High] TransactionModal.tsx:408,421 — 비동기 저장 미대기
- **수정**: `await onSubmit()` 후 성공 시에만 `onClose()`

### 3.3 [Medium] MaterialModal.tsx:87,93 — 비동기 저장 미대기
- **수정**: 동일 패턴 적용

### 3.4 [High] ImportModal.tsx:203,209,241,430 — 파싱 레이스 컨디션
- **수정**: useRef 카운터로 오래된 파싱 결과 무시

### 3.5 [High] services/supabase.ts:91,136,181 — 채널 메모리 누수
- **수정**: 구독 시점에 클라이언트 캡처, 해당 클라이언트로 removeChannel

### 3.6 [High] services/supabase.ts:28 — 연결 해제 시 클라이언트 미정리
- **수정**: `return false` 전에 `supabase = undefined`

### 3.7 [Medium] services/supabase.ts:63,109,154 — fetch 후 unmount 레이스
- **수정**: `let active = true` + cleanup에서 `active = false`

### 3.8 [Medium] useInventoryData.ts:786 / useBackup.ts:80 — 복원 미대기
- **수정**: `async` + `await restoreFromBackup()`

---

## Phase 4: Input Validation & Security (7건)

### 4.1 [High] App.tsx:242 — CSV 수식 인젝션
- **수정**: 수식 트리거 문자(`=+@-`) 앞에 `'` 접두사

### 4.2 [High] DocumentManagement.tsx:296 — URL 미검증 window.open
- **수정**: 프로토콜 허용목록 검증 + `noopener,noreferrer`

### 4.3 [Medium] TransactionHistory.tsx:443,900 — URL 미검증
- **수정**: 동일 패턴

### 4.4 [High] InventoryList.tsx:1345,582 — 인라인 음수 수량
- **수정**: `min=0` 강제, `Number.isFinite && >= 0` 검증

### 4.5 [Medium] MaterialModal.tsx:56,87 — 공백 이름 통과
- **수정**: `formData.name.trim()` 후 검증

### 4.6 [Medium] TransactionModal.tsx:228,234 — parseInt 미검증
- **수정**: `Number.isInteger(q) && q > 0` 검증

### 4.7 [Medium] BulkEditModal.tsx:108,113,118 — min/max 교차 검증 없음
- **수정**: `minStockLevel <= maxStockLevel` 검증 추가

---

## Phase 5: Service & Utility Fixes (8건)

### 5.1 [High] supabase.ts:293,296 — 배치 에러 무시
- **수정**: `.throwOnError()` 또는 결과 검사

### 5.2 [High] exceljsLoader.ts:20,49 — CDN 실패 시 데드락
- **수정**: 실패한 script 태그 제거 후 새로 생성

### 5.3 [Medium] exceljsLoader.ts:45 — 실패 후 재시도 불가
- **수정**: catch에서 `loadPromise = null`

### 5.4 [Medium] exceljsLoader.ts:32 — SRI 미적용
- **수정**: `script.integrity` + `crossOrigin` 설정

### 5.5 [Medium] firebase.ts:37,52,129 — 프로젝트 전환 시 인증 레이스
- **수정**: 앱 전환 시 `signInPromise = null`

### 5.6 [Medium] geminiService.ts:21 — 파일 크기 계산 오류
- **수정**: base64→바이트 변환 공식 적용

### 5.7 [Medium] geminiService.ts:117 — 청크 실패 삼켜짐
- **수정**: 실패 추적 + 전부 실패 시 throw

### 5.8 [Medium] date.ts:9 — Invalid Date 미처리
- **수정**: `Number.isNaN(date.getTime())` 검증

---

## Phase 6: UI/UX & Dashboard (10건)

### 6.1 [Medium] Dashboard.tsx:27,66 — 삭제된 거래 포함 집계
- **수정**: `if (t.deletedAt) return` 추가

### 6.2 [Medium] MobileHistory.tsx:211 — RETURN/TRANSFER 부호 오류
- **수정**: 타입별 부호 명시적 매핑

### 6.3 [Low] MaterialDetailPanel.tsx:257 — 거래 부호 로직 오류 (중복)
- **수정**: 동일 매핑 패턴

### 6.4 [Medium] InventoryPagination.tsx:25-26 — totalItems=0 표시 오류
- **수정**: `totalItems === 0 ? 0 : ...`

### 6.5 [Medium] InventoryPagination.tsx:63 — totalPages=0 시 버튼 활성
- **수정**: `disabled={totalPages <= 1 || currentPage >= totalPages}`

### 6.6 [Medium] InventoryGrid.tsx:135 — stopPropagation 누락
- **수정**: `e.stopPropagation()` 추가

### 6.7 [Medium] OrderManagement.tsx:100,107,472 — 숨겨진 상태 RAF 무한루프
- **수정**: 가시성 확인 또는 재시도 횟수 제한

### 6.8 [Medium] OrderHistoryModal.tsx:141-155 — 핸들러 없을 때 빈 버튼
- **수정**: 핸들러 존재 시에만 렌더링

### 6.9 [Low] InventoryList.tsx:873,875 — Split View 토글 초기화 반전
- **수정**: 비활성화 시 `setDetailMaterialId(null)`

### 6.10 [Medium] useEscapeKey.ts:20 + App.tsx:111 — ESC 다중 트리거
- **수정**: 최상위 모달만 닫도록 z-order 게이팅

---

## Phase 7: Type Safety & Cleanup (9건)

### 7.1 [High] types/supplier.ts:19 — SupplierCreate에 id 필수
- **수정**: `Omit<Supplier, 'id' | 'deletedAt'>`

### 7.2 [Medium] BackupModal.tsx:78 — 백업 검증 느슨
- **수정**: 스키마 런타임 검증 (zod 또는 수동)

### 7.3 [Medium] BackupModal.tsx:42,45,46,314 — loadCloudBackups 레이스
- **수정**: AbortController 또는 시퀀스 가드

### 7.4 [Medium] MobileOrders.tsx:16 / orders/utils.ts — status 타입 안전성
- **수정**: `string` → `TransactionStatus` 타입 사용

### 7.5 [Medium] import/types.ts:15-41 — ImportRow 모드별 분리 필요
- **수정**: discriminated union 또는 optional 필드

### 7.6 [Medium] typeGuards.ts:120 — 느슨한 날짜 검증
- **수정**: 왕복 검증 적용

### 7.7 [Medium] useMaterials.ts:54 / useSuppliers.ts:48 — Last-Write-Wins
- **수정**: 부분 필드 update 전송

### 7.8 [Medium] DocumentManagement.tsx:200,225 — analyzingId 단일값 경합
- **수정**: `Set<string>` 추적

### 7.9 [Medium] supabase.ts:51,97,142 — 삭제된 행 노출
- **수정**: `.is('deletedAt', null)` 필터

---

## Phase 8: Low Priority (8건)

### 8.1-8.4 메모리 누수 (ObjectURL 미revoke)
- ImportModal.tsx:497, BackupModal.tsx:60, Dashboard.tsx:229, import/utils.ts:229
- **수정**: `URL.revokeObjectURL()` 호출

### 8.5 [Low] useInventoryData.ts:111 — 백업 정리 인덱스 스킵
- **수정**: 키 수집 후 삭제

### 8.6 [Low] ImportDropZone.tsx:50-54 — 파일 input 확장자 검증 누락
- **수정**: change 핸들러에도 검증 추가

### 8.7 [Low] SupplierManagement.tsx:97,102 — 정규식 lastIndex 변이
- **수정**: 비전역 검사 또는 인덱스 기반 분할

### 8.8 [Low] 미사용 코드 정리
- `inventory/constants.ts:22` SPLIT_VIEW_STORAGE_KEY
- `inventory/types.ts:53` DeleteModalState
- `orders/utils.ts` 전체 (중복 함수)
- **수정**: 제거 또는 통합

---

## 실행 전략

### Codex 에이전트 배분 (5개 병렬)

| 에이전트 | Phase | 파일 | 예상 건수 |
|----------|-------|------|----------|
| Agent A | Phase 1+2 | CloudConnectModal, App.tsx, useInventoryData.ts, OrderReceiveModal, import/utils.ts, BulkEditModal | 11건 |
| Agent B | Phase 3 | OrderReceiveModal, TransactionModal, MaterialModal, ImportModal, supabase.ts, useBackup.ts | 8건 |
| Agent C | Phase 4+5 | App.tsx(CSV), DocumentManagement, TransactionHistory, InventoryList, exceljsLoader, firebase, geminiService, date | 15건 |
| Agent D | Phase 6 | Dashboard, MobileHistory, MaterialDetailPanel, InventoryPagination, InventoryGrid, OrderManagement, OrderHistoryModal, useEscapeKey | 10건 |
| Agent E | Phase 7+8 | types/, BackupModal, MobileOrders, import/types, typeGuards, supabase, 메모리누수 전체, 미사용코드 | 17건 |

### 검증 단계
1. 각 Phase 수정 후 `npm run build` 검증
2. 전체 수정 후 `npm test -- --run` 실행
3. Critical/High 수정은 수동 코드 리뷰 교차 검증
