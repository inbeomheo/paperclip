/**
 * 타입 정의 파일
 * 모든 타입은 ./types/ 디렉토리에서 관리됩니다.
 * 이 파일은 기존 호환성을 위해 re-export합니다.
 */
export {
  // 공통 타입
  TransactionType,
  MaterialCategory,
  type TransactionStatus,
  type SoftDeletable,
  type Identifiable,
  // 자재 타입
  type Material,
  type MaterialCreate,
  type MaterialUpdate,
  // 거래처 타입
  type Supplier,
  type SupplierCreate,
  type SupplierUpdate,
  // 거래 타입
  type TransactionItem,
  type TransactionMetadata,
  type Transaction,
  type TypedTransaction,
  type OrderTransaction,
  type InboundTransaction,
  type OutboundTransaction,
  type TransferTransaction,
  type ReturnTransaction,
  type TransactionCreateParams,
  // 백업 타입
  type BackupData,
  type LocalBackupInfo,
  type CloudBackupInfo,
  // 보고서 타입
  type ReportFilters,
  type InventoryReportRow,
  type PurchaseReportRow,
  type CostReportRow,
  type ReportSummary,
  type ReportSubTab,
  // 감사 로그 타입
  type AuditAction,
  type AuditEntityType,
  type AuditChange,
  type AuditEntry,
} from './types/index';
