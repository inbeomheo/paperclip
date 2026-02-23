# PipeMaster v2.5 업그레이드 설계

**날짜:** 2026-02-19
**현재 버전:** v2.0.0
**목표 버전:** v2.5.0
**방향:** 보고서/분석 특화 + 실용 기능 (A+C 조합)

## 배경

- 회사 전체에서 사용하는 배관자재 재고관리 앱
- v2.0.0은 안정적이나 보고서/분석 기능이 부족
- 현장 실무에서 바로 체감되는 실용 기능도 필요

## 기능 범위 및 우선순위

| 우선순위 | 기능 | 설명 |
|---------|------|------|
| P1 | 보고서 센터 (새 탭) | 월별 재고 보고서, 발주/구매 분석, 비용 추이 분석 통합 |
| P1 | PDF 보고서 내보내기 | pdf-lib 활용, 회사명/로고/날짜 포함 전문 보고서 |
| P1 | 저재고 알림 | 자재별 안전재고 설정 → 미달 시 대시보드 경고 + 토스트 |
| P2 | 분석 대시보드 강화 | 재고 회전율, ABC 분석, 거래처별 통계 차트 추가 |
| P2 | 감사 추적 (Audit Trail) | 모든 CRUD 작업 로그 기록 (누가, 언제, 무엇을) |
| P2 | 바코드/QR 빠른 입출고 | 모바일 카메라 스캔 → 즉시 입출고 처리 |
| P3 | 자재 사진 갤러리 | 자재별 다중 사진 관리 |
| P3 | 엑셀 보고서 자동화 | 커스텀 기간 지정 + 자동 생성 |

## 아키텍처

### 새로운 파일 구조

```
src/
├── components/
│   ├── reports/                    # 보고서 센터
│   │   ├── ReportCenter.tsx        # 보고서 탭 메인
│   │   ├── InventoryReport.tsx     # 월별 재고 보고서
│   │   ├── PurchaseReport.tsx      # 발주/구매 분석
│   │   ├── CostReport.tsx          # 비용 추이 분석
│   │   ├── ReportFilters.tsx       # 기간/카테고리 필터
│   │   └── ReportExport.tsx        # PDF/Excel 내보내기 UI
│   ├── alerts/                     # 알림 시스템
│   │   ├── LowStockAlert.tsx       # 저재고 경고 배지/카드
│   │   └── AlertSettings.tsx       # 안전재고 설정 UI
│   ├── audit/                      # 감사 추적
│   │   └── AuditLog.tsx            # 변경 이력 뷰어
│   ├── scanner/                    # 바코드 스캐너
│   │   └── QuickScanTransaction.tsx
│   └── gallery/                    # 사진 갤러리
│       └── MaterialGallery.tsx
├── hooks/
│   ├── useReports.ts               # 보고서 데이터 집계
│   ├── useAlerts.ts                # 저재고 알림 로직
│   └── useAuditLog.ts             # 감사 추적 CRUD
├── services/
│   ├── reportService.ts            # PDF 생성 (pdf-lib)
│   └── excelReportService.ts       # 엑셀 보고서 생성
└── types/
    ├── report.ts                   # 보고서 타입
    └── audit.ts                    # 감사 로그 타입
```

### 데이터 흐름

보고서 데이터는 기존 데이터(materials, transactions, suppliers)에서 파생한다. 새 DB 테이블은 감사 로그(`audit_logs`)만 추가.

```
useInventoryData (기존)
    ├── useReports: materials + transactions → 기간별 집계
    ├── useAlerts: materials.currentStock < safetyStock → 경고
    └── useAuditLog: CRUD 작업 → 로그 기록/조회
```

### 핵심 설계 결정

1. 보고서 데이터는 기존 데이터에서 `useMemo`로 계산 (새 테이블 불필요)
2. `Material` 타입에 `safetyStock?: number` 필드 추가 (optional, 하위 호환)
3. 감사 로그는 localStorage `audit_log` + Supabase `audit_logs` 테이블
4. PDF는 클라이언트 사이드 생성 (pdf-lib, 서버 불필요)
5. 바코드 스캔은 `html5-qrcode` 라이브러리 활용

## 컴포넌트 상세

### 보고서 센터

- 서브탭 3개: 재고 현황 / 발주 분석 / 비용 추이
- 공통 필터 바: 기간, 카테고리, 거래처
- 차트: Recharts (Area/Bar/Pie)
- 테이블: TanStack Table (정렬/필터)

### 저재고 알림

- 대시보드에 저재고 경고 카드 (빨간 배지)
- 자재 모달에 안전재고 입력란 추가
- `useAlerts`: `materials.filter(m => m.currentStock < (m.safetyStock ?? 0))`

### 감사 추적

```typescript
interface AuditEntry {
  id: string;
  timestamp: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'RESTORE';
  entityType: 'material' | 'transaction' | 'supplier';
  entityId: string;
  entityName: string;
  changes: { field: string; from: string; to: string }[];
  user?: string;
}
```

### 바코드/QR 빠른 입출고

- 카메라 스캔 → 자재 매칭 → 입고/출고 선택 → 수량 입력 → 완료
- 데스크톱 웹캠도 지원
- 카메라 접근 거부 시 수동 입력 폴백

### PDF 보고서

- 템플릿: 표지 + 요약 + 차트 이미지 + 상세 테이블
- 차트 이미지: Recharts canvas → `toDataURL()` → PDF 삽입

## 에러 처리

- 보고서 빈 데이터: "데이터 없음" 메시지 + 빈 차트
- PDF 생성 실패: try-catch + 토스트 에러 메시지
- 카메라 접근 거부: 권한 안내 + 수동 입력 폴백
- 감사 로그 초과: 6개월 이전 자동 정리

## 테스트 전략

| 영역 | 방법 |
|------|------|
| 보고서 집계 로직 | Vitest (`useReports` 훅) |
| PDF 생성 | Vitest (pdf-lib 출력 바이트 검증) |
| 알림 로직 | Vitest (`useAlerts` 훅) |
| 감사 로그 | Vitest (CRUD 후 로그 확인) |
| 보고서 UI | Playwright E2E |
| QR 스캔 | 수동 테스트 (카메라 의존) |

## 기술 스택 변경

- **추가**: `html5-qrcode`
- **기존 활용**: `pdf-lib`, `recharts`, `@tanstack/react-table`, `exceljs`
- **새 Supabase 테이블**: `audit_logs` (선택적)
- **타입 변경**: `Material.safetyStock?: number`
