import { useMemo } from 'react';
import { Supplier } from '../types';

export const useSupplierMap = (suppliers: Supplier[]): Map<string, Supplier> => {
  return useMemo(() => new Map(suppliers.map(s => [s.id, s])), [suppliers]);
};
