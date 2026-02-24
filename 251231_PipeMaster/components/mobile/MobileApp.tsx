import React, { useState, useMemo, useCallback } from 'react';
import { TransactionType, TransactionItem } from '../../types';
import { useInventoryData } from '../../hooks/useInventoryData';

import MobileLayout, { MobileTab } from './MobileLayout';
import MobileHome from './MobileHome';
import MobileInventory from './MobileInventory';
import MobileScan from './MobileScan';
import MobileHistory from './MobileHistory';
import MobileOrders from './MobileOrders';

const MobileApp: React.FC = () => {
  const [activeTab, setActiveTab] = useState<MobileTab>('home');

  // Data Hook
  const {
    materials,
    transactions,
    suppliers,
    addTransaction
  } = useInventoryData();

  // Active data (not deleted)
  const activeMaterials = useMemo(() => materials.filter(m => !m.deletedAt), [materials]);
  const activeTransactions = useMemo(() => transactions.filter(t => !t.deletedAt), [transactions]);
  const activeSuppliers = useMemo(() => suppliers.filter(s => !s.deletedAt), [suppliers]);

  // Pending orders count for badge
  const pendingOrdersCount = useMemo(() => {
    return activeTransactions.filter(t =>
      t.type === TransactionType.ORDER &&
      (t.status === 'PENDING' || t.status === 'PARTIAL' || !t.status)
    ).length;
  }, [activeTransactions]);

  // Quick transaction handler for MobileScan
  const handleQuickTransaction = useCallback(async (
    type: TransactionType.INBOUND | TransactionType.OUTBOUND,
    materialId: string,
    quantity: number,
    note?: string
  ) => {
    const items: TransactionItem[] = [{
      materialId,
      quantity
    }];

    await addTransaction(
      type,
      items,
      note || `모바일 ${type}`,
      null, // imageUrl
      undefined, // projectName
      undefined, // targetLocation
      undefined, // supplierId
      undefined, // expectedDate
      undefined, // customDate
      null, // documentUrl
      undefined // attachmentUrls
    );
  }, [addTransaction]);

  // Navigate handler for MobileHome
  const handleNavigate = useCallback((tab: 'inventory' | 'orders' | 'history') => {
    setActiveTab(tab);
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <MobileHome
            materials={activeMaterials}
            transactions={activeTransactions}
            suppliers={activeSuppliers}
            onNavigate={handleNavigate}
          />
        );
      case 'inventory':
        return (
          <MobileInventory
            materials={activeMaterials}
            suppliers={activeSuppliers}
            transactions={activeTransactions}
          />
        );
      case 'scan':
        return (
          <MobileScan
            materials={activeMaterials}
            suppliers={activeSuppliers}
            onQuickTransaction={handleQuickTransaction}
          />
        );
      case 'history':
        return (
          <MobileHistory
            materials={activeMaterials}
            transactions={activeTransactions}
            suppliers={activeSuppliers}
          />
        );
      case 'orders':
        return (
          <MobileOrders
            materials={activeMaterials}
            transactions={activeTransactions}
            suppliers={activeSuppliers}
          />
        );
      default:
        return null;
    }
  };

  return (
    <MobileLayout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      pendingOrdersCount={pendingOrdersCount}
    >
      {renderContent()}
    </MobileLayout>
  );
};

export default MobileApp;
