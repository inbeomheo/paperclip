/**
 * 백업(Backup) 관련 타입 정의
 */

import { Material } from './material';
import { Transaction } from './transaction';
import { Supplier } from './supplier';

/**
 * 백업 데이터 구조
 */
export interface BackupData {
  version: string;
  timestamp: string;
  materials: Material[];
  transactions: Transaction[];
  suppliers: Supplier[];
}

/**
 * 로컬 백업 정보
 */
export interface LocalBackupInfo {
  key: string;
  date: string;
  size: number;
}

/**
 * 클라우드 백업 정보
 */
export interface CloudBackupInfo {
  path: string;
  name: string;
  createdAt: string;
  size: number;
}
