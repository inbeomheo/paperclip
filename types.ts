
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

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  registrationNumber: string;
  deletedAt?: string | null;
}

export interface Material {
  id: string;
  name: string;
  spec: string;
  category: MaterialCategory;
  quantity: number;
  unit: string;
  minStockLevel: number;
  maxStockLevel: number; // 계획/목표 물량으로 사용
  location?: string;
  note?: string;
  defaultSupplierId?: string;
  deletedAt?: string | null;
}

export interface TransactionItem {
  materialId: string;
  quantity: number;
  fromLocation?: string;
  receivedQuantity?: number;
}

export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED' | 'PARTIAL';

export interface TransactionMetadata {
  heatNumbers?: string[]; // 단일 string에서 string 배열로 변경
  materialGrade?: string;
  manufacturer?: string;
  isAiAnalyzed?: boolean;
  additionalImages?: string[]; // 추가 이미지 URL 배열
}

export interface Transaction {
  id: string;
  date: string;
  type: TransactionType;
  items: TransactionItem[];
  note?: string;
  imageUrl?: string | null; // 첫 번째(대표) 이미지
  documentUrl?: string | null;
  projectName?: string;
  targetLocation?: string;
  status?: TransactionStatus;
  relatedTransactionId?: string;
  supplierId?: string;
  expectedDate?: string;
  metadata?: TransactionMetadata;
  deletedAt?: string | null;
  // UI 편의를 위한 가상 필드 (DB 저장시 분리됨)
  attachmentUrls?: string[]; 
}

// Backup Data Structure
export interface BackupData {
  version: string;
  timestamp: string;
  materials: Material[];
  transactions: Transaction[];
  suppliers: Supplier[];
}
