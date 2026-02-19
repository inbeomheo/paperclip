import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useAlerts } from '@/hooks/useAlerts';
import { Material, MaterialCategory } from '@/types';

const makeMaterial = (overrides: Partial<Material> = {}): Material => ({
  id: '1',
  name: '테스트 자재',
  spec: '50A',
  category: MaterialCategory.PIPE,
  quantity: 10,
  unit: 'EA',
  minStockLevel: 5,
  maxStockLevel: 100,
  ...overrides,
});

describe('useAlerts', () => {
  it('재고가 minStockLevel 미만인 자재를 반환한다', () => {
    const materials = [
      makeMaterial({ id: '1', quantity: 3, minStockLevel: 5 }),
      makeMaterial({ id: '2', quantity: 10, minStockLevel: 5 }),
      makeMaterial({ id: '3', quantity: 0, minStockLevel: 1 }),
    ];
    const { result } = renderHook(() => useAlerts(materials));
    expect(result.current.lowStockMaterials).toHaveLength(2);
    expect(result.current.lowStockMaterials.map(m => m.id)).toEqual(['1', '3']);
  });

  it('minStockLevel이 0인 자재는 알림에서 제외한다', () => {
    const materials = [makeMaterial({ id: '1', quantity: 0, minStockLevel: 0 })];
    const { result } = renderHook(() => useAlerts(materials));
    expect(result.current.lowStockMaterials).toHaveLength(0);
  });

  it('softDelete된 자재는 제외한다', () => {
    const materials = [makeMaterial({ id: '1', quantity: 0, minStockLevel: 5, deletedAt: '2026-01-01' })];
    const { result } = renderHook(() => useAlerts(materials));
    expect(result.current.lowStockMaterials).toHaveLength(0);
  });

  it('lowStockCount를 올바르게 반환한다', () => {
    const materials = [
      makeMaterial({ id: '1', quantity: 2, minStockLevel: 5 }),
      makeMaterial({ id: '2', quantity: 1, minStockLevel: 3 }),
    ];
    const { result } = renderHook(() => useAlerts(materials));
    expect(result.current.lowStockCount).toBe(2);
  });
});
