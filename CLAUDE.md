# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

배관자재 재고관리 웹 애플리케이션 (PipeMaster)
- React 19 + TypeScript + Vite
- Supabase (클라우드 동기화) + Firebase (이미지 스토리지) + Gemini API (AI 분석)
- 로컬 저장소(localStorage) 우선 모드, 클라우드는 선택적 연결

## 명령어

```bash
npm run dev      # 개발 서버 (포트 3000)
npm run build    # 프로덕션 빌드 (dist/)
npm run preview  # 빌드 미리보기
npm test         # Vitest 단위 테스트 (31개)
```

**테스트 실행:**
```bash
npm test                              # 전체 테스트
npm test -- --run                     # watch 모드 없이 1회 실행
npm test -- src/__tests__/hooks       # 특정 디렉토리만
```

**Playwright E2E 테스트** (수동 서버 실행 필요):
```bash
npm run dev &
npx playwright test                    # 전체 테스트
npx playwright test tests/app.spec.ts  # 단일 파일
```

## 아키텍처

### 데이터 흐름
```
index.tsx
    ↓ (ModalProvider 래핑)
App.tsx (전역 상태/라우팅)
    ↓
useInventoryData 훅 (materials, transactions, suppliers 상태 관리)
    ↓
services/supabase.ts (클라우드 모드) 또는 localStorage (로컬 모드)
```

### 핵심 파일
| 파일 | 역할 |
|------|------|
| `types.ts` | 모든 타입 정의 (`Material`, `Transaction`, `Supplier`, `TransactionType` enum) |
| `hooks/useInventoryData.ts` | 모든 CRUD 로직, 재고 계산, 백업, Undo 스택 |
| `contexts/ModalContext.tsx` | 전역 모달 상태 관리 |
| `services/supabase.ts` | Supabase 실시간 구독 및 DB 연동 |
| `services/firebase.ts` | Firebase Storage 이미지 업로드 |

### 모듈화된 컴포넌트

대형 컴포넌트는 하위 디렉토리로 분해됨:

```
components/
├── inventory/          # InventoryList 분해
│   ├── types.ts, constants.ts
│   ├── hooks/ (useInventoryFilters, useInventorySelection)
│   └── InventoryGrid, InventoryPagination, InventoryFloatingBar
├── import/             # ImportModal 분해
│   ├── types.ts, utils.ts
│   └── ImportDropZone
├── orders/             # OrderManagement 분해
│   ├── types.ts, utils.ts
│   └── OrderStatsDashboard, OrderHistoryModal
└── mobile/             # 모바일 전용 뷰 (/m 경로)
```

### 거래 타입
```typescript
TransactionType.ORDER    // 발주 (재고 -0, 대기+)
TransactionType.INBOUND  // 입고 (재고 +, 발주 완료처리 가능)
TransactionType.OUTBOUND // 출고 (재고 -)
TransactionType.TRANSFER // 이동 (위치 변경)
TransactionType.RETURN   // 반납 (재고 +)
```

### 번들 구조 (Code Splitting)

`vite.config.ts`에서 manualChunks로 분리됨:
- `vendor-react`: React, ReactDOM
- `vendor-supabase`: Supabase 클라이언트
- `vendor-charts`: Recharts, D3
- `vendor-excel`: ExcelJS
- `vendor-pdf`: pdf-lib
- `vendor-ui`: Lucide icons

## 규칙

### 개발 워크플로우
1. 변경 전 관련 파일 확인
2. 테스트 실행: `npm test`
3. 빌드 검증: `npm run build`

### 금지 사항
- 하드코딩된 API 키 (.env.local 사용)
- 사용자 확인 없이 데이터 삭제/마이그레이션
- 요청하지 않은 기능 추가 (과잉구현)

### 키보드 단축키 (데스크톱)
- `1-9`: 탭 전환
- `N`: 새 작업 등록
- `/`: 검색 포커스
- `?`: 단축키 도움말
- `ESC`: 모달 닫기
- 테이블: `↑↓` 이동, `Enter` 상세, `Space` 선택, `Ctrl+A` 전체선택

### 스타일
- Tailwind CSS (Apple-style 디자인 시스템)
- 다크모드: `dark:` 접두사 사용
- 모바일 최적화: 터치 영역 44px 이상

## 환경 변수

`.env.local`:
```
GEMINI_API_KEY=your_api_key_here
```

Supabase/Firebase 설정은 앱 내 설정 UI에서 동적 연결
