/**
 * 공통 타입 및 열거형 정의
 */

export enum TransactionType {
  INBOUND = '입고',
  OUTBOUND = '출고',
  ORDER = '발주',
  TRANSFER = '이동',
  RETURN = '반납',
}

export enum MaterialCategory {
  PIPE = '파이프',
  FITTING = '이음관 (피팅)',
  VALVE = '밸브',
  FLANGE = '플랜지',
  GASKET = '가스켓',
  STRUCTURAL = '형강류',
  HILTI = '힐티',
  BOLT = '볼트',
  DUAL_WORK = '이중화자재',
  SUPPLIED = '지급자재',
  OTHER = '기타',
}

export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED' | 'PARTIAL';

/**
 * 소프트 삭제 가능한 엔티티의 기본 인터페이스
 */
export interface SoftDeletable {
  deletedAt?: string | null;
}

/**
 * ID를 가진 엔티티의 기본 인터페이스
 */
export interface Identifiable {
  id: string;
  created_at?: string;
  updated_at?: string;
}
