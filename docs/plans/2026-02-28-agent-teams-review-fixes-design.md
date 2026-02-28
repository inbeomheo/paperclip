# Agent Teams 리뷰 결과 수정 구현 플랜

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Agent Teams 교차 검증으로 도출된 5개 핵심 이슈를 순차적으로 수정하여 데이터 무결성과 코드 품질을 개선한다.

**Architecture:** localStorage 저장 실패 알림 → ID 유일성 보장 → export 코드 중복 제거 → 클라우드 모드 stale closure 해결 → 출고 음수 방어. 각 수정은 독립적이되, #4(stale closure)와 #5(음수 체크)는 같은 파일의 같은 함수를 수정하므로 순서 준수 필수.

**Tech Stack:** React 19, TypeScript, Vite, localStorage, Supabase, react-hot-toast

---

## Task 1: localStorage 쿼터 에러 toast 알림

**Files:**
- Modify: `utils/storage.ts:10-15`
- Modify: `hooks/useDebouncedLocalStorage.ts:33-37`

**Step 1: storage.ts에 쿼터 에러 알림 추가**

```typescript
// utils/storage.ts — 전체 교체
import { showToast } from './toast';

export const storage = {
  get: <T>(key: string, fallback: T): T => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : fallback;
    } catch {
      return fallback;
    }
  },
  set: (key: string, value: unknown): void => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      if (e instanceof DOMException && e.name === 'QuotaExceededError') {
        showToast.error('저장 공간이 부족합니다. 설정 > 백업에서 오래된 데이터를 정리해주세요.');
      }
      console.error(`Failed to save ${key} to localStorage:`, e);
    }
  },
  remove: (key: string): void => {
    localStorage.removeItem(key);
  },
};
```

**Step 2: useDebouncedLocalStorage에도 동일 패턴 적용**

```typescript
// hooks/useDebouncedLocalStorage.ts:32-37 — catch 블록 교체
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(valueRef.current));
      } catch (e) {
        if (e instanceof DOMException && e.name === 'QuotaExceededError') {
          // dynamic import로 순환 의존 방지
          import('../utils/toast').then(({ showToast }) => {
            showToast.error('저장 공간이 부족합니다. 설정 > 백업에서 오래된 데이터를 정리해주세요.');
          });
        }
        console.error(`Failed to save ${key} to localStorage:`, e);
      }
    }, delay);
```

**Step 3: 빌드 검증**

Run: `npm run build`
Expected: 에러 없이 빌드 성공

**Step 4: 커밋**

```bash
git add utils/storage.ts hooks/useDebouncedLocalStorage.ts
git commit -m "fix: localStorage 쿼터 초과 시 사용자 toast 알림 추가"
```

---

## Task 2: Date.now() → crypto.randomUUID() ID 교체

**Files:**
- Modify: `hooks/useInventoryData.ts:203,353,478` (3곳)
- Modify: `hooks/inventory/useMaterials.ts:41` (1곳)
- Modify: `hooks/inventory/useImportData.ts:37,60,129` (3곳)
- Modify: `components/SupplierManagement.tsx:154` (1곳)

**Step 1: useInventoryData.ts — 3곳 교체**

```
Line 203: id: `tx-${Date.now()}`       → id: `tx-${crypto.randomUUID()}`
Line 353: id: `tx-in-${Date.now()}`    → id: `tx-in-${crypto.randomUUID()}`
Line 478: id: `mat-${Date.now()}`      → id: `mat-${crypto.randomUUID()}`
```

**Step 2: useMaterials.ts — 1곳 교체**

```
Line 41: id: `mat-${Date.now()}`       → id: `mat-${crypto.randomUUID()}`
```

**Step 3: useImportData.ts — 3곳 교체**

```
Line 37:  id: `sup-imp-${Date.now()}-${idx}`   → id: `sup-imp-${crypto.randomUUID()}`
Line 60:  const matId = `mat-imp-${Date.now()}-${idx}`  → const matId = `mat-imp-${crypto.randomUUID()}`
Line 129: id: `tx-imp-${Date.now()}-${idx}`    → id: `tx-imp-${crypto.randomUUID()}`
```

**Step 4: SupplierManagement.tsx — 1곳 교체**

```
Line 154: id: `sup-${Date.now()}`      → id: `sup-${crypto.randomUUID()}`
```

**Step 5: 빌드 검증**

Run: `npm run build`
Expected: 에러 없이 빌드 성공

**Step 6: 테스트 실행**

Run: `npm test -- --run`
Expected: 기존 테스트 모두 통과

**Step 7: 커밋**

```bash
git add hooks/useInventoryData.ts hooks/inventory/useMaterials.ts hooks/inventory/useImportData.ts components/SupplierManagement.tsx
git commit -m "fix: Date.now() 기반 ID를 crypto.randomUUID()로 교체하여 충돌 방지"
```

---

## Task 3: handleExport 250줄 중복 → services/export/ 연결

**Files:**
- Modify: `App.tsx:282-534` (250줄 → ~15줄)
- Reference: `services/export/exportData.ts` (이미 완전 구현됨)
- Reference: `services/export/types.ts` (ExportOptions, ExportContext)

**Step 1: App.tsx에 import 추가**

App.tsx 상단 import에 추가:
```typescript
import { buildExportData, downloadExportFile } from './services/export/exportData';
import type { ExportContext } from './services/export/types';
```

**Step 2: handleExport 함수 교체**

App.tsx의 `handleExport` 함수(line 282~534, 약 250줄)를 아래로 교체:

```typescript
  const handleExport = async (options: ExportOptions) => {
    try {
      const context: ExportContext = {
        materials: activeMaterials,
        transactions: activeTransactions,
        suppliers: activeSuppliers,
      };
      const preparedData = buildExportData(options, context);
      await downloadExportFile(options, preparedData);
    } catch (error) {
      console.error('Export failed:', error);
      alert(`내보내기 실패: ${error instanceof Error ? error.message : String(error)}`);
    }
  };
```

**주의**: `ExportOptions` 타입이 이미 App.tsx에서 사용 중인지 확인. 기존 `options` 파라미터 타입과 `services/export/types.ts`의 `ExportOptions`가 동일 구조인지 검증 필요.

**Step 3: 미사용 import 정리**

handleExport 교체로 불필요해진 App.tsx 내부 참조 확인. `escapeCsv` 인라인 함수와 `csvContent` 선언이 제거되면서 관련 변수도 함께 정리.

**Step 4: 빌드 검증**

Run: `npm run build`
Expected: 에러 없이 빌드 성공

**Step 5: 수동 테스트**

1. 앱 실행 후 내보내기 모달 열기
2. CSV 내보내기 → 파일 다운로드 확인, 내용 검증
3. XLSX 내보내기 → 파일 다운로드 확인, 내용 검증
4. 자재현황/현장별/입출고이력 3가지 타입 각각 확인

**Step 6: 커밋**

```bash
git add App.tsx
git commit -m "refactor: handleExport 250줄 중복 제거 → services/export/ 서비스 호출로 교체"
```

---

## Task 4: stale closure 수정 (useRef 패턴)

**Files:**
- Modify: `hooks/useInventoryData.ts` (상단 ref 추가 + 5개 함수 수정)

**Step 1: 훅 상단에 ref 선언 추가**

`useInventoryData.ts`의 state 선언 직후 (약 line 25 부근, `const [materials, setMaterials]` 다음)에 추가:

```typescript
  // Ref로 최신 상태 추적 — 클라우드 모드 콜백에서 stale closure 방지
  const materialsRef = useRef(materials);
  materialsRef.current = materials;
  const transactionsRef = useRef(transactions);
  transactionsRef.current = transactions;
```

import에 `useRef` 추가 (이미 있으면 스킵):
```typescript
import { useState, useEffect, useCallback, useRef } from 'react';
```

**Step 2: addTransaction 수정 (line 218-249)**

클라우드 모드 블록 내에서 `materials` → `materialsRef.current` 교체:

```
Line 229: const material = materials.find(...)  → const material = materialsRef.current.find(...)
Line 247: const mat = materials.find(...)       → const mat = materialsRef.current.find(...)
```

useCallback 의존성에서 `materials` 제거:
```
Line ~271: }, [isCloudConnected, materials]);  → }, [isCloudConnected]);
```

**Step 3: updateTransaction 수정 (line 294-337)**

```
Line 295: const tx = transactions.find(...)  → const tx = transactionsRef.current.find(...)
```

useCallback 의존성에서 `transactions` 제거:
```
Line 337: }, [isCloudConnected, transactions]);  → }, [isCloudConnected]);
```

**Step 4: receiveOrder 수정 (line 339-405)**

클라우드 모드 블록에서 `materials` 참조를 `materialsRef.current`로 교체:
```
receiveOrder 내부의 materials.find(...) → materialsRef.current.find(...)
```

useCallback 의존성:
```
}, [isCloudConnected, materials]);  → }, [isCloudConnected]);
```

**Step 5: revertInboundTransaction 수정 (line 407-465)**

```
Line 408: const inboundTx = transactions.find(...)  → const inboundTx = transactionsRef.current.find(...)
Line 413: const order = transactions.find(...)       → const order = transactionsRef.current.find(...)
Line 423: const mat = materials.find(...)            → const mat = materialsRef.current.find(...)
Line 451: const mat = materials.find(...)            → const mat = materialsRef.current.find(...)
```

useCallback 의존성:
```
}, [isCloudConnected, transactions, materials]);  → }, [isCloudConnected]);
```

**Step 6: cancelOrder 수정 (line 467-474)**

```
Line 469: const tx = transactions.find(...)  → const tx = transactionsRef.current.find(...)
```

useCallback 의존성:
```
}, [isCloudConnected, transactions]);  → }, [isCloudConnected]);
```

**Step 7: 빌드 및 테스트**

Run: `npm run build && npm test -- --run`
Expected: 빌드 성공 + 기존 테스트 모두 통과

**Step 8: 커밋**

```bash
git add hooks/useInventoryData.ts
git commit -m "fix: 클라우드 모드 stale closure 수정 — useRef로 최신 상태 추적"
```

---

## Task 5: 출고 시 재고 음수 방어

**Files:**
- Modify: `hooks/useInventoryData.ts:238-240` (클라우드 모드)
- Modify: `hooks/useInventoryData.ts:260-266` (로컬 모드)

**Step 1: 클라우드 모드 출고 음수 방어 (line 235-241)**

변경 전:
```typescript
              let newQuantity = material.quantity;
              if (type === TransactionType.INBOUND || type === TransactionType.RETURN) {
                newQuantity += item.quantity;
              } else if (type === TransactionType.OUTBOUND) {
                newQuantity -= item.quantity;
              }
              updates = { quantity: newQuantity };
```

변경 후:
```typescript
              let newQuantity = material.quantity;
              if (type === TransactionType.INBOUND || type === TransactionType.RETURN) {
                newQuantity += item.quantity;
              } else if (type === TransactionType.OUTBOUND) {
                newQuantity = Math.max(0, newQuantity - item.quantity);
              }
              updates = { quantity: newQuantity };
```

**Step 2: 로컬 모드 출고 음수 방어 (line 261-266)**

변경 전:
```typescript
                if (type === TransactionType.INBOUND || type === TransactionType.RETURN) {
                  newQuantity += item.quantity;
                } else if (type === TransactionType.OUTBOUND) {
                  newQuantity -= item.quantity;
                }
```

변경 후:
```typescript
                if (type === TransactionType.INBOUND || type === TransactionType.RETURN) {
                  newQuantity += item.quantity;
                } else if (type === TransactionType.OUTBOUND) {
                  newQuantity = Math.max(0, newQuantity - item.quantity);
                }
```

**Step 3: 빌드 및 테스트**

Run: `npm run build && npm test -- --run`
Expected: 빌드 성공 + 기존 테스트 모두 통과

**Step 4: 커밋**

```bash
git add hooks/useInventoryData.ts
git commit -m "fix: 출고 시 재고 음수 방어 — Math.max(0, ...) 적용"
```

---

## 전체 완료 후 검증

**최종 빌드**: `npm run build`
**최종 테스트**: `npm test -- --run`
**수동 확인 체크리스트**:
- [ ] 자재 추가 후 ID가 UUID 형식인지 확인
- [ ] 출고 처리 시 재고가 0 이하로 내려가지 않는지 확인
- [ ] CSV/XLSX 내보내기가 정상 동작하는지 확인
- [ ] 개발자 도구 Application > localStorage에서 데이터 저장 확인
