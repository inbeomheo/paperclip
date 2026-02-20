import { Material, Supplier, Transaction } from '../../types';

export type ExportType = 'inventory' | 'history' | 'project';
export type ExportFormat = 'csv' | 'xlsx';

export interface ExportOptions {
  type: ExportType;
  startDate: string;
  endDate: string;
  filename: string;
  selectedColumns?: string[];
  expandItems?: boolean;
  format?: ExportFormat;
}

export interface ExportContext {
  materials: Material[];
  transactions: Transaction[];
  suppliers: Supplier[];
}
