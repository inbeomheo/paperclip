import { useMemo } from 'react';
import { Material } from '../types';

export const useMaterialMap = (materials: Material[]): Map<string, Material> => {
  return useMemo(() => new Map(materials.map(m => [m.id, m])), [materials]);
};
