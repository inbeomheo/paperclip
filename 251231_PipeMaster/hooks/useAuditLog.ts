import { useState, useCallback } from 'react';
import { AuditEntry, AuditAction, AuditEntityType, AuditChange } from '../types/audit';

const STORAGE_KEY = 'pipeMaster_auditLog';
const MAX_ENTRIES = 500;

function generateId(): string {
  return `audit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function useAuditLog() {
  const [entries, setEntries] = useState<AuditEntry[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const saveEntries = useCallback((newEntries: AuditEntry[]) => {
    // 최대 MAX_ENTRIES개만 유지
    const trimmed = newEntries.slice(0, MAX_ENTRIES);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    setEntries(trimmed);
  }, []);

  const logAction = useCallback((
    action: AuditAction,
    entityType: AuditEntityType,
    entityId: string,
    entityName: string,
    changes: AuditChange[] = []
  ) => {
    const entry: AuditEntry = {
      id: generateId(),
      timestamp: new Date().toISOString(),
      action,
      entityType,
      entityId,
      entityName,
      changes,
    };
    setEntries(prev => {
      const updated = [entry, ...prev].slice(0, MAX_ENTRIES);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const clearOldEntries = useCallback((daysToKeep: number = 180) => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - daysToKeep);
    const cutoffStr = cutoff.toISOString();
    setEntries(prev => {
      const filtered = prev.filter(e => e.timestamp >= cutoffStr);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
      return filtered;
    });
  }, []);

  const filteredEntries = useCallback((
    filter?: { entityType?: AuditEntityType; action?: AuditAction; search?: string }
  ) => {
    if (!filter) return entries;
    return entries.filter(e => {
      if (filter.entityType && e.entityType !== filter.entityType) return false;
      if (filter.action && e.action !== filter.action) return false;
      if (filter.search) {
        const q = filter.search.toLowerCase();
        if (!e.entityName.toLowerCase().includes(q) && !e.entityId.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [entries]);

  return { entries, logAction, clearOldEntries, filteredEntries, saveEntries };
}
