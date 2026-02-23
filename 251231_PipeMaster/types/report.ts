import { MaterialCategory } from './common';

export interface ReportFilters {
  startDate: string;
  endDate: string;
  category?: MaterialCategory;
  supplierId?: string;
}

export interface InventoryReportRow {
  materialId: string;
  materialName: string;
  spec: string;
  category: MaterialCategory;
  unit: string;
  openingStock: number;
  totalInbound: number;
  totalOutbound: number;
  closingStock: number;
  turnoverRate: number;
}

export interface PurchaseReportRow {
  supplierId: string;
  supplierName: string;
  orderCount: number;
  totalAmount: number;
  avgLeadDays: number;
  onTimeRate: number;
}

export interface CostReportRow {
  month: string;
  totalCost: number;
  categoryBreakdown: Partial<Record<MaterialCategory, number>>;
}

export interface ReportSummary {
  totalMaterials: number;
  totalInbound: number;
  totalOutbound: number;
  totalCost: number;
  lowStockCount: number;
}

export type ReportSubTab = 'inventory' | 'purchase' | 'cost';
