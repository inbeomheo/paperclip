/**
 * 거래(Transaction) 관련 타입 정의
 * Discriminated Union 패턴을 사용하여 거래 유형별 타입 안정성 강화
 */

import { TransactionType, TransactionStatus, Identifiable, SoftDeletable } from './common';

/**
 * 거래 항목
 */
export interface TransactionItem {
  materialId: string;
  quantity: number;
  fromLocation?: string;
  receivedQuantity?: number;
  unitPrice?: number;
}

/**
 * 거래 메타데이터
 */
export interface TransactionMetadata {
  heatNumbers?: string[];
  materialGrade?: string;
  manufacturer?: string;
  isAiAnalyzed?: boolean;
  additionalImages?: string[];
}

/**
 * 기본 거래 인터페이스 (모든 거래 유형에 공통)
 */
interface BaseTransaction extends Identifiable, SoftDeletable {
  date: string;
  items: TransactionItem[];
  note?: string;
  imageUrl?: string | null;
  documentUrl?: string | null;
  metadata?: TransactionMetadata;
  attachmentUrls?: string[];
}

/**
 * 발주 거래
 */
export interface OrderTransaction extends BaseTransaction {
  type: TransactionType.ORDER;
  status: TransactionStatus;
  supplierId?: string;
  /** ISO 8601 날짜 형식 (YYYY-MM-DD) */
  expectedDate?: string;
}

/**
 * 입고 거래
 */
export interface InboundTransaction extends BaseTransaction {
  type: TransactionType.INBOUND;
  supplierId?: string;
  relatedTransactionId?: string;
}

/**
 * 출고 거래
 */
export interface OutboundTransaction extends BaseTransaction {
  type: TransactionType.OUTBOUND;
  projectName?: string;
}

/**
 * 이동 거래
 */
export interface TransferTransaction extends BaseTransaction {
  type: TransactionType.TRANSFER;
  targetLocation?: string;
}

/**
 * 반납 거래
 */
export interface ReturnTransaction extends BaseTransaction {
  type: TransactionType.RETURN;
  projectName?: string;
}

/**
 * 모든 거래 유형의 유니온 타입 (Discriminated Union)
 */
export type TypedTransaction =
  | OrderTransaction
  | InboundTransaction
  | OutboundTransaction
  | TransferTransaction
  | ReturnTransaction;

/**
 * 기존 호환성을 위한 Transaction 인터페이스
 * (점진적 마이그레이션을 위해 유지)
 */
export interface Transaction extends Identifiable, SoftDeletable {
  date: string;
  type: TransactionType;
  items: TransactionItem[];
  note?: string;
  imageUrl?: string | null;
  documentUrl?: string | null;
  projectName?: string;
  targetLocation?: string;
  status?: TransactionStatus;
  relatedTransactionId?: string;
  supplierId?: string;
  expectedDate?: string;
  metadata?: TransactionMetadata;
  attachmentUrls?: string[];
}

/**
 * 거래 생성 시 공통 파라미터
 */
export interface TransactionCreateParams {
  type: TransactionType;
  items: TransactionItem[];
  note: string;
  imageUrl?: string | null;
  projectName?: string;
  targetLocation?: string;
  supplierId?: string;
  expectedDate?: string;
  customDate?: string;
  documentUrl?: string | null;
  attachmentUrls?: string[];
}
