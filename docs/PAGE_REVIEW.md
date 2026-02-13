# 페이지별 코드 리뷰

> 작성일: 2026-01-20
> 대상: PipeMaster 배관자재 재고관리 웹앱의 주요 화면 컴포넌트

---

## 1. Dashboard.tsx (대시보드)

### 현재 상태 분석

| 항목 | 내용 |
|------|------|
| 파일 크기 | ~560줄 |
| 주요 기능 | 프로젝트 진행률, 물량 현황, 입/출고 통계, 거래처별 입고 현황, 입고 지연 알림 |
| 의존성 | `Skeleton`, `lucide-react`, Recharts (미사용 import) |

**핵심 로직:**
- `useMemo`로 6개의 통계 계산 (analysis, supplierStats, volumeStats, delayedSuppliers, inactiveItemsCount, volumeAnalysis)
- CSV 다운로드 기능 (`handleDownloadSupplierStats`)
- 로딩 상태 관리 (`isReady`)

### 문제점

1. **성능 이슈**
   - 6개의 무거운 `useMemo` 연산이 매번 실행됨
   - `transactions.forEach`가 여러 곳에서 중복 반복 (비효율적)

2. **코드 중복**
   - 거래처 이름 조회 로직이 여러 `useMemo` 내에서 반복
   - 날짜 계산 로직 중복 (`oneWeekAgo`, `startOfMonth` 등)

3. **UX 문제**
   - 다크모드 스타일이 일부 하드코딩됨 (`bg-[#1C1C1E]`)
   - 빈 데이터 상태에 대한 처리 미흡

4. **미사용 코드**
   - `getEnglishCategoryName` 함수가 영어명 반환하지만 실제 사용처 제한적

### 개선안

```typescript
// 1. 통계 계산 통합 - 한번의 반복으로 여러 통계 계산
const allStats = useMemo(() => {
  const result = { ... };
  transactions.forEach(tx => {
    // 한번 반복으로 모든 통계 계산
  });
  return result;
}, [transactions, materials, suppliers]);

// 2. 날짜 유틸리티 분리
// utils/dateHelpers.ts
export const getWeekAgo = () => new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
export const getMonthStart = () => new Date(new Date().getFullYear(), new Date().getMonth(), 1);

// 3. Tailwind config에 커스텀 컬러 추가
// tailwind.config.js
colors: {
  'apple-dark': '#1C1C1E',
  'apple-light': '#F5F5F7',
}
```

**우선순위: 중간** - 기능은 정상 동작하지만 성능 최적화 필요

---

## 2. InventoryList.tsx (재고 목록)

### 현재 상태 분석

| 항목 | 내용 |
|------|------|
| 파일 크기 | ~1,200줄+ (매우 큼) |
| 주요 기능 | 재고 테이블/그리드 뷰, 검색/필터/정렬, 일괄 편집, 키보드 네비게이션, 분할 뷰 |
| 상태 변수 | 30개 이상의 `useState` |

**핵심 기능:**
- 다중 컬럼 정렬 (Shift+Click)
- 컬럼 리사이징 및 가시성 설정
- 키보드 단축키 (↑↓, Enter, Space, Ctrl+A)
- LocalStorage 영속화 (컬럼 설정, 너비)

### 문제점

1. **파일 크기 과대**
   - 1,200줄 이상으로 단일 책임 원칙 위반
   - 테스트 및 유지보수 어려움

2. **상태 관리 복잡성**
   - 30개 이상의 `useState`로 상태 추적 어려움
   - 관련 상태들이 분산되어 있음

3. **이벤트 핸들러 복잡성**
   - `handleTableKeyDown`이 50줄 이상
   - 여러 useEffect에서 document 이벤트 리스너 관리

4. **렌더링 최적화 부족**
   - 테이블 행이 개별 memo되지 않음
   - 필터 변경 시 전체 리스트 재렌더링

5. **접근성**
   - 일부 버튼에 `aria-label` 누락
   - 스크린 리더 지원 부족

### 개선안

```
# 1. 컴포넌트 분리 (이미 일부 진행됨)
components/inventory/
├── InventoryList.tsx       # 메인 컨테이너 (200줄 이하)
├── InventoryTable.tsx      # 테이블 뷰
├── InventoryGrid.tsx       # 그리드 뷰
├── InventoryToolbar.tsx    # 검색/필터 바
├── InventoryRow.tsx        # 개별 행 (React.memo)
├── hooks/
│   ├── useInventoryFilters.ts
│   ├── useInventorySelection.ts
│   ├── useInventoryKeyboard.ts
│   └── useColumnResize.ts
└── constants.ts
```

```typescript
// 2. 관련 상태 그룹화 with useReducer
type InventoryState = {
  filters: { search: string; category: string[]; supplier: string; stockStatus: string };
  sort: SortConfigItem[];
  selection: Set<string>;
  view: { mode: 'table' | 'grid'; page: number; perPage: number };
};

// 3. 행 컴포넌트 메모이제이션
const InventoryRow = React.memo(({ material, isSelected, onSelect, ... }) => {
  // ...
}, (prev, next) => prev.material.id === next.material.id && prev.isSelected === next.isSelected);
```

**우선순위: 높음** - 코드 복잡도가 유지보수에 심각한 영향

---

## 3. OrderManagement.tsx (발주 관리)

### 현재 상태 분석

| 항목 | 내용 |
|------|------|
| 파일 크기 | ~980줄 |
| 주요 기능 | 발주 목록 관리, 입고 처리, 입고 이력 수정/취소, 발주 수량 수정 |
| 차트 | Recharts PieChart (상태 분포) |

**핵심 기능:**
- 탭 기반 필터 (진행중/완료/취소/전체)
- 입고 이력 관리 모달
- 발주 수량 인라인 편집
- 영수증 출력 (`TransactionReceiptModal`)

### 문제점

1. **복잡한 상태 관리**
   - 15개 이상의 `useState`
   - 모달 상태가 분산됨 (`historyOrder`, `selectedReceiptTransaction`, `editingOrderId` 등)

2. **에러 처리 불일관**
   - 일부는 `alert()`, 일부는 `console.error`만 사용
   - 사용자 피드백 불충분

3. **차트 렌더링 이슈**
   - `isChartReady` 상태로 차트 크기 감지 (해킹적 접근)
   - RAF + setTimeout 조합이 복잡

4. **코드 중복**
   - Grid/Table 뷰에서 발주 카드 렌더링 로직 중복
   - 상태 배지 스타일 계산 중복

5. **비동기 처리**
   - `async/await`와 `.then()` 혼용
   - 에러 경계(Error Boundary) 미사용

### 개선안

```typescript
// 1. 모달 상태 통합
type ModalState =
  | { type: 'none' }
  | { type: 'history'; order: Transaction }
  | { type: 'receipt'; order: Transaction }
  | { type: 'edit'; orderId: string };

const [modal, setModal] = useState<ModalState>({ type: 'none' });

// 2. 에러 처리 통합
const showError = (message: string, error?: Error) => {
  console.error(message, error);
  toast.error(message); // react-hot-toast 또는 유사 라이브러리 사용
};

// 3. 발주 카드 컴포넌트 분리
const OrderCard = React.memo<{ order: Transaction; viewMode: 'grid' | 'table' }>(
  ({ order, viewMode }) => { ... }
);

// 4. 상태 배지 유틸리티
// utils/orderHelpers.ts
export const getStatusStyle = (status?: string) => {
  const styles = {
    COMPLETED: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: '완료' },
    PARTIAL: { bg: 'bg-orange-50', text: 'text-orange-700', label: '진행' },
    // ...
  };
  return styles[status] || styles.default;
};
```

**우선순위: 중간** - 기능은 정상이나 유지보수성 개선 필요

---

## 4. DocumentManagement.tsx (문서 관리)

### 현재 상태 분석

| 항목 | 내용 |
|------|------|
| 파일 크기 | ~700줄 |
| 주요 기능 | 성적서 보관함, AI 분석 (Gemini), Heat/Lot Number 추출, 일괄 등록 |
| 외부 연동 | Gemini API (`analyzeTestReport`) |

**핵심 기능:**
- PDF 성적서 업로드 및 관리
- AI 기반 Heat Number 자동 추출
- 검색 하이라이팅
- 미등록 내역 일괄 처리

### 문제점

1. **AI 분석 에러 처리**
   - 에러 메시지가 기술적 (사용자 친화적이지 않음)
   - 재시도 로직 없음

2. **파일 처리**
   - `urlToBase64` 함수가 컴포넌트 내부에 위치
   - CORS 에러 처리가 사용자에게 불명확

3. **상태 관리**
   - `expandedTxIds`, `selectedTxIds` 등 Set 기반 상태가 많음
   - 불변성 유지를 위한 복사가 반복됨

4. **검색 성능**
   - Heat Number 검색이 모든 항목을 순회
   - 대량 데이터 시 성능 저하 우려

5. **접근성**
   - 파일 업로드 버튼의 상태 표시 부족
   - 로딩 중 다른 작업 방지 미흡

### 개선안

```typescript
// 1. 파일 유틸리티 분리
// services/fileService.ts
export const urlToBase64 = async (url: string): Promise<string> => { ... };
export const validatePdfFile = (file: File): boolean => { ... };

// 2. AI 분석 재시도 로직
const analyzeWithRetry = async (tx: Transaction, maxRetries = 2) => {
  for (let i = 0; i <= maxRetries; i++) {
    try {
      return await analyzeTestReport(...);
    } catch (e) {
      if (i === maxRetries) throw e;
      await new Promise(r => setTimeout(r, 1000 * (i + 1)));
    }
  }
};

// 3. Set 상태 헬퍼 훅
const useSetState = <T>(initial: Set<T> = new Set()) => {
  const [set, setSet] = useState(initial);
  const toggle = useCallback((item: T) => {
    setSet(prev => {
      const next = new Set(prev);
      next.has(item) ? next.delete(item) : next.add(item);
      return next;
    });
  }, []);
  return { set, toggle, clear: () => setSet(new Set()), addAll: (items: T[]) => setSet(new Set(items)) };
};

// 4. 검색 성능 최적화 - Fuse.js 도입
import Fuse from 'fuse.js';
const fuse = new Fuse(transactions, {
  keys: ['metadata.heatNumbers'],
  threshold: 0.3,
});
```

**우선순위: 중간** - AI 기능의 안정성 개선 필요

---

## 5. CalendarView.tsx (캘린더 뷰)

### 현재 상태 분석

| 항목 | 내용 |
|------|------|
| 파일 크기 | ~205줄 (적절) |
| 주요 기능 | 월별 캘린더, 거래 일별 통계, 날짜 선택 필터링 |
| 복잡도 | 낮음 - 단순 프레젠테이션 컴포넌트 |

**핵심 기능:**
- 입고/출고/기타 거래 일별 집계
- 모바일/데스크톱 반응형 디자인
- 날짜 클릭으로 필터링

### 문제점

1. **다크모드 미지원**
   - 모든 스타일이 라이트 모드 기준
   - `dark:` 접두사 없음

2. **날짜 라이브러리 미사용**
   - 수동 달력 생성 로직
   - 국제화(i18n) 미지원

3. **접근성**
   - 날짜 셀에 적절한 `aria-label` 없음
   - 키보드 네비게이션 미지원

4. **애니메이션**
   - `animate-slide-up` 클래스 사용하지만 정의 확인 필요

### 개선안

```typescript
// 1. 다크모드 지원
className={`bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 ...`}

// 2. 날짜 라이브러리 도입 (선택적)
import { format, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { ko } from 'date-fns/locale';

const days = eachDayOfInterval({
  start: startOfMonth(currentDate),
  end: endOfMonth(currentDate)
});

// 3. 접근성 개선
<div
  role="gridcell"
  aria-label={`${year}년 ${month + 1}월 ${date.getDate()}일, 입고 ${stat?.inbound || 0}건, 출고 ${stat?.outbound || 0}건`}
  tabIndex={0}
  onKeyDown={(e) => e.key === 'Enter' && handleDateClick(date)}
>
```

**우선순위: 낮음** - 기본 기능은 양호, 다크모드 지원 필요

---

## 6. Mobile 페이지들

### 6.1 MobileApp.tsx (모바일 앱 컨테이너)

| 항목 | 내용 |
|------|------|
| 파일 크기 | ~128줄 |
| 역할 | 모바일 라우팅 및 데이터 공급 |

**현재 상태:** 깔끔한 구조, 데이터 훅 사용, 탭 기반 네비게이션

**문제점:**
- `useInventoryData` 전체 데이터를 로드 (모바일에서 과도할 수 있음)
- 코드 스플리팅 미적용

### 6.2 MobileHome.tsx (모바일 홈)

| 항목 | 내용 |
|------|------|
| 파일 크기 | ~299줄 |
| 역할 | 오늘 작업 현황, 알림, 최근 작업 |

**현재 상태:** 모바일 최적화 UI, 다크모드 지원, 터치 피드백

**문제점:**
- 날짜 비교 로직 중복
- PC 버전 안내 메시지가 하드코딩

### 6.3 MobileInventory.tsx (모바일 재고)

| 항목 | 내용 |
|------|------|
| 파일 크기 | ~473줄 |
| 역할 | 재고 목록 조회, 상세 모달 |

**현재 상태:** 필터/정렬 기능, 바텀시트 스타일 상세 모달

**문제점:**
- 데스크톱 `InventoryList`와 로직 중복 (getCategoryStyle 등)
- 가상화(Virtualization) 미적용 - 대량 데이터 시 성능 문제

### 6.4 MobileOrders.tsx (모바일 발주)

| 항목 | 내용 |
|------|------|
| 파일 크기 | ~397줄 |
| 역할 | 발주 현황 조회 |

**현재 상태:** 탭 필터, 진행률 표시, 상세 모달

**문제점:**
- 입고 처리 기능 없음 (PC 전용 안내만)
- 데스크톱 `OrderManagement`와 스타일 중복

### 모바일 통합 개선안

```
# 1. 공통 유틸리티 분리
utils/
├── categoryStyles.ts    # getCategoryStyle 통합
├── dateHelpers.ts       # 날짜 계산 통합
└── stockStatus.ts       # 재고 상태 계산 통합

# 2. 컴포넌트 공유
components/shared/
├── CategoryBadge.tsx
├── StockStatusIndicator.tsx
└── MaterialCard.tsx

# 3. 코드 스플리팅
const MobileInventory = React.lazy(() => import('./mobile/MobileInventory'));
const MobileOrders = React.lazy(() => import('./mobile/MobileOrders'));

# 4. 가상화 적용
import { FixedSizeList } from 'react-window';
```

**우선순위: 중간** - 코드 중복 제거 및 성능 최적화 필요

---

## 종합 개선 우선순위

| 순위 | 대상 | 이유 |
|------|------|------|
| 1 | InventoryList.tsx | 파일 크기 과대, 복잡도 높음, 유지보수 어려움 |
| 2 | 공통 유틸리티 분리 | 중복 코드 제거로 전체 코드 품질 향상 |
| 3 | OrderManagement.tsx | 모달 상태 관리 및 에러 처리 개선 |
| 4 | Mobile 페이지 통합 | 중복 제거 및 성능 최적화 |
| 5 | DocumentManagement.tsx | AI 기능 안정성 |
| 6 | CalendarView.tsx | 다크모드 지원 |
| 7 | Dashboard.tsx | 성능 최적화 |

---

## 공통 권장 사항

1. **TypeScript 강화**
   - `any` 타입 사용 지양
   - 공통 타입 정의 (`types/` 폴더 활용)

2. **테스트 추가**
   - 각 유틸리티 함수에 대한 단위 테스트
   - 주요 컴포넌트 통합 테스트

3. **에러 바운더리**
   - 각 페이지 레벨에 ErrorBoundary 적용
   - 사용자 친화적 에러 UI

4. **성능 모니터링**
   - React DevTools Profiler 활용
   - 불필요한 리렌더링 식별

5. **접근성 (a11y)**
   - `aria-*` 속성 추가
   - 키보드 네비게이션 일관성
   - 색상 대비 검증
