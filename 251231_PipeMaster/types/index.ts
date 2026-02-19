/**
 * 타입 모듈 진입점
 * 모든 타입을 re-export
 */

// 공통 타입
export {
  TransactionType,
  MaterialCategory,
  type TransactionStatus,
  type SoftDeletable,
  type Identifiable,
} from './common';

// 자재 타입
export {
  type Material,
  type MaterialCreate,
  type MaterialUpdate,
} from './material';

// 거래처 타입
export {
  type Supplier,
  type SupplierCreate,
  type SupplierUpdate,
} from './supplier';

// 거래 타입
export {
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
} from './transaction';

// 백업 타입
export {
  type BackupData,
  type LocalBackupInfo,
  type CloudBackupInfo,
} from './backup';

// 보고서 타입
export {
  type ReportFilters,
  type InventoryReportRow,
  type PurchaseReportRow,
  type CostReportRow,
  type ReportSummary,
  type ReportSubTab,
} from './report';

// 감사 로그 타입
export type {
  AuditAction,
  AuditEntityType,
  AuditChange,
  AuditEntry,
} from './audit';
