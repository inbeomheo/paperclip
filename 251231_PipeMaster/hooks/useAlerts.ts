import { useMemo } from 'react';
import { Material } from '../types';

export const useAlerts = (materials: Material[]) => {
  const lowStockMaterials = useMemo(() => {
    return materials.filter(
      m => !m.deletedAt && m.minStockLevel > 0 && m.quantity < m.minStockLevel
    );
  }, [materials]);

  return {
    lowStockMaterials,
    lowStockCount: lowStockMaterials.length,
  };
};
