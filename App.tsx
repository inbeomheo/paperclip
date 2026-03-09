
import React, { useState, useMemo, useRef, useCallback, useEffect, Suspense } from 'react';
import { Download, Upload, BookOpen, Save, Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from './hooks/useTheme';
import KeyboardShortcutsModal from './components/KeyboardShortcutsModal';
// ExcelJS는 동적 import로 변경 (번들 최적화)

// Tab content components - React.lazy code splitting
const Dashboard = React.lazy(() => import('./components/Dashboard'));
const InventoryList = React.lazy(() => import('./components/InventoryList'));
const OrderManagement = React.lazy(() => import('./components/OrderManagement'));
const TransactionHistory = React.lazy(() => import('./components/TransactionHistory'));
const SupplierManagement = React.lazy(() => import('./components/SupplierManagement'));
const DocumentManagement = React.lazy(() => import('./components/DocumentManagement'));
const Manual = React.lazy(() => import('./components/Manual'));
const QuantityStatus = React.lazy(() => import('./components/QuantityStatus'));
const UpdateLog = React.lazy(() => import('./components/UpdateLog'));

// Modal components - static imports (need instant display)
import TransactionModal from './components/TransactionModal';
import MaterialModal from './components/MaterialModal';
import ImportModal from './components/ImportModal';
import ExportModal from './components/ExportModal';
import type { ExportOptions, ExportContext } from './services/export/types';
import { buildExportData, downloadExportFile } from './services/export/exportData';
import CloudConnectModal from './components/CloudConnectModal';
import TrashBinModal from './components/TrashBinModal';
import GuideModal from './components/GuideModal';
import MaterialHistoryModal from './components/MaterialHistoryModal';
import CommandPalette from './components/CommandPalette';
import AppLayout from './components/AppLayout';
import BackupModal from './components/BackupModal';
import OrderReceiveModal from './components/OrderReceiveModal';

import { useInventoryData } from './hooks/useInventoryData';
import { Material, Transaction, TransactionType } from './types';

// --- Tab ↔ Hash 매핑 ---
type TabName = 'dashboard' | 'inventory' | 'orders' | 'history' | 'suppliers' | 'documents' | 'manual' | 'quantity' | 'updates';

const TAB_HASH_MAP: Record<TabName, string> = {
  dashboard: '#dashboard',
  inventory: '#inventory',
  orders: '#orders',
  history: '#history',
  suppliers: '#suppliers',
  documents: '#documents',
  manual: '#manual',
  quantity: '#quantity',
  updates: '#updates',
};

const HASH_TAB_MAP: Record<string, TabName> = Object.fromEntries(
  Object.entries(TAB_HASH_MAP).map(([tab, hash]) => [hash, tab as TabName])
) as Record<string, TabName>;

const DEFAULT_TAB: TabName = 'dashboard';

function getTabFromHash(): TabName {
  return HASH_TAB_MAP[window.location.hash] ?? DEFAULT_TAB;
}

export default function App() {
  // --- Theme Hook ---
  const { theme, setTheme, isDark } = useTheme();

  // --- Data Hook ---
  const {
    materials, transactions, suppliers, isCloudConnected,
    handleCloudConnect, handleCloudDisconnect,
    addTransaction, updateTransaction, receiveOrder, cancelOrder,
    addMaterial, updateMaterial, deleteMaterial,
    deleteTransaction, batchDeleteTransactions,
    addSupplier, updateSupplier, deleteSupplier,
    restoreItem, permanentDelete,
    batchUpdateMaterials, importData, uploadImage, recalculateAllStocks,
    revertInboundTransaction,
    generateBackupData, restoreFromBackup, getLocalBackups, restoreFromLocalSnapshot,
    uploadCloudBackup, fetchCloudBackups, restoreCloudBackup
  } = useInventoryData();

  // --- UI State (hash에서 초기 탭 복원) ---
  const isMobileScreen = typeof window !== 'undefined' && window.innerWidth < 768;
  const [activeTabRaw, setActiveTabRaw] = useState<TabName>(() =>
    isMobileScreen ? 'inventory' : getTabFromHash()
  );
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // 탭 전환 시 hash 동기화
  const setActiveTab = useCallback((tab: TabName) => {
    setActiveTabRaw(tab);
    const newHash = TAB_HASH_MAP[tab];
    if (window.location.hash !== newHash) {
      window.history.pushState(null, '', newHash);
    }
  }, []);

  const activeTab = activeTabRaw;

  // 브라우저 뒤로가기/앞으로가기 지원
  useEffect(() => {
    const handlePopState = () => {
      setActiveTabRaw(getTabFromHash());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // 모바일 화면에서는 항상 자재현황 탭으로 고정
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768 && activeTab !== 'inventory') {
        setActiveTab('inventory');
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [activeTab, setActiveTab]);
  
  // Modals State
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [txModalInitialData, setTxModalInitialData] = useState<{ type: TransactionType; materials: Material[] } | null>(null);
  const [txModalEditData, setTxModalEditData] = useState<Transaction | null>(null);
  const [txModalDate, setTxModalDate] = useState<string | null>(null);
  
  const [isMaterialModalOpen, setIsMaterialModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isCloudModalOpen, setIsCloudModalOpen] = useState(false);
  const [isTrashBinOpen, setIsTrashBinOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [cachedLocalBackups, setCachedLocalBackups] = useState<{ key: string; date: string; size: number }[]>([]);
  const [isKeyboardShortcutsOpen, setIsKeyboardShortcutsOpen] = useState(false);

  // Order Receive Modal State (Lifted from OrderManagement)
  const [selectedOrderForReceive, setSelectedOrderForReceive] = useState<Transaction | null>(null);
  const [receiveModalInitialData, setReceiveModalInitialData] = useState<{ quantities: Record<string, number>; note: string; imageUrl?: string | null; documentUrl?: string | null } | null>(null);

  const [selectedMaterialHistory, setSelectedMaterialHistory] = useState<Material | null>(null);

  // 단일 활성 모달 정책: 새 모달을 열기 전에 기존 모달을 모두 닫기
  const closeAllModals = useCallback(() => {
    setIsTxModalOpen(false);
    setTxModalInitialData(null);
    setTxModalEditData(null);
    setTxModalDate(null);
    setIsMaterialModalOpen(false);
    setIsImportModalOpen(false);
    setIsExportModalOpen(false);
    setIsCloudModalOpen(false);
    setIsTrashBinOpen(false);
    setIsGuideModalOpen(false);
    setIsCommandPaletteOpen(false);
    setIsBackupModalOpen(false);
    setIsKeyboardShortcutsOpen(false);
    setSelectedOrderForReceive(null);
    setReceiveModalInitialData(null);
    setSelectedMaterialHistory(null);
  }, []);

  // Ref for search input focus
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Open backup modal (fetch backups only on open, not every render)
  const openBackupModal = useCallback(() => {
    setCachedLocalBackups(getLocalBackups());
    setIsBackupModalOpen(true);
  }, [getLocalBackups]);

  // Tab mapping for number keys
  const tabMap: Record<string, typeof activeTab> = {
    '1': 'dashboard',
    '2': 'inventory',
    '3': 'orders',
    '4': 'quantity',
    '5': 'history',
    '6': 'documents',
    '7': 'suppliers',
    '8': 'manual',
    '9': 'updates',
  };

  // Check if any modal is open (to disable shortcuts) - useRef로 stale closure 방지
  const isAnyModalOpenRef = useRef(false);
  useEffect(() => {
    isAnyModalOpenRef.current = isTxModalOpen || isMaterialModalOpen || isImportModalOpen || isExportModalOpen ||
           isCloudModalOpen || isTrashBinOpen || isGuideModalOpen || isCommandPaletteOpen ||
           isBackupModalOpen || isKeyboardShortcutsOpen || !!selectedOrderForReceive || !!selectedMaterialHistory;
  }, [isTxModalOpen, isMaterialModalOpen, isImportModalOpen, isExportModalOpen,
      isCloudModalOpen, isTrashBinOpen, isGuideModalOpen, isCommandPaletteOpen,
      isBackupModalOpen, isKeyboardShortcutsOpen, selectedOrderForReceive, selectedMaterialHistory]);

  // --- Keyboard Shortcuts ---
  const searchFocusTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check if focus is on interactive element (disable shortcuts)
      const target = e.target as HTMLElement;
      const tag = target.tagName;
      const role = target.getAttribute('role');
      const isInputFocused = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
        || target.isContentEditable
        || role === 'combobox' || role === 'listbox';

      // Alt+K or Ctrl+K always work (global shortcuts)
      if ((e.altKey && e.key === 'k') || (e.ctrlKey && e.key === 'k')) {
        e.preventDefault();
        if (e.altKey) {
          if (isAnyModalOpenRef.current) closeAllModals();
          else setIsCommandPaletteOpen(true);
        } else {
            closeAllModals();
            setIsTxModalOpen(true);
        }
        return;
      }

      // Skip other shortcuts if input focused or modal open
      if (isInputFocused || isAnyModalOpenRef.current) return;

      // Number keys 1-9: Tab switching
      if (tabMap[e.key]) {
        e.preventDefault();
        setActiveTab(tabMap[e.key]);
        return;
      }

      // N: New transaction
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        closeAllModals();
        setIsTxModalOpen(true);
        return;
      }

      // /: Focus search (scroll to inventory and focus)
      if (e.key === '/') {
        e.preventDefault();
        setActiveTab('inventory');
        // Clear previous timeout to avoid stale focus attempts
        if (searchFocusTimeoutRef.current) {
          clearTimeout(searchFocusTimeoutRef.current);
        }
        // React.lazy 로딩 대기를 위한 폴링 (최대 1초)
        let attempts = 0;
        const tryFocus = () => {
          const searchInput = document.querySelector('[data-search-input]') as HTMLInputElement;
          if (searchInput) {
            searchInput.focus();
            searchFocusTimeoutRef.current = null;
          } else if (attempts < 10) {
            attempts++;
            searchFocusTimeoutRef.current = setTimeout(tryFocus, 100);
          }
        };
        searchFocusTimeoutRef.current = setTimeout(tryFocus, 100);
        return;
      }

      // ?: Show keyboard shortcuts
      if (e.key === '?') {
        e.preventDefault();
        closeAllModals();
        setIsKeyboardShortcutsOpen(true);
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (searchFocusTimeoutRef.current) {
        clearTimeout(searchFocusTimeoutRef.current);
      }
    };
  }, [closeAllModals, setActiveTab]); // closeAllModals, setActiveTab은 안정적 참조 (useCallback)

  // --- Data Filtering ---
  const activeMaterials = useMemo(() => materials.filter(m => !m.deletedAt), [materials]);
  const activeTransactions = useMemo(() => transactions.filter(t => !t.deletedAt), [transactions]);
  const activeSuppliers = useMemo(() => suppliers.filter(s => !s.deletedAt), [suppliers]);

  const deletedMaterials = useMemo(() => materials.filter(m => m.deletedAt), [materials]);
  const deletedTransactions = useMemo(() => transactions.filter(t => t.deletedAt), [transactions]);
  const deletedSuppliers = useMemo(() => suppliers.filter(s => s.deletedAt), [suppliers]);

  // --- Handlers ---
  const handleEditHistoryTransaction = async (tx: Transaction) => {
      // 1. Order-based Inbound: Needs specialized Revert & Receive Flow
      if (tx.type === TransactionType.INBOUND && tx.relatedTransactionId) {
          const parentOrder = activeTransactions.find(t => t.id === tx.relatedTransactionId);
          if (!parentOrder) {
              alert("원본 발주 데이터를 찾을 수 없어 수정할 수 없습니다.");
              return;
          }

          if (confirm("입고 내역을 수정하시겠습니까?\n\n수정을 위해 현재 입고 기록을 '취소(삭제)'하고,\n입력했던 내용으로 입고 창을 다시 엽니다.")) {
              try {
                  // Capture Data before revert
                  const quantities: Record<string, number> = {};
                  tx.items.forEach(i => quantities[i.materialId] = i.quantity);
                  const initialData = {
                      quantities,
                      note: tx.note || '',
                      imageUrl: tx.imageUrl,
                      documentUrl: tx.documentUrl
                  };

                  // Revert
                  await revertInboundTransaction(tx.id);

                  // Open Modal with Parent Order & captured data
                  // Simulate partial state for UI consistency
                  const revertedItems = parentOrder.items.map(orderItem => {
                        const inboundItem = tx.items.find(i => i.materialId === orderItem.materialId);
                        if (inboundItem) {
                            return { ...orderItem, receivedQuantity: Math.max(0, (orderItem.receivedQuantity || 0) - inboundItem.quantity) };
                        }
                        return orderItem;
                  });
                  const simulatedOrder = { ...parentOrder, items: revertedItems, status: 'PARTIAL' as const };

                  setSelectedOrderForReceive(simulatedOrder);
                  setReceiveModalInitialData(initialData);

              } catch (e: unknown) {
                  console.error("Edit failed", e);
                  alert(`수정 준비 중 오류 발생: ${e instanceof Error ? e.message : String(e)}`);
              }
          }
      }
      // 2. Standard Transactions (Outbound, Transfer, Manual Inbound, Return)
      else {
          if (confirm("작업 내역을 수정하시겠습니까?\n\n수정을 위해 현재 기록을 '삭제'하고,\n입력했던 내용으로 수정 창을 엽니다.")) {
              try {
                  // Delete original
                  await deleteTransaction(tx.id);
                  // Open modal with existing data
                  setTxModalEditData(tx);
                  setIsTxModalOpen(true);
              } catch (e: unknown) {
                  console.error("Edit failed", e);
                  alert(`오류 발생: ${e instanceof Error ? e.message : String(e)}`);
              }
          }
      }
  };

  // --- Export Handler ---
  const handleExport = async (options: ExportOptions) => {
    try {
      const context: ExportContext = {
        materials: activeMaterials,
        transactions: activeTransactions,
        suppliers: activeSuppliers,
      };
      const preparedData = buildExportData(options, context);
      await downloadExportFile(options, preparedData);
    } catch (error) {
      console.error('Export failed:', error);
      alert(`내보내기 실패: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  return (
    <AppLayout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      isSidebarOpen={isSidebarOpen}
      setIsSidebarOpen={setIsSidebarOpen}
      onOpenNewTransaction={() => { closeAllModals(); setIsTxModalOpen(true); }}
      onOpenTrash={() => { closeAllModals(); setIsTrashBinOpen(true); }}
      onOpenCloud={() => { closeAllModals(); setIsCloudModalOpen(true); }}
      onOpenGuide={() => { closeAllModals(); setIsGuideModalOpen(true); }}
      isCloudConnected={isCloudConnected}
      transactions={activeTransactions}
    >
        {/* Top Bar (Desktop) */}
        {activeTab !== 'manual' && (
            <div className="hidden md:flex justify-between items-center px-4 md:px-6 py-2 w-full shrink-0">
                <nav aria-label="브레드크럼" className="flex items-center gap-2 text-slate-400 text-sm">
                    <button type="button" className="font-medium hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer bg-transparent border-none p-0" onClick={() => setActiveTab('dashboard')}>홈</button>
                    <span aria-hidden="true">/</span>
                    <span className="font-bold text-slate-800 dark:text-slate-100" aria-current="page">{{ dashboard: '대시보드', inventory: '자재 현황', orders: '발주 관리', quantity: '물량 현황', history: '입출고 이력', documents: '성적서 관리', suppliers: '거래처 관리', manual: '사용 매뉴얼', updates: '업데이트 내역' }[activeTab] || activeTab}</span>
                </nav>
                <div className="flex items-center gap-3">
                    <button onClick={() => { closeAllModals(); openBackupModal(); }} className="p-2 text-slate-500 hover:bg-white dark:hover:bg-slate-700 hover:shadow-sm rounded-lg transition-all" title="백업/복구"><Save size={18} /></button>
                    <div className="h-4 w-px bg-slate-300 dark:bg-slate-600 mx-1"></div>
                    <button onClick={() => { closeAllModals(); setIsImportModalOpen(true); }} className="p-2 text-slate-500 hover:bg-white dark:hover:bg-slate-700 hover:shadow-sm rounded-lg transition-all" title="가져오기"><Download size={18} /></button>
                    <button onClick={() => { closeAllModals(); setIsExportModalOpen(true); }} className="p-2 text-slate-500 hover:bg-white dark:hover:bg-slate-700 hover:shadow-sm rounded-lg transition-all" title="내보내기"><Upload size={18} /></button>
                    <div className="h-4 w-px bg-slate-300 dark:bg-slate-600 mx-1"></div>
                    {/* Theme Toggle */}
                    <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg" role="group" aria-label="테마 설정" data-testid="theme-toggle">
                      <button
                        onClick={() => setTheme('light')}
                        className={`p-1.5 rounded-md transition-all ${theme === 'light' ? 'bg-white dark:bg-slate-600 shadow-sm text-brand-500' : 'text-slate-400 hover:text-slate-600'}`}
                        title="라이트 모드"
                        aria-pressed={theme === 'light'}
                      >
                        <Sun size={16} />
                        <span className="sr-only">라이트 모드{theme === 'light' ? ' (현재 선택됨)' : ''}</span>
                      </button>
                      <button
                        onClick={() => setTheme('system')}
                        className={`p-1.5 rounded-md transition-all ${theme === 'system' ? 'bg-white dark:bg-slate-600 shadow-sm text-brand-500' : 'text-slate-400 hover:text-slate-600'}`}
                        title="시스템 설정"
                        aria-pressed={theme === 'system'}
                      >
                        <Monitor size={16} />
                        <span className="sr-only">시스템 설정{theme === 'system' ? ' (현재 선택됨)' : ''}</span>
                      </button>
                      <button
                        onClick={() => setTheme('dark')}
                        className={`p-1.5 rounded-md transition-all ${theme === 'dark' ? 'bg-white dark:bg-slate-600 shadow-sm text-brand-500' : 'text-slate-400 hover:text-slate-600'}`}
                        title="다크 모드"
                        aria-pressed={theme === 'dark'}
                      >
                        <Moon size={16} />
                        <span className="sr-only">다크 모드{theme === 'dark' ? ' (현재 선택됨)' : ''}</span>
                      </button>
                    </div>
                    <div className="h-4 w-px bg-slate-300 dark:bg-slate-600 mx-1"></div>
                    <button onClick={() => setIsGuideModalOpen(true)} className="p-2 text-slate-500 hover:text-blue-600 transition-colors" title="도움말"><BookOpen size={20} /></button>
                </div>
            </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth">
          <Suspense fallback={<div className="flex items-center justify-center h-64" role="status" aria-live="polite"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div><span className="sr-only">로딩 중...</span></div>}>
            {activeTab === 'dashboard' && <Dashboard materials={activeMaterials} transactions={activeTransactions} suppliers={activeSuppliers} onNavigate={setActiveTab} />}
            {activeTab === 'inventory' && (
                <InventoryList 
                materials={activeMaterials} 
                suppliers={activeSuppliers} 
                transactions={activeTransactions}
                onUpdateMaterial={updateMaterial}
                onBatchUpdateMaterials={batchUpdateMaterials}
                onOpenAddMaterial={() => setIsMaterialModalOpen(true)}
                onDeleteMaterial={deleteMaterial}
                onDeleteMaterials={(ids) => ids.forEach(deleteMaterial)}
                onQuickAction={(type, mats) => {
                    setTxModalInitialData({ type, materials: mats });
                    setTxModalEditData(null);
                    setIsTxModalOpen(true);
                }}
                onViewHistory={(mat) => setSelectedMaterialHistory(mat)}
                onRecalculateStock={recalculateAllStocks}
                onAddMaterial={addMaterial}
                />
            )}
            {activeTab === 'orders' && (
                <OrderManagement
                transactions={activeTransactions} 
                materials={activeMaterials} 
                suppliers={activeSuppliers}
                onReceive={receiveOrder}
                onCancel={cancelOrder}
                onDelete={deleteTransaction}
                onRestore={restoreItem.bind(null, 'transaction')}
                onUpdateTransaction={updateTransaction}
                onFileUpload={uploadImage}
                onRevertInbound={revertInboundTransaction} 
                onOpenReceiveModal={(order, initialData) => {
                    setSelectedOrderForReceive(order);
                    setReceiveModalInitialData(initialData || null);
                }}
                />
            )}
            {activeTab === 'history' && (
                <TransactionHistory 
                transactions={activeTransactions} 
                materials={activeMaterials} 
                suppliers={activeSuppliers}
                onUpdateTransaction={updateTransaction}
                onDeleteTransaction={deleteTransaction}
                onDeleteTransactions={batchDeleteTransactions}
                onFileUpload={uploadImage}
                onAddTransaction={(date) => { setTxModalDate(date); setIsTxModalOpen(true); }}
                onEditTransaction={handleEditHistoryTransaction}
                />
            )}
            {activeTab === 'suppliers' && (
                <SupplierManagement 
                suppliers={activeSuppliers} 
                onAdd={addSupplier} 
                onUpdate={updateSupplier}
                onDelete={deleteSupplier}
                />
            )}
            {activeTab === 'documents' && (
                <DocumentManagement 
                transactions={activeTransactions}
                materials={activeMaterials}
                suppliers={activeSuppliers}
                onUpdateTransaction={updateTransaction}
                onFileUpload={uploadImage}
                />
            )}
            {activeTab === 'quantity' && (
              <QuantityStatus
                materials={activeMaterials}
                transactions={activeTransactions}
                onUpdateMaterial={updateMaterial}
              />
            )}
            {activeTab === 'manual' && <Manual />}
            {activeTab === 'updates' && <UpdateLog />}
          </Suspense>
        </div>

        {/* Modals */}
        <TransactionModal 
            isOpen={isTxModalOpen} 
            onClose={() => { setIsTxModalOpen(false); setTxModalInitialData(null); setTxModalEditData(null); setTxModalDate(null); }} 
            materials={activeMaterials} 
            suppliers={activeSuppliers}
            onSubmit={addTransaction}
            initialData={txModalInitialData}
            editModeData={txModalEditData}
            initialDate={txModalDate}
            onFileUpload={uploadImage}
        />

        <OrderReceiveModal 
            isOpen={!!selectedOrderForReceive} 
            onClose={() => { setSelectedOrderForReceive(null); setReceiveModalInitialData(null); }}
            order={selectedOrderForReceive} 
            materials={activeMaterials} 
            onConfirm={receiveOrder} 
            onFileUpload={uploadImage}
            initialData={receiveModalInitialData} 
        />

        <MaterialModal 
            isOpen={isMaterialModalOpen} 
            onClose={() => setIsMaterialModalOpen(false)} 
            suppliers={activeSuppliers}
            onSave={addMaterial}
            materials={activeMaterials} 
        />

        <ImportModal 
            isOpen={isImportModalOpen} 
            onClose={() => setIsImportModalOpen(false)} 
            materials={activeMaterials}
            suppliers={activeSuppliers}
            onImport={importData}
        />

        <ExportModal 
            isOpen={isExportModalOpen} 
            onClose={() => setIsExportModalOpen(false)} 
            onExport={handleExport} 
        />

        <BackupModal
            isOpen={isBackupModalOpen}
            onClose={() => setIsBackupModalOpen(false)}
            onExport={generateBackupData}
            onImport={restoreFromBackup}
            localBackups={cachedLocalBackups}
            onRestoreLocal={restoreFromLocalSnapshot}
            isCloudConnected={isCloudConnected}
            uploadCloudBackup={uploadCloudBackup}
            fetchCloudBackups={fetchCloudBackups}
            restoreCloudBackup={restoreCloudBackup}
        />

        <CloudConnectModal 
            isOpen={isCloudModalOpen} 
            onClose={() => setIsCloudModalOpen(false)} 
            isConnected={isCloudConnected} 
            onConnect={handleCloudConnect}
            onDisconnect={handleCloudDisconnect}
        />

        <TrashBinModal 
            isOpen={isTrashBinOpen} 
            onClose={() => setIsTrashBinOpen(false)} 
            deletedMaterials={deletedMaterials} 
            deletedTransactions={deletedTransactions} 
            deletedSuppliers={deletedSuppliers} 
            onRestore={restoreItem} 
            onPermanentDelete={permanentDelete} 
        />

        <GuideModal 
            isOpen={isGuideModalOpen} 
            onClose={() => setIsGuideModalOpen(false)} 
        />

        <MaterialHistoryModal
            isOpen={!!selectedMaterialHistory}
            onClose={() => setSelectedMaterialHistory(null)}
            material={selectedMaterialHistory}
            transactions={activeTransactions}
            suppliers={activeSuppliers}
            onDeleteTransaction={deleteTransaction}
        />

        <CommandPalette
            isOpen={isCommandPaletteOpen}
            onClose={() => setIsCommandPaletteOpen(false)}
            materials={activeMaterials}
            suppliers={activeSuppliers}
            onNavigate={(tab) => setActiveTab(tab)}
            onAction={(type) => { setIsCommandPaletteOpen(false); setTxModalInitialData({ type, materials: [] }); setTxModalEditData(null); setIsTxModalOpen(true); }}
            onSelectMaterial={(m) => { setIsCommandPaletteOpen(false); setSelectedMaterialHistory(m); }}
        />

        <KeyboardShortcutsModal
            isOpen={isKeyboardShortcutsOpen}
            onClose={() => setIsKeyboardShortcutsOpen(false)}
        />
    </AppLayout>
  );
}
