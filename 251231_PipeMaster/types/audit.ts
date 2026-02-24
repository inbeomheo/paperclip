export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'RESTORE';
export type AuditEntityType = 'material' | 'transaction' | 'supplier';

export interface AuditChange {
  field: string;
  from: string;
  to: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string;
  entityName: string;
  changes: AuditChange[];
}
