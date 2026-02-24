/**
 * 거래처(Supplier) 관련 타입 정의
 */

import { Identifiable, SoftDeletable } from './common';

export interface Supplier extends Identifiable, SoftDeletable {
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  registrationNumber: string;
}

/**
 * 거래처 생성 시 사용
 */
export type SupplierCreate = Omit<Supplier, 'id' | 'deletedAt'>;

/**
 * 거래처 수정 시 사용
 */
export type SupplierUpdate = Partial<Omit<Supplier, 'id'>>;
