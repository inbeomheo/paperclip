# TASKS: 투입집계 - 디테일 태스크 목록 (v2)

## MVP 캡슐

1. **목표**: 건설현장 인력 투입을 공종별/업체별로 기록하고 자동 집계하는 PC 웹 앱
2. **페르소나**: 본사 관리자 (40-50대), 매일 아침 각 현장 투입현황 확인, PC 전용
3. **핵심 기능(FEAT-1)**: 일별 투입 기록 — 날짜/현장 선택 → 공종별 인원수 테이블 입력
4. **성공 지표(노스스타)**: 한 현장의 일일 투입을 30초 안에 입력 완료
5. **입력 지표**: 일평균 입력 건수, 엑셀 내보내기 사용 빈도
6. **비기능 요구**: 키보드만으로 전체 입력 가능 (Tab/Enter 셀 이동)
7. **Out-of-scope**: 로그인/인증, 모바일, 노무비/급여/보험, 출퇴근 시간, 실시간 알림
8. **Top 리스크**: 엑셀 대비 입력 속도가 느리면 채택 실패
9. **완화/실험**: 전일 복사 + 키보드 네비게이션으로 엑셀 수준 입력 속도 달성
10. **다음 단계**: Phase 0 프로젝트 셋업 시작

---

## 마일스톤 개요

| 마일스톤 | Phase | 태스크 수 | 설명 |
|----------|-------|----------|------|
| M0 | Phase 0 | 10개 | 프로젝트 셋업 + DB + 레이아웃 + 테스트 환경 |
| M1 | Phase 1 | 11개 | FEAT-0 기초 데이터 API + UI |
| M2 | Phase 2 | 8개 | FEAT-1 일별 투입 기록 (MVP 핵심) |
| M3 | Phase 3 | 7개 | FEAT-2 집계 대시보드 + 차트 |
| M4 | Phase 4 | 4개 | FEAT-3 엑셀 내보내기 |
| M5 | Phase 5 | 2개 | E2E 테스트 + 최종 검증 |
| **합계** | | **42개** | |

---

## M0: 프로젝트 셋업 (Phase 0)

---

### [] Phase 0, T0.1: Next.js 프로젝트 생성

**담당**: frontend-specialist

**실행 명령어**:
```bash
cd "E:/자동화 프로젝트/260220_건설현장 투입집계하는 앱"
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*" --use-npm
```

**작업 내용**:
- create-next-app 실행 (위 옵션으로)
- `tsconfig.json`에서 `strict: true` 확인
- `next.config.mjs`에서 불필요한 설정 제거
- `app/globals.css`에서 기본 Tailwind 지시문만 유지
- `app/page.tsx` 기본 내용을 빈 페이지로 교체
- `.gitignore`에 `prisma/dev.db` 추가

**산출물**:
```
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── public/
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.mjs
├── postcss.config.mjs
└── .gitignore
```

**완료 조건**:
- [ ] `npm run dev` → localhost:3000 접속 가능
- [ ] `npx tsc --noEmit` → 에러 0건

---

### [] Phase 0, T0.2: shadcn/ui 초기화 + 필수 컴포넌트 설치

**담당**: frontend-specialist

**실행 명령어**:
```bash
npx shadcn@latest init -d
npx shadcn@latest add button card input table dialog select badge separator dropdown-menu label textarea tabs toast popover calendar command scroll-area
```

**작업 내용**:
- shadcn/ui 초기화 (New York 스타일, Zinc 색상)
- 위 16개 컴포넌트 설치
- `lib/utils.ts` 생성 확인 (cn 유틸리티)
- `components/ui/` 디렉토리에 컴포넌트 파일 확인

**산출물**:
```
├── components/ui/
│   ├── button.tsx
│   ├── card.tsx
│   ├── input.tsx
│   ├── table.tsx
│   ├── dialog.tsx
│   ├── select.tsx
│   ├── badge.tsx
│   ├── ... (16개)
│   └── toast.tsx
├── lib/utils.ts
└── components.json
```

**완료 조건**:
- [ ] `components/ui/` 에 16개 파일 존재
- [ ] `import { Button } from '@/components/ui/button'` 정상 작동
- [ ] `npm run build` 성공

---

### [] Phase 0, T0.3: Prisma + SQLite 설치 및 설정

**담당**: database-specialist

**실행 명령어**:
```bash
npm install prisma --save-dev
npm install @prisma/client
npx prisma init --datasource-provider sqlite
```

**작업 내용**:
- Prisma CLI + Client 설치
- `prisma/schema.prisma` 생성 확인
- datasource를 SQLite로 설정
- `.env` 파일에 `DATABASE_URL="file:./dev.db"` 확인

**산출물**:
```
├── prisma/
│   └── schema.prisma    # generator + datasource만 있는 초기 상태
├── .env                 # DATABASE_URL="file:./dev.db"
└── package.json         # prisma, @prisma/client 추가됨
```

**`prisma/schema.prisma` 초기 내용**:
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}
```

**완료 조건**:
- [ ] `npx prisma --version` 정상 출력
- [ ] `.env`에 DATABASE_URL 설정됨

---

### [] Phase 0, T0.4: DB 스키마 작성 (6개 모델)

**담당**: database-specialist

**작업 내용**:
`prisma/schema.prisma`에 6개 모델 추가:

```prisma
model Site {
  id        String   @id @default(cuid())
  name      String
  location  String?
  startDate DateTime?
  endDate   DateTime?
  memo      String?
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  siteCompanies SiteCompany[]
  deployments   Deployment[]
}

model Company {
  id        String   @id @default(cuid())
  name      String
  contact   String?
  rep       String?
  memo      String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  siteCompanies SiteCompany[]
  deployments   Deployment[]
}

model TradeType {
  id        String   @id @default(cuid())
  name      String   @unique
  sortOrder Int      @default(0)
  createdAt DateTime @default(now())

  siteCompanies SiteCompany[]
  deployments   Deployment[]
}

model WorkerType {
  id        String   @id @default(cuid())
  name      String   @unique
  sortOrder Int      @default(0)
  createdAt DateTime @default(now())

  deployments Deployment[]
}

model SiteCompany {
  id          String    @id @default(cuid())
  site        Site      @relation(fields: [siteId], references: [id], onDelete: Cascade)
  siteId      String
  company     Company   @relation(fields: [companyId], references: [id], onDelete: Cascade)
  companyId   String
  tradeType   TradeType @relation(fields: [tradeTypeId], references: [id])
  tradeTypeId String

  @@unique([siteId, companyId, tradeTypeId])
}

model Deployment {
  id           String     @id @default(cuid())
  date         DateTime
  site         Site       @relation(fields: [siteId], references: [id], onDelete: Cascade)
  siteId       String
  company      Company    @relation(fields: [companyId], references: [id])
  companyId    String
  tradeType    TradeType  @relation(fields: [tradeTypeId], references: [id])
  tradeTypeId  String
  workerType   WorkerType @relation(fields: [workerTypeId], references: [id])
  workerTypeId String
  headcount    Int
  memo         String?
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt

  @@unique([date, siteId, companyId, tradeTypeId, workerTypeId])
  @@index([date])
  @@index([siteId, date])
}
```

**실행 명령어**:
```bash
npx prisma migrate dev --name init
npx prisma generate
```

**산출물**:
- `prisma/schema.prisma` (6개 모델 포함)
- `prisma/migrations/YYYYMMDD_init/migration.sql`
- `prisma/dev.db` (SQLite 파일)

**완료 조건**:
- [ ] 마이그레이션 성공
- [ ] `npx prisma studio` → 6개 테이블 보임
- [ ] `npx prisma generate` 성공

---

### [] Phase 0, T0.5: Prisma Client 싱글톤

**담당**: database-specialist

**작업 내용**:
`lib/prisma.ts` 생성 (개발 환경에서 핫리로드 시 커넥션 누수 방지):

```typescript
// lib/prisma.ts
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

**산출물**:
- `lib/prisma.ts`

**완료 조건**:
- [ ] `import { prisma } from '@/lib/prisma'` 정상 작동
- [ ] `npx tsc --noEmit` 에러 없음

---

### [] Phase 0, T0.6: 시드 데이터 스크립트

**담당**: database-specialist

**작업 내용**:
1. `prisma/seed.ts` 작성
2. tsx(TypeScript 실행기) 설치
3. `package.json`에 prisma.seed 설정

**실행 명령어**:
```bash
npm install -D tsx
```

**`package.json` 추가**:
```json
{
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
```

**`prisma/seed.ts` 내용**:
```typescript
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

const tradeTypes = [
  '토공', '철근', '형틀(거푸집)', '콘크리트', '철골', '조적', '미장', '방수',
  '타일', '도장', '창호(유리)', '지붕', '금속', '배관(설비)', '전기', '통신',
  '소방', '승강기', '조경', '포장', '가시설', '토목', '기타',
]

const workerTypes = [
  '보통인부', '특별인부', '기능공', '기술자', '현장대리인', '안전관리자', '기타',
]

async function main() {
  for (let i = 0; i < tradeTypes.length; i++) {
    await prisma.tradeType.upsert({
      where: { name: tradeTypes[i] },
      update: { sortOrder: i },
      create: { name: tradeTypes[i], sortOrder: i },
    })
  }

  for (let i = 0; i < workerTypes.length; i++) {
    await prisma.workerType.upsert({
      where: { name: workerTypes[i] },
      update: { sortOrder: i },
      create: { name: workerTypes[i], sortOrder: i },
    })
  }

  console.log('시드 완료: TradeType', tradeTypes.length, '건, WorkerType', workerTypes.length, '건')
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => { console.error(e); prisma.$disconnect(); process.exit(1) })
```

**실행 명령어**:
```bash
npx prisma db seed
```

**완료 조건**:
- [ ] TradeType 23건 삽입됨
- [ ] WorkerType 7건 삽입됨
- [ ] 중복 실행 시 에러 없음 (upsert)

---

### [] Phase 0, T0.7: 공통 타입 정의

**담당**: frontend-specialist

**작업 내용**:
API 요청/응답에 사용할 공통 타입을 정의한다. Prisma가 생성하는 타입과 별도로 API 계약용 타입.

**`types/index.ts`**:
```typescript
// ===== 기본 엔티티 =====
export interface SiteResponse {
  id: string
  name: string
  location: string | null
  startDate: string | null  // ISO string
  endDate: string | null
  memo: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface SiteCreateInput {
  name: string
  location?: string
  startDate?: string
  endDate?: string
  memo?: string
}

export interface CompanyResponse {
  id: string
  name: string
  contact: string | null
  rep: string | null
  memo: string | null
  createdAt: string
  updatedAt: string
}

export interface CompanyCreateInput {
  name: string
  contact?: string
  rep?: string
  memo?: string
}

export interface TradeTypeResponse {
  id: string
  name: string
  sortOrder: number
}

export interface WorkerTypeResponse {
  id: string
  name: string
  sortOrder: number
}

export interface SiteCompanyResponse {
  id: string
  siteId: string
  companyId: string
  tradeTypeId: string
  company: CompanyResponse
  tradeType: TradeTypeResponse
}

export interface SiteCompanyCreateInput {
  siteId: string
  companyId: string
  tradeTypeId: string
}

// ===== 투입 기록 =====
export interface DeploymentResponse {
  id: string
  date: string
  siteId: string
  companyId: string
  tradeTypeId: string
  workerTypeId: string
  headcount: number
  memo: string | null
  company: CompanyResponse
  tradeType: TradeTypeResponse
  workerType: WorkerTypeResponse
}

export interface DeploymentCreateInput {
  date: string          // YYYY-MM-DD
  siteId: string
  companyId: string
  tradeTypeId: string
  workerTypeId: string
  headcount: number     // >= 1 양의 정수
  memo?: string
}

export interface DeploymentBulkInput {
  date: string
  siteId: string
  items: {
    companyId: string
    tradeTypeId: string
    workerTypeId: string
    headcount: number
    memo?: string
  }[]
}

export interface CopyPreviousInput {
  date: string        // 복사 대상 날짜
  siteId: string
  sourceDate: string  // 복사 원본 날짜
}

// ===== 집계 =====
export interface DailySiteStats {
  siteId: string
  siteName: string
  totalHeadcount: number
  byTradeType: { tradeTypeId: string; name: string; headcount: number }[]
  byCompany: { companyId: string; name: string; headcount: number }[]
}

export interface DailyStatsResponse {
  date: string
  sites: DailySiteStats[]
  grandTotal: number
}

export interface SiteStatsResponse {
  siteId: string
  siteName: string
  from: string
  to: string
  totalManDays: number
  dailyData: {
    date: string
    totalHeadcount: number
    byTradeType: { tradeTypeId: string; name: string; headcount: number }[]
    byCompany: { companyId: string; name: string; headcount: number }[]
  }[]
}

export interface MonthlyStatsResponse {
  year: number
  month: number
  totalManDays: number
  bySite: { siteId: string; siteName: string; totalHeadcount: number }[]
  byTradeType: { tradeTypeId: string; name: string; totalHeadcount: number }[]
  dailyTrend: { date: string; totalHeadcount: number }[]
}

// ===== 공통 =====
export interface ApiError {
  error: string
  message: string
}
```

**산출물**:
- `types/index.ts`

**완료 조건**:
- [ ] `npx tsc --noEmit` 에러 없음
- [ ] 모든 API 요청/응답 타입 정의됨

---

### [] Phase 0, T0.8: 사이드바 레이아웃

**담당**: frontend-specialist

**작업 내용**:
좌측 고정 사이드바 + 우측 메인 콘텐츠 영역 레이아웃 구성.

**파일 구조**:
```
components/layout/
├── sidebar.tsx          # 사이드바 컴포넌트
└── main-layout.tsx      # 사이드바 + 메인 래퍼
```

**사이드바 메뉴 항목**:
```typescript
const menuItems = [
  { icon: LayoutDashboard, label: '대시보드', href: '/' },
  { icon: ClipboardList, label: '투입기록', href: '/deploy' },
  { icon: Building2, label: '현장관리', href: '/sites' },
  { icon: Users, label: '업체관리', href: '/companies' },
  { icon: BarChart3, label: '보고서', href: '/reports' },
  { icon: Settings, label: '설정', href: '/settings' },
]
```

**필요 패키지**:
```bash
npm install lucide-react
```

**`app/layout.tsx` 구조**:
```tsx
<html lang="ko">
  <body>
    <MainLayout>{children}</MainLayout>
    <Toaster />
  </body>
</html>
```

**UI 스펙**:
- 사이드바 너비: `w-60` (240px)
- 사이드바 배경: `bg-zinc-900` 텍스트: `text-zinc-100`
- 활성 메뉴: `bg-zinc-800` + 좌측 보더 `border-l-2 border-blue-500`
- 메인 영역: `ml-60 p-6 bg-zinc-50 min-h-screen`
- 앱 이름: 사이드바 상단에 "투입집계" 텍스트

**산출물**:
- `components/layout/sidebar.tsx`
- `components/layout/main-layout.tsx`
- `app/layout.tsx` (수정)

**완료 조건**:
- [ ] 사이드바 6개 메뉴 표시됨
- [ ] 현재 경로에 맞는 메뉴 하이라이트
- [ ] 메뉴 클릭 시 해당 라우트 이동
- [ ] lucide-react 아이콘 표시

---

### [] Phase 0, T0.9: 빈 라우트 페이지 생성

**담당**: frontend-specialist

**작업 내용**:
각 라우트에 제목과 간단한 설명만 있는 빈 페이지 생성.

**파일 목록**:
```
app/
├── page.tsx                    # 대시보드 "대시보드 - 전체 현장 투입 현황"
├── deploy/
│   └── page.tsx                # "투입기록 - 일별 투입 입력"
├── sites/
│   └── page.tsx                # "현장관리 - 현장 목록"
├── companies/
│   └── page.tsx                # "업체관리 - 업체 목록"
├── reports/
│   ├── page.tsx                # "보고서 - 집계 및 내보내기"
│   ├── daily/
│   │   └── page.tsx            # "일별 집계"
│   ├── monthly/
│   │   └── page.tsx            # "월별 집계"
│   └── site/
│       └── [id]/
│           └── page.tsx        # "현장별 상세 집계"
└── settings/
    └── page.tsx                # "설정 - 공종/직종 관리"
```

**각 페이지 템플릿**:
```tsx
export default function XxxPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">페이지 제목</h1>
      <p className="text-zinc-500">준비 중입니다.</p>
    </div>
  )
}
```

**완료 조건**:
- [ ] 11개 라우트 모두 접근 가능
- [ ] 사이드바에서 클릭 시 이동됨
- [ ] `npm run build` 성공

---

### [] Phase 0, T0.10: Vitest + React Testing Library 설정

**담당**: test-specialist

**실행 명령어**:
```bash
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

**`vitest.config.ts`**:
```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./lib/test-setup.ts'],
    globals: true,
    css: false,
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
})
```

**`lib/test-setup.ts`**:
```typescript
import '@testing-library/jest-dom'
import { vi } from 'vitest'

// Prisma Client mock
vi.mock('@/lib/prisma', () => ({
  prisma: {
    site: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    company: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    tradeType: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(), upsert: vi.fn() },
    workerType: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(), upsert: vi.fn() },
    siteCompany: { findMany: vi.fn(), create: vi.fn(), delete: vi.fn() },
    deployment: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(), upsert: vi.fn(), createMany: vi.fn(), aggregate: vi.fn(), groupBy: vi.fn() },
    $transaction: vi.fn((fn) => fn(prisma)),
  },
}))

// Next.js navigation mock
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}))
```

**`__tests__/smoke.test.ts`**:
```typescript
import { describe, it, expect } from 'vitest'

describe('Smoke Test', () => {
  it('1 + 1 = 2', () => {
    expect(1 + 1).toBe(2)
  })
})
```

**`package.json` scripts 추가**:
```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

**산출물**:
- `vitest.config.ts`
- `lib/test-setup.ts`
- `__tests__/smoke.test.ts`

**완료 조건**:
- [ ] `npm test` → 1 test passed
- [ ] Prisma mock이 설정됨
- [ ] Next.js navigation mock이 설정됨

---

## M1: FEAT-0 기초 데이터 관리 (Phase 1)

---

### [] Phase 1, T1.1: 현장 목록/생성 API (GET/POST /api/sites) RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/sites/__tests__/route.test.ts`

**테스트 케이스**:
```typescript
describe('GET /api/sites', () => {
  it('활성 현장 목록만 반환 (isActive=true)', async () => {
    // prisma.site.findMany({ where: { isActive: true }, orderBy: { createdAt: 'desc' } })
    // → 200, SiteResponse[]
  })
  it('현장이 없으면 빈 배열', async () => {
    // → 200, []
  })
})

describe('POST /api/sites', () => {
  it('유효한 데이터로 현장 생성 → 201', async () => {
    // body: { name: '강남 아파트', location: '서울 강남구' }
    // → 201, SiteResponse
  })
  it('name 누락 시 → 400', async () => {
    // body: { location: '서울' }
    // → 400, { error: 'name은 필수입니다' }
  })
  it('name 빈 문자열 → 400', async () => {
    // body: { name: '' }
    // → 400
  })
})
```

**구현 파일**: `app/api/sites/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const sites = await prisma.site.findMany({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(sites)
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  if (!body.name?.trim()) {
    return NextResponse.json({ error: 'name은 필수입니다' }, { status: 400 })
  }
  const site = await prisma.site.create({ data: { ...body, name: body.name.trim() } })
  return NextResponse.json(site, { status: 201 })
}
```

**완료 조건**:
- [ ] RED: 테스트 3개 실패 확인
- [ ] GREEN: 테스트 3개 통과
- [ ] 테스트 명령어: `npx vitest run app/api/sites/__tests__/route.test.ts`

---

### [] Phase 1, T1.2: 현장 상세/수정/삭제 API (GET/PUT/DELETE /api/sites/[id]) RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/sites/[id]/__tests__/route.test.ts`

**테스트 케이스**:
```typescript
describe('GET /api/sites/[id]', () => {
  it('존재하는 현장 반환 (siteCompanies 포함)', async () => {
    // include: { siteCompanies: { include: { company: true, tradeType: true } } }
    // → 200, SiteResponse + siteCompanies
  })
  it('없는 ID → 404', async () => {
    // → 404, { error: '현장을 찾을 수 없습니다' }
  })
})

describe('PUT /api/sites/[id]', () => {
  it('현장명 수정 → 200', async () => {
    // body: { name: '수정된 현장' }
    // → 200, SiteResponse (수정된)
  })
  it('없는 ID → 404', () => {})
})

describe('DELETE /api/sites/[id]', () => {
  it('soft delete (isActive=false) → 200', async () => {
    // prisma.site.update({ where: { id }, data: { isActive: false } })
    // → 200, { message: '현장이 비활성화되었습니다' }
  })
})
```

**구현 파일**: `app/api/sites/[id]/route.ts`

**완료 조건**:
- [ ] RED: 테스트 4개 실패
- [ ] GREEN: 테스트 4개 통과

---

### [] Phase 1, T1.3: 업체 목록/생성 API (GET/POST /api/companies) RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/companies/__tests__/route.test.ts`

**테스트 케이스**: T1.1과 동일 패턴
- GET: 전체 목록 반환, 빈 배열
- POST: 유효한 데이터 생성 (name, rep, contact, memo), name 누락 시 400

**구현 파일**: `app/api/companies/route.ts`

**완료 조건**:
- [ ] RED → GREEN 완료

---

### [] Phase 1, T1.4: 업체 상세/수정/삭제 API (GET/PUT/DELETE /api/companies/[id]) RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/companies/[id]/__tests__/route.test.ts`

**테스트 케이스**: T1.2와 동일 패턴 (hard delete — 업체는 물리 삭제)
- GET: 존재하는 업체, 없는 ID
- PUT: 수정, 없는 ID
- DELETE: 삭제 성공, 참조 중이면 에러 (SiteCompany 또는 Deployment에서 사용 중)

**구현 파일**: `app/api/companies/[id]/route.ts`

**완료 조건**:
- [ ] RED → GREEN 완료
- [ ] 참조 중인 업체 삭제 시 400 반환

---

### [] Phase 1, T1.5: 현장-업체-공종 매핑 API RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/site-companies/__tests__/route.test.ts`

**테스트 케이스**:
```typescript
describe('GET /api/site-companies?siteId={id}', () => {
  it('특정 현장의 매핑 목록 반환', async () => {
    // include: { company: true, tradeType: true }
    // → 200, SiteCompanyResponse[]
  })
  it('siteId 누락 → 400', () => {})
})

describe('POST /api/site-companies', () => {
  it('매핑 생성 → 201', async () => {
    // body: { siteId, companyId, tradeTypeId }
  })
  it('중복 매핑 → 409', async () => {
    // 같은 siteId+companyId+tradeTypeId → 409 Conflict
  })
})

describe('DELETE /api/site-companies/[id]', () => {
  it('매핑 삭제 → 200', () => {})
})
```

**구현 파일**: `app/api/site-companies/route.ts`, `app/api/site-companies/[id]/route.ts`

**완료 조건**:
- [ ] RED → GREEN 완료
- [ ] 중복 매핑 시 409 반환

---

### [] Phase 1, T1.6: 공종(TradeType) CRUD API RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/trade-types/__tests__/route.test.ts`

**테스트 케이스**:
- GET → 전체 목록 (sortOrder 순)
- POST → 공종 추가 (name unique 검증, 중복 시 409)
- PUT /api/trade-types/[id] → 이름/순서 수정
- DELETE /api/trade-types/[id] → 삭제 (SiteCompany 또는 Deployment에서 참조 중이면 400)

**구현 파일**: `app/api/trade-types/route.ts`, `app/api/trade-types/[id]/route.ts`

**완료 조건**:
- [ ] RED → GREEN 완료

---

### [] Phase 1, T1.7: 직종(WorkerType) CRUD API RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/worker-types/__tests__/route.test.ts`

**테스트 케이스**: T1.6과 동일 패턴

**구현 파일**: `app/api/worker-types/route.ts`, `app/api/worker-types/[id]/route.ts`

**완료 조건**:
- [ ] RED → GREEN 완료

---

### [] Phase 1, T1.8: 현장 관리 UI 페이지 RED→GREEN

**담당**: frontend-specialist

**의존성**: T1.1, T1.2 (Site API) — Mock으로 독립 가능

**테스트 파일**: `__tests__/pages/sites.test.tsx`

**UI 스펙**:
- **목록**: shadcn Table 사용. 열: 현장명, 위치, 공사기간, 상태(활성/비활성), 액션(수정/삭제)
- **추가**: 우측 상단 "현장 추가" 버튼 → Dialog 열림
- **수정**: 행의 "수정" 버튼 → Dialog (기존 데이터 프리필)
- **삭제**: "삭제" 버튼 → 확인 Dialog → soft delete
- **Form 필드**: 현장명(필수), 위치, 시작일(DatePicker), 종료일(DatePicker), 메모

**컴포넌트 구조**:
```
app/sites/page.tsx              # 페이지 (데이터 fetch + 상태)
components/sites/
├── site-table.tsx              # 현장 목록 테이블
├── site-form-dialog.tsx        # 추가/수정 다이얼로그
└── site-delete-dialog.tsx      # 삭제 확인 다이얼로그
```

**테스트 케이스**:
- 현장 목록이 테이블에 렌더링됨
- "현장 추가" 버튼 클릭 → 폼 다이얼로그 열림
- 폼 제출 → API 호출됨 (fetch mock)
- "삭제" 클릭 → 확인 다이얼로그 → API 호출

**완료 조건**:
- [ ] RED → GREEN 완료
- [ ] CRUD 전체 플로우 동작
- [ ] 삭제 시 확인 다이얼로그 표시

---

### [] Phase 1, T1.9: 업체 관리 UI 페이지 RED→GREEN

**담당**: frontend-specialist

**의존성**: T1.3, T1.4 (Company API) — Mock으로 독립 가능

**테스트 파일**: `__tests__/pages/companies.test.tsx`

**UI 스펙**: T1.8과 동일 패턴
- 열: 업체명, 대표자, 연락처, 액션(수정/삭제)
- Form 필드: 업체명(필수), 대표자, 연락처, 메모

**컴포넌트 구조**:
```
app/companies/page.tsx
components/companies/
├── company-table.tsx
├── company-form-dialog.tsx
└── company-delete-dialog.tsx
```

**완료 조건**:
- [ ] RED → GREEN 완료

---

### [] Phase 1, T1.10: 설정(공종/직종) UI 페이지 RED→GREEN

**담당**: frontend-specialist

**의존성**: T1.6, T1.7 — Mock으로 독립 가능

**테스트 파일**: `__tests__/pages/settings.test.tsx`

**UI 스펙**:
- Tabs 컴포넌트로 "공종 관리" | "직종 관리" 탭 분리
- 각 탭: 목록 + 인라인 추가 (Input + "추가" 버튼)
- 각 항목: 이름 + 순서(드래그 또는 위/아래 버튼) + 삭제 버튼
- 삭제 시 참조 중이면 "사용 중인 공종은 삭제할 수 없습니다" 토스트

**컴포넌트 구조**:
```
app/settings/page.tsx
components/settings/
├── trade-type-list.tsx         # 공종 목록 + 인라인 CRUD
└── worker-type-list.tsx        # 직종 목록 + 인라인 CRUD
```

**완료 조건**:
- [ ] RED → GREEN 완료
- [ ] 공종/직종 추가/삭제 동작
- [ ] 참조 중 삭제 시 에러 토스트

---

### [] Phase 1, T1.11: 현장 상세 - 업체 매핑 UI RED→GREEN

**담당**: frontend-specialist

**의존성**: T1.5 (SiteCompany API) — Mock으로 독립 가능

**테스트 파일**: `__tests__/pages/site-detail.test.tsx`

**UI 스펙**:
- `/sites` 페이지에서 현장명 클릭 → 현장 상세 영역 표시 (또는 `/sites/[id]` 페이지)
- 상세 영역: 현장 정보 + 참여 업체/공종 매핑 목록
- "업체 추가" 버튼 → Dialog (업체 Select + 공종 Select)
- 매핑 삭제 버튼 → 확인 후 삭제

**컴포넌트 구조**:
```
app/sites/[id]/page.tsx
components/sites/
├── site-detail.tsx             # 현장 상세 정보
├── site-company-list.tsx       # 참여 업체 목록
└── site-company-add-dialog.tsx # 업체 매핑 추가 다이얼로그
```

**완료 조건**:
- [ ] RED → GREEN 완료
- [ ] 현장에 업체+공종 매핑 추가/삭제 동작
- [ ] 중복 매핑 시 에러 표시

---

## M2: FEAT-1 일별 투입 기록 (Phase 2, MVP 핵심)

---

### [] Phase 2, T2.1: 투입 기록 조회/생성 API (GET/POST /api/deployments) RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/deployments/__tests__/route.test.ts`

**테스트 케이스**:
```typescript
describe('GET /api/deployments', () => {
  it('date + siteId로 해당 일자/현장의 투입 목록 반환', async () => {
    // ?date=2026-02-20&siteId=xxx
    // include: { company: true, tradeType: true, workerType: true }
    // → 200, DeploymentResponse[]
  })
  it('date 또는 siteId 누락 → 400', () => {})
  it('데이터 없으면 빈 배열', () => {})
})

describe('POST /api/deployments', () => {
  it('유효한 데이터로 생성 → 201', () => {})
  it('headcount < 1 → 400', () => {})
  it('headcount 소수 → 400', () => {})
  it('중복 키(date+site+company+trade+worker) → upsert', () => {})
})
```

**구현 파일**: `app/api/deployments/route.ts`

**완료 조건**:
- [ ] RED → GREEN 완료

---

### [] Phase 2, T2.2: 투입 기록 수정/삭제 API (PUT/DELETE /api/deployments/[id]) RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/deployments/[id]/__tests__/route.test.ts`

**테스트 케이스**:
- PUT: headcount 수정, memo 수정, 없는 ID → 404
- DELETE: 삭제 성공, 없는 ID → 404

**구현 파일**: `app/api/deployments/[id]/route.ts`

**완료 조건**:
- [ ] RED → GREEN 완료

---

### [] Phase 2, T2.3: 투입 일괄 저장 API (POST /api/deployments/bulk) RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/deployments/bulk/__tests__/route.test.ts`

**테스트 케이스**:
```typescript
describe('POST /api/deployments/bulk', () => {
  it('여러 건 upsert 성공 → 200', async () => {
    // body: DeploymentBulkInput
    // prisma.$transaction으로 각 항목 upsert
    // → 200, { saved: 5, skipped: 0 }
  })
  it('headcount=0인 항목은 건너뜀(또는 삭제)', async () => {
    // headcount=0 → 기존 레코드 있으면 삭제, 없으면 skip
    // → 200, { saved: 3, deleted: 1, skipped: 1 }
  })
  it('items 빈 배열 → 400', () => {})
})
```

**구현 핵심 로직**:
```typescript
// $transaction 내에서:
for (const item of items) {
  if (item.headcount === 0) {
    // 기존 레코드 있으면 삭제
    await prisma.deployment.deleteMany({ where: { date, siteId, companyId: item.companyId, ... } })
  } else {
    await prisma.deployment.upsert({
      where: { date_siteId_companyId_tradeTypeId_workerTypeId: { date, siteId, ...item } },
      update: { headcount: item.headcount, memo: item.memo },
      create: { date, siteId, ...item },
    })
  }
}
```

**완료 조건**:
- [ ] RED → GREEN 완료
- [ ] headcount=0 처리 (삭제 또는 스킵)

---

### [] Phase 2, T2.4: 전일 데이터 복사 API (POST /api/deployments/copy-previous) RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/deployments/copy-previous/__tests__/route.test.ts`

**테스트 케이스**:
```typescript
describe('POST /api/deployments/copy-previous', () => {
  it('sourceDate의 데이터를 targetDate로 복사 → 200', async () => {
    // body: { date: '2026-02-21', siteId: 'xxx', sourceDate: '2026-02-20' }
    // → sourceDate의 deployment 조회 → 새 날짜로 createMany
    // → 200, { copied: 5 }
  })
  it('sourceDate에 데이터 없음 → 200, { copied: 0 }', () => {})
  it('targetDate에 이미 데이터 있으면 → 409 또는 덮어쓰기 확인', () => {})
})
```

**구현 파일**: `app/api/deployments/copy-previous/route.ts`

**완료 조건**:
- [ ] RED → GREEN 완료

---

### [] Phase 2, T2.5: 투입 기록 페이지 프레임 (날짜/현장 선택) RED→GREEN

**담당**: frontend-specialist

**테스트 파일**: `__tests__/pages/deploy.test.tsx`

**UI 스펙**:
```
┌─────────────────────────────────────────┐
│ 투입기록                                  │
│                                          │
│  ◀ 2026-02-20 ▶  [달력아이콘]   현장: [▾ 강남 아파트]  │
│                                          │
│  [전일 복사]  [저장]                       │
│                                          │
│  (여기에 T2.6의 투입 테이블이 들어감)       │
│                                          │
│  총 투입: 45명                            │
└─────────────────────────────────────────┘
```

**컴포넌트**:
- `components/deploy/date-navigator.tsx`: ◀ 날짜 ▶ + 달력 아이콘(Popover+Calendar)
- `components/deploy/site-selector.tsx`: shadcn Select로 활성 현장 목록

**완료 조건**:
- [ ] RED → GREEN 완료
- [ ] ◀▶ 버튼으로 날짜 변경
- [ ] 현장 드롭다운 동작

---

### [] Phase 2, T2.6: 투입 테이블 컴포넌트 (핵심) RED→GREEN

**담당**: frontend-specialist

**테스트 파일**: `__tests__/components/deploy-table.test.tsx`

**UI 스펙 (핵심!)**:
```
┌────────────┬──────────┬────────┬────────┬────────┬───────┬──────┐
│ 공종       │ 업체     │ 보통인부│ 특별인부│ 기능공  │ 기술자 │ 소계  │
├────────────┼──────────┼────────┼────────┼────────┼───────┼──────┤
│ 철근       │ 대한철근 │  [5]   │  [0]   │  [2]   │  [1]  │  8   │
│ 형틀       │ 한국형틀 │  [3]   │  [0]   │  [1]   │  [0]  │  4   │
│ 전기       │ 삼성전기 │  [0]   │  [0]   │  [4]   │  [2]  │  6   │
├────────────┼──────────┼────────┼────────┼────────┼───────┼──────┤
│ 합계       │          │  8     │  0     │  7     │  3    │ 18   │
└────────────┴──────────┴────────┴────────┴────────┴───────┴──────┘
```

- 행: 해당 현장에 매핑된 (공종+업체) 조합 (SiteCompany 기반)
- 열: 직종별 인원수 입력 셀 + 소계
- 셀: `<input type="number" min="0" step="1">` 스타일 (shadcn Input)
- 합계 행: 각 열의 합계 자동 계산

**상태 관리**: `hooks/use-deploy-table.ts`
```typescript
interface DeployTableState {
  rows: DeployRow[]           // 각 행 = 공종+업체 조합
  cells: Record<string, number>  // key = `${rowId}-${workerTypeId}`, value = headcount
  dirty: Set<string>          // 변경된 셀 키
}
```

**테스트 케이스**:
- 테이블이 SiteCompany 매핑 기준으로 행을 생성함
- 셀에 숫자 입력 시 상태 업데이트
- 소계 행이 실시간 계산
- 합계 행이 실시간 계산
- 음수/소수 입력 불가

**완료 조건**:
- [ ] RED → GREEN 완료
- [ ] 테이블 렌더링 정상
- [ ] 소계/합계 자동 계산

---

### [] Phase 2, T2.7: 키보드 네비게이션 Hook RED→GREEN

**담당**: frontend-specialist

**테스트 파일**: `__tests__/hooks/use-keyboard-nav.test.ts`

**Hook**: `hooks/use-keyboard-nav.ts`

**동작 스펙**:
| 키 | 동작 |
|----|------|
| Tab | 같은 행에서 다음 직종 셀로 이동 |
| Shift+Tab | 같은 행에서 이전 직종 셀로 이동 |
| Enter | 다음 행의 같은 열 셀로 이동 |
| Shift+Enter | 이전 행의 같은 열 셀로 이동 |
| 마지막 셀에서 Tab | 다음 행 첫 셀로 이동 |
| 첫 셀에서 Shift+Tab | 이전 행 마지막 셀로 이동 |

**테스트 케이스**:
```typescript
it('Tab 키 → 같은 행 다음 셀 포커스', () => {})
it('Enter 키 → 다음 행 같은 열 포커스', () => {})
it('Shift+Tab → 이전 셀', () => {})
it('마지막 셀 Tab → 다음 행 첫 셀', () => {})
```

**완료 조건**:
- [ ] RED → GREEN 완료
- [ ] 키보드만으로 전체 테이블 탐색 가능

---

### [] Phase 2, T2.8: 전일 복사 + 저장 통합 RED→GREEN

**담당**: frontend-specialist

**테스트 파일**: `__tests__/components/deploy-actions.test.tsx`

**기능**:
1. **전일 복사 버튼**: 클릭 → "어제 데이터를 복사할까요?" 확인 Dialog → POST /api/deployments/copy-previous → 테이블 새로고침
2. **저장 버튼**: 클릭 → dirty 셀만 모아서 POST /api/deployments/bulk → 성공 토스트 → dirty 초기화
3. **저장 전 변경사항 체크**: 날짜/현장 변경 시 dirty 셀 있으면 "저장하지 않은 변경사항이 있습니다" 경고

**컴포넌트**:
- `components/deploy/copy-previous-button.tsx`
- `components/deploy/save-button.tsx`

**테스트 케이스**:
- 전일 복사 버튼 → Dialog → 확인 → API 호출
- 저장 버튼 → dirty 셀만 전송
- 변경사항 있을 때 날짜 변경 시 경고

**완료 조건**:
- [ ] RED → GREEN 완료
- [ ] 전일 복사 동작
- [ ] 저장 시 dirty 셀만 전송
- [ ] 미저장 경고 동작

---

## M3: FEAT-2 집계 대시보드 (Phase 3)

---

### [] Phase 3, T3.1: 일별 집계 API RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/stats/daily/__tests__/route.test.ts`

**API**: `GET /api/stats/daily?date=2026-02-20`

**응답 스키마**: `DailyStatsResponse`
```json
{
  "date": "2026-02-20",
  "sites": [
    {
      "siteId": "xxx",
      "siteName": "강남 아파트",
      "totalHeadcount": 45,
      "byTradeType": [{ "tradeTypeId": "...", "name": "철근", "headcount": 12 }],
      "byCompany": [{ "companyId": "...", "name": "대한철근", "headcount": 12 }]
    }
  ],
  "grandTotal": 68
}
```

**Prisma 쿼리 힌트**: `groupBy` + `aggregate` 활용

**완료 조건**:
- [ ] RED → GREEN 완료

---

### [] Phase 3, T3.2: 현장별 기간 집계 API RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/stats/site/__tests__/route.test.ts`

**API**: `GET /api/stats/site?siteId=xxx&from=2026-02-01&to=2026-02-28`

**응답 스키마**: `SiteStatsResponse`

**완료 조건**:
- [ ] RED → GREEN 완료

---

### [] Phase 3, T3.3: 월별 집계 API RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/stats/monthly/__tests__/route.test.ts`

**API**: `GET /api/stats/monthly?year=2026&month=2`

**응답 스키마**: `MonthlyStatsResponse`

**완료 조건**:
- [ ] RED → GREEN 완료

---

### [] Phase 3, T3.4: 종합 요약 API RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/stats/summary/__tests__/route.test.ts`

**API**: `GET /api/stats/summary?from=2026-02-01&to=2026-02-28`

**응답**: 기간 내 totalManDays, bySite, byTradeType, byCompany, dailyTrend

**완료 조건**:
- [ ] RED → GREEN 완료

---

### [] Phase 3, T3.5: 메인 대시보드 UI RED→GREEN

**담당**: frontend-specialist

**의존성**: T3.1 — Mock으로 독립 가능

**테스트 파일**: `__tests__/pages/dashboard.test.tsx`

**UI 스펙**:
```
┌─────────────────────────────────────────────────┐
│ 대시보드                    2026-02-20 (목)      │
│                                                  │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐          │
│ │ 총 투입   │ │ 현장 수   │ │ 전일대비  │          │
│ │   68명    │ │   3개    │ │ +5명 ▲   │          │
│ └──────────┘ └──────────┘ └──────────┘          │
│                                                  │
│ ┌─────────────────────────────────────┐          │
│ │ 현장별 투입 현황                      │          │
│ │ ┌───────────────┬────────┬────────┐ │          │
│ │ │ 현장명        │ 투입인원 │ 상세   │ │          │
│ │ │ 강남 아파트    │  45명   │  →    │ │          │
│ │ │ 판교 오피스텔  │  23명   │  →    │ │          │
│ │ └───────────────┴────────┴────────┘ │          │
│ └─────────────────────────────────────┘          │
└─────────────────────────────────────────────────┘
```

**컴포넌트**:
- `components/dashboard/stats-cards.tsx` (총 투입/현장수/전일대비 카드 3개)
- `components/dashboard/site-summary-card.tsx` (현장별 투입 카드)

**완료 조건**:
- [ ] RED → GREEN 완료
- [ ] 3개 요약 카드 표시
- [ ] 현장별 투입 목록 표시
- [ ] 전일 대비 증감 표시 (▲/▼)

---

### [] Phase 3, T3.6: 일별/월별 보고서 페이지 RED→GREEN

**담당**: frontend-specialist

**의존성**: T3.1, T3.3 — Mock으로 독립 가능

**테스트 파일**: `__tests__/pages/reports-daily.test.tsx`, `__tests__/pages/reports-monthly.test.tsx`

**UI 스펙**:
- `/reports/daily`: 날짜 선택 → 현장별/공종별 상세 테이블 + 바 차트
- `/reports/monthly`: 년/월 선택 → 일자별 추이 라인차트 + 현장별 집계 테이블

**필요 패키지**:
```bash
npm install recharts
```

**차트 컴포넌트**:
```
components/charts/
├── line-chart.tsx    # Recharts ResponsiveContainer + LineChart
├── bar-chart.tsx     # Recharts BarChart
└── pie-chart.tsx     # Recharts PieChart
```

**완료 조건**:
- [ ] RED → GREEN 완료
- [ ] 차트 렌더링 정상

---

### [] Phase 3, T3.7: 현장별 상세 보고서 페이지 RED→GREEN

**담당**: frontend-specialist

**의존성**: T3.2 — Mock으로 독립 가능

**테스트 파일**: `__tests__/pages/reports-site.test.tsx`

**UI 스펙**:
- `/reports/site/[id]`: 기간 필터(DateRangePicker) → 공종별 파이차트 + 업체별 바차트 + 일별 추이 라인차트 + 상세 테이블
- `components/reports/date-range-picker.tsx`: 시작일/종료일 Popover+Calendar 2개

**완료 조건**:
- [ ] RED → GREEN 완료
- [ ] 기간 필터 동작
- [ ] 3종 차트 (파이/바/라인) 표시

---

## M4: FEAT-3 엑셀 내보내기 (Phase 4)

---

### [] Phase 4, T4.1: 엑셀 생성 유틸리티 RED→GREEN

**담당**: backend-specialist

**실행 명령어**:
```bash
npm install xlsx
```

**테스트 파일**: `lib/__tests__/excel-export.test.ts`

**`lib/excel-export.ts` 핵심 함수**:
```typescript
export function generateDailyReport(data: DailyReportData): Buffer
export function generateMonthlyReport(data: MonthlyReportData): Buffer
export function generateSiteReport(data: SiteReportData): Buffer
```

**테스트 케이스**:
- Buffer가 생성됨
- 한글 시트명/셀 깨짐 없음 (Buffer를 파싱해서 확인)
- 행=공종, 열=날짜(또는 직종), 셀=인원수 구조
- 합계 행/열 포함
- 파일명 생성 함수: `강남아파트_2026-02_투입집계.xlsx`

**완료 조건**:
- [ ] RED → GREEN 완료
- [ ] 한글 깨짐 없음 검증

---

### [] Phase 4, T4.2: 일일 투입현황표 내보내기 API RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/export/daily/__tests__/route.test.ts`

**API**: `GET /api/export/daily?date=2026-02-20`
- Response: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- Header: `Content-Disposition: attachment; filename="2026-02-20_일일투입현황.xlsx"`

**완료 조건**:
- [ ] RED → GREEN 완료

---

### [] Phase 4, T4.3: 월별/현장별 집계표 내보내기 API RED→GREEN

**담당**: backend-specialist

**테스트 파일**: `app/api/export/monthly/__tests__/route.test.ts`, `app/api/export/site/__tests__/route.test.ts`

**API**:
- `GET /api/export/monthly?year=2026&month=2&siteId=xxx`
- `GET /api/export/site?siteId=xxx&from=2026-02-01&to=2026-02-28`

**완료 조건**:
- [ ] RED → GREEN 완료

---

### [] Phase 4, T4.4: 엑셀 다운로드 UI 버튼 RED→GREEN

**담당**: frontend-specialist

**테스트 파일**: `__tests__/components/export-button.test.tsx`

**`components/reports/export-button.tsx`**:
- Props: `{ type: 'daily' | 'monthly' | 'site', params: Record<string, string> }`
- 클릭 → fetch API → blob → `URL.createObjectURL` → `<a>` click → 다운로드
- 로딩 중: 버튼 disabled + 스피너

**테스트 케이스**:
- 버튼 렌더링
- 클릭 시 fetch 호출
- 로딩 중 disabled
- 다운로드 트리거 (createObjectURL mock)

**완료 조건**:
- [ ] RED → GREEN 완료
- [ ] 각 보고서 페이지에 버튼 배치됨

---

## M5: E2E 테스트 + 마무리 (Phase 5)

---

### [] Phase 5, T5.1: Playwright E2E 테스트 RED→GREEN

**담당**: test-specialist

**실행 명령어**:
```bash
npm install -D @playwright/test
npx playwright install chromium
```

**`playwright.config.ts`**:
```typescript
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  webServer: {
    command: 'npm run dev',
    port: 3000,
    reuseExistingServer: !process.env.CI,
  },
  use: {
    baseURL: 'http://localhost:3000',
    locale: 'ko-KR',
  },
})
```

**E2E 시나리오 5개**:

1. `e2e/crud-flow.spec.ts`: 현장 생성 → 업체 생성 → 매핑
2. `e2e/deploy-flow.spec.ts`: 날짜/현장 선택 → 인원 입력 → 저장
3. `e2e/copy-flow.spec.ts`: 어제 입력 → 오늘 복사
4. `e2e/dashboard-flow.spec.ts`: 대시보드 확인 → 보고서
5. `e2e/export-flow.spec.ts`: 엑셀 다운로드

**완료 조건**:
- [ ] 5개 시나리오 통과
- [ ] `npx playwright test` 성공

---

### [] Phase 5, T5.2: 빌드 검증 + 최종 품질 체크

**담당**: test-specialist

**체크리스트**:
- [ ] `npx tsc --noEmit` → 에러 0건
- [ ] `npm run build` → 성공
- [ ] `npm test` → 전체 단위 테스트 통과
- [ ] `npx playwright test` → 전체 E2E 통과
- [ ] console.log 없음
- [ ] TODO 없음 (또는 의도적인 것만)
- [ ] .env에 민감한 값 없음

---

## 의존성 그래프

```mermaid
flowchart TD
    T01[T0.1 Next.js] --> T02[T0.2 shadcn]
    T01 --> T03[T0.3 Prisma설치]
    T01 --> T010[T0.10 Vitest]
    T03 --> T04[T0.4 스키마]
    T04 --> T05[T0.5 싱글톤]
    T04 --> T06[T0.6 시드]
    T01 --> T07[T0.7 타입]
    T02 --> T08[T0.8 사이드바]
    T08 --> T09[T0.9 빈페이지]

    T05 --> T11[T1.1 Site GET/POST]
    T05 --> T12[T1.2 Site [id]]
    T05 --> T13[T1.3 Company GET/POST]
    T05 --> T14[T1.4 Company [id]]
    T05 --> T15[T1.5 SiteCompany]
    T05 --> T16[T1.6 TradeType]
    T05 --> T17[T1.7 WorkerType]
    T09 --> T18[T1.8 현장UI]
    T09 --> T19[T1.9 업체UI]
    T09 --> T110[T1.10 설정UI]
    T09 --> T111[T1.11 매핑UI]

    T05 --> T21[T2.1 Deploy GET/POST]
    T05 --> T22[T2.2 Deploy [id]]
    T05 --> T23[T2.3 Bulk API]
    T05 --> T24[T2.4 Copy API]
    T09 --> T25[T2.5 날짜/현장선택]
    T25 --> T26[T2.6 투입테이블]
    T26 --> T27[T2.7 키보드Nav]
    T26 --> T28[T2.8 복사+저장]

    T21 --> T31[T3.1 일별집계API]
    T21 --> T32[T3.2 현장별API]
    T21 --> T33[T3.3 월별API]
    T21 --> T34[T3.4 요약API]
    T09 --> T35[T3.5 대시보드UI]
    T09 --> T36[T3.6 보고서UI]
    T09 --> T37[T3.7 현장상세UI]

    T31 --> T41[T4.1 엑셀유틸]
    T41 --> T42[T4.2 일일내보내기]
    T41 --> T43[T4.3 월별내보내기]
    T36 --> T44[T4.4 다운로드UI]

    T44 --> T51[T5.1 E2E]
    T51 --> T52[T5.2 최종검증]

    style T26 fill:#fff3e0,stroke:#ff9800
    style T27 fill:#fff3e0,stroke:#ff9800
    style T52 fill:#e8f5e9,stroke:#4caf50
```

---

## 병렬 실행 가능 태스크

| 그룹 | 병렬 태스크 | 선행 조건 |
|------|-----------|----------|
| **M0 초기** | T0.1 단독 | 없음 |
| **M0 설정** | T0.2, T0.3, T0.7, T0.10 병렬 | T0.1 완료 |
| **M0 스키마** | T0.4 → T0.5, T0.6 순차 | T0.3 완료 |
| **M0 UI** | T0.8 → T0.9 순차 | T0.2 완료 |
| **M1 API 전체** | T1.1~T1.7 **모두 병렬** | T0.5 완료 |
| **M1 UI 전체** | T1.8~T1.11 **모두 병렬** (Mock) | T0.9 완료 |
| **M2 API** | T2.1~T2.4 **모두 병렬** | T0.5 완료 |
| **M2 UI** | T2.5 → T2.6 → T2.7, T2.8 병렬 | T0.9 완료 |
| **M3 API** | T3.1~T3.4 **모두 병렬** | T0.5 완료 |
| **M3 UI** | T3.5~T3.7 **모두 병렬** (Mock) | T0.9 완료 |
| **M4 API** | T4.1 → T4.2, T4.3 병렬 | T0.5 완료 |
| **M4 UI** | T4.4 독립 (Mock) | T0.9 완료 |
| **M5** | T5.1 → T5.2 순차 | 전체 완료 |

**최대 병렬도**: API 7개 + UI 4개 = **11개 동시 실행 가능** (M1 기준)
