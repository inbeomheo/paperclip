/**
 * 자재(Material) 관련 타입 정의
 */

import { MaterialCategory, Identifiable, SoftDeletable } from './common';

export interface Material extends Identifiable, SoftDeletable {
  name: string;
  spec: string;
  category: MaterialCategory;
  quantity: number;
  unit: string;
  minStockLevel: number;
  maxStockLevel: number;
  location?: string;
  note?: string;
  defaultSupplierId?: string;
}

/**
 * 자재 생성 시 사용 (id 제외)
 */
export type MaterialCreate = Omit<Material, 'id' | 'deletedAt'>;

/**
 * 자재 수정 시 사용
 */
export type MaterialUpdate = Partial<Omit<Material, 'id'>>;
