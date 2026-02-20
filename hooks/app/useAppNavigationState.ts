import { useCallback, useMemo, useState } from 'react';

import { AppTab, TabMap } from '../../types/app';

export const useAppNavigationState = (initialTab: AppTab = 'dashboard') => {
  const [activeTab, setActiveTab] = useState<AppTab>(initialTab);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const tabMap: TabMap = useMemo(() => ({
    '1': 'dashboard',
    '2': 'inventory',
    '3': 'orders',
    '4': 'quantity',
    '5': 'history',
    '6': 'documents',
    '7': 'suppliers',
    '8': 'manual',
    '9': 'updates',
  }), []);

  const goToTabByKey = useCallback((key: string): boolean => {
    const targetTab = tabMap[key];
    if (!targetTab) return false;
    setActiveTab(targetTab);
    return true;
  }, [tabMap]);

  return {
    activeTab,
    setActiveTab,
    isSidebarOpen,
    setIsSidebarOpen,
    tabMap,
    goToTabByKey
  };
};
