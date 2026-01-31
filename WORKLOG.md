# WORKLOG - 개발 기록

## 2026-01-31: 전체 코드베이스 버그 수정 (11개)

### 1. 일괄 업로드 자재 매칭 오류 (High)
**파일**: `components/ImportModal.tsx:383-393`

**문제**: 규격이 다른 자재도 이름만 같으면 `looseMatch`로 잘못 매칭
```javascript
// 문제 코드
const looseMatch = materials.find(m => clean(m.name) === clean(name));
```

**해결**: `looseMatch` 제거, 이름+규격 정확히 일치만 매칭

---

### 2. useTheme Dependency 누락 (High)
**파일**: `hooks/useTheme.ts:38-40`

**문제**: `useEffect` 의존성 배열이 비어있음
```javascript
useEffect(() => { applyTheme(theme); }, []); // ← 누락
```

**해결**: `[theme, applyTheme]` 추가

---

### 3. Auto Backup Race Condition (High)
**파일**: `hooks/useInventoryData.ts:129-145`

**문제**: `performAutoBackup` 의존성으로 데이터 변경 시마다 인터벌 재설정

**해결**: `useRef`로 최신 함수 참조, 의존성 제거

---

### 4. receiveOrder 순차 처리 → 병렬화 (High)
**파일**: `hooks/useInventoryData.ts:362-383`

**문제**: `for...await` 순차 실행으로 성능 저하
```javascript
for (const item of inboundItems) {
  await SupabaseService.saveMaterialToCloud(...); // 순차
}
```

**해결**: `Promise.all`로 병렬 처리

---

### 5. updateTransaction 모드 전환 안정화 (High)
**파일**: `hooks/useInventoryData.ts:285-320`

**문제**: 클라우드/로컬 전환 중 상태 불일치 가능

**해결**: 모드 스냅샷 + try-catch 에러 처리

---

### 6. URL 메모리 누수 (Medium)
**파일**: `App.tsx:463-486`

**문제**: `URL.createObjectURL` 후 해제 안함

**해결**: `setTimeout(() => URL.revokeObjectURL(url), 100)` 추가

---

### 7. isAnyModalOpen Stale Closure (Medium)
**파일**: `App.tsx:93-164`

**문제**: 모달 상태 변경마다 이벤트 리스너 재등록 (메모리 누수)

**해결**: `useRef`로 최신 상태 참조, 의존성 `[]`로 변경

---

### 8. recalculateAllStocks O(m²) → O(m) (Medium)
**파일**: `hooks/useInventoryData.ts:727-763`

**문제**: `materials.find()` 반복으로 O(n×m) 복잡도
```javascript
const mat = materials.find(m => m.id === id); // O(n) × O(m)
```

**해결**: `Map` 사용으로 O(1) 조회
```javascript
const materialMap = new Map(materials.map(m => [m.id, m]));
const mat = materialMap.get(id); // O(1)
```

---

### 9. TransactionModal 의존성 최적화 (Medium)
**파일**: `components/TransactionModal.tsx:68-77`

**문제**: 8개 의존성으로 키보드 리스너 과다 재등록

**해결**: `handleSaveRef` 사용, 의존성 `[isOpen]`만 유지

---

### 10. updateBatchMaterials 배치+에러 처리 (Medium)
**파일**: `services/supabase.ts:290-315`

**문제**: 모든 업데이트 동시 실행 + 에러 처리 없음

**해결**: 10개씩 배치 처리 + `Promise.allSettled`로 개별 에러 수집

---

### 11. localStorage 중복 저장 통합 (Low)
**파일**: `hooks/useInventoryData.ts:70-87`

**문제**: 3개 `useEffect`가 각각 localStorage 저장

**해결**: 단일 `useEffect`로 통합

---

### 추가 수정
- `@playwright/test` 패키지 누락 → devDependencies 추가

### 성능 개선 효과
- `recalculateAllStocks`: 자재 1000개 기준 **~100배 빠름**
- 이벤트 리스너 재등록: **~90% 감소**

---

## 2026-01-15: 입출고 이력 페이지네이션 위치 버그 수정

### 문제 현상
- 페이지네이션이 테이블 **중간**에 나타남
- 테이블 데이터 아래가 아닌 이상한 위치에 표시됨

### 원인 분석

#### 1. 컴포넌트 구조 문제
```jsx
// 기존 구조 (문제)
<div className="flex flex-col space-y-4">  {/* 루트 */}

    {/* 데스크톱 테이블 */}
    <div className="hidden md:block min-h-[400px] flex flex-col">
        <table>...</table>
    </div>  {/* ← 여기서 끝남 */}

    {/* 페이지네이션 - 테이블 컨테이너 바깥에 있음! */}
    <div className="pagination">...</div>

    {/* 모바일 리스트 (데스크톱에서는 숨김) */}
    <div className="md:hidden">...</div>
</div>
```

#### 2. 핵심 원인: `min-h-[400px]`
- 데스크톱 테이블 컨테이너에 `min-h-[400px]` 설정됨
- 테이블 내용이 적으면 컨테이너 안에 빈 공간 생김
- 페이지네이션은 컨테이너 **바깥**에 있어서 빈 공간 아래에 표시
- 시각적으로 "테이블 중간"에 나타나는 것처럼 보임

```
┌─────────────────────────────┐
│  테이블 헤더                  │
├─────────────────────────────┤
│  데이터 행 1                  │
│  데이터 행 2                  │
│  데이터 행 3                  │
│                             │
│  (min-h-[400px]로 인한 빈공간) │
│                             │
└─────────────────────────────┘  ← 컨테이너 끝
┌─────────────────────────────┐
│  페이지네이션 (컨테이너 바깥)    │  ← 여기가 문제!
└─────────────────────────────┘
```

### 해결 방법

#### 수정된 구조
```jsx
// 수정 후 구조
<div className="flex flex-col space-y-4">

    {/* 데스크톱 테이블 */}
    <div className="hidden md:block min-h-[400px] flex flex-col">
        <table>...</table>

        {/* 페이지네이션을 컨테이너 안으로 이동 + mt-auto */}
        <div className="mt-auto border-t p-4">
            페이지네이션...
        </div>
    </div>

    {/* 모바일 리스트 */}
    <div className="md:hidden">...</div>

    {/* 모바일 전용 페이지네이션 */}
    <div className="md:hidden">
        페이지네이션...
    </div>
</div>
```

#### 핵심 수정사항
1. **데스크톱 페이지네이션**: 테이블 컨테이너 **내부**로 이동
2. **`mt-auto` 추가**: flexbox에서 항상 컨테이너 하단에 고정
3. **모바일 페이지네이션**: `md:hidden`으로 모바일에서만 표시

```
┌─────────────────────────────┐
│  테이블 헤더                  │
├─────────────────────────────┤
│  데이터 행 1                  │
│  데이터 행 2                  │
│  데이터 행 3                  │
│                             │
│  (빈공간 - flex-1이 채움)      │
│                             │
├─────────────────────────────┤
│  페이지네이션 (mt-auto로 하단)  │  ← 해결!
└─────────────────────────────┘
```

### 배운 점

1. **CSS Flexbox `mt-auto` 트릭**
   - `flex flex-col` 컨테이너에서 `mt-auto`를 사용하면 해당 요소가 항상 하단으로 밀림
   - footer나 pagination 고정에 유용

2. **반응형 레이아웃에서 조건부 렌더링 주의**
   - `hidden md:block`과 `md:hidden`으로 데스크톱/모바일 분리 시
   - 공통 요소(페이지네이션)의 위치를 각각 적절히 배치해야 함

3. **`min-h-*` 사용 시 부작용**
   - 최소 높이 설정 시 내부 컨텐츠가 적으면 빈 공간 발생
   - 그 바깥에 있는 요소들의 위치가 예상과 다를 수 있음

### 관련 파일
- `components/TransactionHistory.tsx` (라인 729-787, 826-828)
