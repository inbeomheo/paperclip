// ── DB 모델 re-export ──
export type {
  Site,
  Company,
  TradeType,
  WorkerType,
  SiteCompany,
  Deployment,
} from '@/lib/generated/prisma/client'

// ── API Request / Response 타입 ──

// Site
export interface SiteCreateInput {
  name: string
  location?: string
  startDate?: string   // ISO date
  endDate?: string     // ISO date
  memo?: string
}

export interface SiteUpdateInput extends Partial<SiteCreateInput> {
  isActive?: boolean
}

// Company
export interface CompanyCreateInput {
  name: string
  contact?: string
  rep?: string
  memo?: string
}

export type CompanyUpdateInput = Partial<CompanyCreateInput>

// SiteCompany
export interface SiteCompanyCreateInput {
  siteId: string
  companyId: string
  tradeTypeId: string
}

// Deployment
export interface DeploymentCreateInput {
  date: string          // ISO date (YYYY-MM-DD)
  siteId: string
  companyId: string
  tradeTypeId: string
  workerTypeId: string
  headcount: number
  memo?: string
}

export type DeploymentUpdateInput = Partial<Omit<DeploymentCreateInput, 'date' | 'siteId'>>

// Deployment 조회 필터
export interface DeploymentFilter {
  siteId?: string
  companyId?: string
  tradeTypeId?: string
  workerTypeId?: string
  startDate?: string    // ISO date
  endDate?: string      // ISO date
}

// 대시보드 집계
export interface DailySummary {
  date: string
  totalHeadcount: number
  companyCount: number
  tradeBreakdown: { tradeTypeName: string; headcount: number }[]
}

export interface CompanySummary {
  companyId: string
  companyName: string
  totalHeadcount: number
  tradeBreakdown: { tradeTypeName: string; headcount: number }[]
}

// API 응답 래퍼
export interface ApiResponse<T> {
  data: T
  error?: never
}

export interface ApiError {
  data?: never
  error: string
}

export type ApiResult<T> = ApiResponse<T> | ApiError
