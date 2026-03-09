# 루트 React 앱 성능 리뷰 (2026-03-10)

## 범위
- `hooks/useInventoryData.ts`
- `services/supabase.ts`
- `components/InventoryList.tsx`
- `components/OrderManagement.tsx`
- `components/DocumentManagement.tsx`
- `components/mobile/*` (Home, Inventory, Orders, History 중심)

## 요약
- 전체 건강도: **중**
- 긴급 이슈(높음): **3개**
- 개선 권장(중간/낮음): **4개**

## 이슈 목록

### 1) [긴급도: 높음] [비효율 데이터 처리] `useInventoryData`에서 `find` 중첩 + 순차 클라우드 쓰기
- 파일/라인:
  - [`hooks/useInventoryData.ts#L235`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L235)
  - [`hooks/useInventoryData.ts#L253`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L253)
  - [`hooks/useInventoryData.ts#L390`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L390)
  - [`hooks/useInventoryData.ts#L456`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L456)
- 문제:
  - 아이템 루프 내부에서 `materialsRef.current.find(...)`를 반복 호출해 O(items * materials) 패턴이 발생합니다.
  - 이후 `for ... of`에서 `await saveMaterialToCloud`를 순차 실행해 네트워크 왕복이 직렬화됩니다.
- 수정 방향:
  - 함수 시작 시 `materialMap = new Map(materialsRef.current.map(...))` 구성 후 O(1) 조회.
  - 업데이트 페이로드를 모아 `Promise.allSettled`(또는 배치 API/RPC)로 병렬 처리.

### 2) [긴급도: 높음] [O(n²) 패턴] `reverseStockEffects`의 이중 루프 + 반복 조회
- 파일/라인:
  - [`hooks/useInventoryData.ts#L525`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L525)
  - [`hooks/useInventoryData.ts#L537`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts#L537)
- 문제:
  - `stockTxs.forEach -> tx.items.forEach -> materials.find` 구조로 재고 역산 시 O(txs * items * materials)입니다.
  - 계산 후 저장도 다시 `find` + 순차 `await`로 수행됩니다.
- 수정 방향:
  - 최초 1회 map 인덱싱 후 `qtyMap` 계산.
  - 저장은 병렬 제출 또는 서버측 일괄 업데이트로 축소.

### 3) [긴급도: 높음] [데이터 패칭] Supabase 실시간 구독이 변경마다 전체 테이블 재조회
- 파일/라인:
  - [`services/supabase.ts#L49`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/services/supabase.ts#L49)
  - [`services/supabase.ts#L74`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/services/supabase.ts#L74)
  - [`services/supabase.ts#L95`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/services/supabase.ts#L95)
  - [`services/supabase.ts#L119`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/services/supabase.ts#L119)
  - [`services/supabase.ts#L140`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/services/supabase.ts#L140)
  - [`services/supabase.ts#L164`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/services/supabase.ts#L164)
- 문제:
  - `postgres_changes` 이벤트마다 debounce 후 `fetch*()`로 전체 목록을 다시 가져옵니다.
  - 쓰기 빈도가 높아지면 네트워크/CPU 부하가 선형 증가합니다.
- 수정 방향:
  - realtime payload의 row를 이용해 로컬 상태를 증분 반영(upsert/delete).
  - 초기 1회 full fetch + 이후 delta sync로 전환.

### 4) [긴급도: 중간] [불필요한 재계산] `OrderManagement` 검색 필터가 반복 선형 조회를 내부 호출
- 파일/라인:
  - [`components/OrderManagement.tsx#L169`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/OrderManagement.tsx#L169)
  - [`components/OrderManagement.tsx#L181`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/OrderManagement.tsx#L181)
  - [`components/OrderManagement.tsx#L230`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/OrderManagement.tsx#L230)
  - [`components/OrderManagement.tsx#L235`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/OrderManagement.tsx#L235)
- 문제:
  - `filteredOrders`에서 각 주문/아이템마다 `materials.find`, `suppliers.find`를 호출합니다.
  - 주문 수와 자재 수가 커질수록 검색 입력 시 렌더 지연이 커집니다.
- 수정 방향:
  - `materialNameMap`, `supplierNameMap`을 `useMemo`로 생성.
  - 검색용 문자열을 주문 단위로 사전 계산(인덱싱)해 필터 비용 감소.

### 5) [긴급도: 중간] [불필요한 재계산] `OrderManagement` 렌더 구간에서 중복 정렬/조회
- 파일/라인:
  - [`components/OrderManagement.tsx#L486`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/OrderManagement.tsx#L486)
  - [`components/OrderManagement.tsx#L780`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/OrderManagement.tsx#L780)
  - [`components/OrderManagement.tsx#L936`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/OrderManagement.tsx#L936)
  - [`components/OrderManagement.tsx#L990`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/OrderManagement.tsx#L990)
- 문제:
  - table/grid 두 경로에 동일한 `sortedItems` 정렬 로직이 반복되고, comparator 내부에서 `materials.find`를 호출합니다.
  - 이력 모달에서도 렌더 시점에 `transactions.filter(...).sort(...)`를 즉시 실행합니다.
- 수정 방향:
  - 주문별 정렬 결과를 memoized selector로 공통화.
  - 모달 데이터(`linkedInbounds`)를 `useMemo`로 분리.

### 6) [긴급도: 중간] [비효율 데이터 처리] `DocumentManagement`에서 자재 조회/필터/정렬이 중복
- 파일/라인:
  - [`components/DocumentManagement.tsx#L95`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/DocumentManagement.tsx#L95)
  - [`components/DocumentManagement.tsx#L115`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/DocumentManagement.tsx#L115)
  - [`components/DocumentManagement.tsx#L168`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/DocumentManagement.tsx#L168)
  - [`components/DocumentManagement.tsx#L576`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/DocumentManagement.tsx#L576)
  - [`components/DocumentManagement.tsx#L719`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/DocumentManagement.tsx#L719)
  - [`components/DocumentManagement.tsx#L107`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/DocumentManagement.tsx#L107)
  - [`components/DocumentManagement.tsx#L250`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/DocumentManagement.tsx#L250)
  - [`components/DocumentManagement.tsx#L256`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/DocumentManagement.tsx#L256)
- 문제:
  - 자재명 조회를 다수 위치에서 `materials.find`로 반복합니다.
  - `reportTransactions`, `unregisteredTransactions`, `inboundForDate`가 각자 전체 `transactions`를 별도 순회/정렬합니다.
- 수정 방향:
  - `materialMap` 사전 생성.
  - 기본 source list(예: active inbound)를 1회 계산 후 파생 리스트를 단계적으로 구성.

### 7) [긴급도: 중간] [모바일 성능] 모바일 화면에서 반복 스캔/조회 다발
- 파일/라인:
  - [`components/mobile/MobileHome.tsx#L24`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/mobile/MobileHome.tsx#L24)
  - [`components/mobile/MobileHome.tsx#L43`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/mobile/MobileHome.tsx#L43)
  - [`components/mobile/MobileHome.tsx#L200`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/mobile/MobileHome.tsx#L200)
  - [`components/mobile/MobileOrders.tsx#L50`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/mobile/MobileOrders.tsx#L50)
  - [`components/mobile/MobileOrders.tsx#L59`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/mobile/MobileOrders.tsx#L59)
  - [`components/mobile/MobileHistory.tsx#L58`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/mobile/MobileHistory.tsx#L58)
- 문제:
  - Home에서 통계 계산을 여러 번 분리 수행하고 렌더에서도 `materials.filter`를 재실행합니다.
  - Orders/History 검색 시 각 거래 아이템마다 `materials.find`를 반복합니다.
- 수정 방향:
  - `activeMaterials`, `activeTransactions`, `materialMap`, `supplierMap`을 상위에서 memoized 후 주입.
  - 모바일 목록의 검색용 문자열 precompute로 입력 지연 완화.

## 번들 크기 근거 (실측)
- `npm run build` 결과에서 큰 청크 확인:
  - `assets/DocumentManagement-*.js` 약 **458.91 kB**
  - `assets/vendor-charts-*.js` 약 **331.90 kB**
  - `assets/vendor-google-*.js` 약 **253.57 kB**
- 관련 import 근거:
  - [`components/OrderManagement.tsx#L5`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/OrderManagement.tsx#L5)
  - [`components/DocumentManagement.tsx#L9`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/DocumentManagement.tsx#L9)
  - [`services/geminiService.ts#L2`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/services/geminiService.ts#L2)
  - [`services/geminiService.ts#L3`](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/services/geminiService.ts#L3)

## 유지할 점 (짧게)
- 이벤트/타이머 정리는 전반적으로 양호했습니다.
  - `OrderManagement`의 `setTimeout/requestAnimationFrame` cleanup 존재.
  - `InventoryList`, `MobileInventory`의 이벤트 리스너 해제 로직 확인.
