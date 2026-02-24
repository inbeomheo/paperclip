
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
import type { ExportOptions } from './components/ExportModal';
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

  // --- UI State ---
  // 모바일에서는 자재현황만 표시
  const isMobileScreen = typeof window !== 'undefined' && window.innerWidth < 768;
  const [activeTab, setActiveTab] = useState<'dashboard' | 'inventory' | 'orders' | 'history' | 'suppliers' | 'documents' | 'manual' | 'quantity' | 'updates'>(isMobileScreen ? 'inventory' : 'dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // 모바일 화면에서는 항상 자재현황 탭으로 고정
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768 && activeTab !== 'inventory') {
        setActiveTab('inventory');
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [activeTab]);
  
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
      // Check if focus is on input/textarea (disable shortcuts)
      const target = e.target as HTMLElement;
      const isInputFocused = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;

      // Alt+K or Ctrl+K always work (global shortcuts)
      if ((e.altKey && e.key === 'k') || (e.ctrlKey && e.key === 'k')) {
        e.preventDefault();
        if (e.altKey) setIsCommandPaletteOpen(prev => !prev);
        else {
            setTxModalInitialData(null);
            setTxModalEditData(null);
            setTxModalDate(null);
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
        setTxModalInitialData(null);
        setTxModalEditData(null);
        setTxModalDate(null);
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
          const searchInput = document.querySelector('input[placeholder*="검색"]') as HTMLInputElement;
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
  }, []); // 빈 의존성 - ref 사용으로 항상 최신 상태 참조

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

  // --- Export Handler (async로 변경 - XLSX 동적 import 지원) ---
  const handleExport = async (options: ExportOptions) => {
    const { type, startDate, endDate, filename, selectedColumns, expandItems, format = 'csv' } = options;
    
    const escapeCsv = (str: unknown) => {
      if (str === null || str === undefined) return '';
      const stringValue = String(str);
      if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }
      return stringValue;
    };

    let csvContent = "\uFEFF"; 
    let headerLabels: string[] = [];
    let rows: string[][] = [];

    // --- Type 1: Inventory Status (With Statistics) ---
    if (type === 'inventory') {
      // 1. Calculate Stats
      const statsMap = new Map<string, { in: number, out: number, pending: number }>();
      
      activeTransactions.forEach(t => {
          if (t.status === 'CANCELLED') return;
          t.items.forEach(item => {
              if (!statsMap.has(item.materialId)) {
                  statsMap.set(item.materialId, { in: 0, out: 0, pending: 0 });
              }
              const stat = statsMap.get(item.materialId)!;
              if (t.type === TransactionType.INBOUND || t.type === TransactionType.RETURN) {
                  stat.in += item.quantity;
              } else if (t.type === TransactionType.OUTBOUND) {
                  stat.out += item.quantity;
              } else if (t.type === TransactionType.ORDER && t.status !== 'COMPLETED') {
                  const received = item.receivedQuantity || 0;
                  stat.pending += Math.max(0, item.quantity - received);
              }
          });
      });

      const inventoryMap: Record<string, { label: string, getValue: (m: Material) => string | number | undefined }> = {
        'Name': { label: '품목명', getValue: m => m.name },
        'Category': { label: '카테고리', getValue: m => m.category },
        'Spec': { label: '규격', getValue: m => m.spec },
        'Unit': { label: '단위', getValue: m => m.unit },
        'Quantity': { label: '현재고(Stock)', getValue: m => m.quantity },
        'TotalIn': { label: '총 입고(In)', getValue: m => statsMap.get(m.id)?.in || 0 },
        'TotalOut': { label: '총 출고(Out)', getValue: m => statsMap.get(m.id)?.out || 0 },
        'TotalPending': { label: '입고 대기', getValue: m => statsMap.get(m.id)?.pending || 0 },
        'MinStock': { label: '최소재고', getValue: m => m.minStockLevel },
        'MaxStock': { label: '목표재고', getValue: m => m.maxStockLevel },
        'Location': { label: '위치', getValue: m => m.location },
        'Supplier': { label: '기본거래처', getValue: m => activeSuppliers.find(s => s.id === m.defaultSupplierId)?.name || '' },
        'Note': { label: '비고', getValue: m => m.note }
      };

      const columns = selectedColumns && selectedColumns.length > 0 ? selectedColumns : Object.keys(inventoryMap);
      headerLabels = columns.map((col: string) => inventoryMap[col]?.label || col);
      
      rows = activeMaterials.map(m => {
        return columns.map((col: string) => escapeCsv(inventoryMap[col]?.getValue(m)));
      });

    } 
    // --- Type 2: Project Usage ---
    else if (type === 'project') {
        const projectStats: Record<string, (string | number)[]> = {}; // Key: "ProjectName-MaterialId"
        
        let filteredTransactions = activeTransactions.filter(t => t.type === TransactionType.OUTBOUND && t.projectName);
        
        if (startDate) filteredTransactions = filteredTransactions.filter(t => t.date >= startDate);
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            filteredTransactions = filteredTransactions.filter(t => new Date(t.date) <= end);
        }

        filteredTransactions.forEach(tx => {
            if(!tx.projectName) return;
            tx.items.forEach(item => {
                const key = `${tx.projectName}-${item.materialId}`;
                if (!projectStats[key]) {
                    const mat = activeMaterials.find(m => m.id === item.materialId);
                    projectStats[key] = [
                        tx.projectName, // Project
                        mat?.name || '미등록', // ItemName
                        mat?.spec || '', // ItemSpec
                        mat?.category || '', // Category
                        0, // TotalUsed
                        mat?.unit || '', // Unit
                        '' // LastDate
                    ];
                }
                (projectStats[key][4] as number) += item.quantity; // Add Qty
                
                // Update Last Date
                if (!projectStats[key][6] || tx.date > projectStats[key][6]) {
                    projectStats[key][6] = tx.date.split('T')[0];
                }
            });
        });

        // Map Keys to Columns
        const projectMap: Record<string, { label: string, index: number }> = {
            'Project': { label: '현장명', index: 0 },
            'ItemName': { label: '품목명', index: 1 },
            'ItemSpec': { label: '규격', index: 2 },
            'Category': { label: '카테고리', index: 3 },
            'TotalUsed': { label: '총 사용량', index: 4 },
            'Unit': { label: '단위', index: 5 },
            'LastDate': { label: '최근 작업일', index: 6 }
        };

        const columns = selectedColumns && selectedColumns.length > 0 ? selectedColumns : Object.keys(projectMap);
        headerLabels = columns.map((col: string) => projectMap[col]?.label || col);

        rows = Object.values(projectStats).map(rowArray => {
            return columns.map((col: string) => escapeCsv(rowArray[projectMap[col]?.index]));
        });

    }
    // --- Type 3: History ---
    else {
      let filteredTransactions = activeTransactions;
      if (startDate) filteredTransactions = filteredTransactions.filter(t => t.date >= startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filteredTransactions = filteredTransactions.filter(t => new Date(t.date) <= end);
      }

      if (expandItems) {
          const historyMap: Record<string, string> = {
              'Date': '날짜', 'Type': '구분', 'Status': '상태', 'ItemName': '품목명', 'ItemSpec': '규격', 
              'Quantity': '수량', 'Unit': '단위', 'Target': '현장/거래처/위치', 'Note': '메모', 'HeatNo': 'Heat No.'
          };
          
          const columns = selectedColumns && selectedColumns.length > 0 ? selectedColumns : Object.keys(historyMap);
          headerLabels = columns.map((col: string) => historyMap[col] || col);
          
          rows = [];
          filteredTransactions.forEach(t => {
              const commonData: Record<string, string> = {
                  'Date': new Date(t.date).toLocaleString(),
                  'Type': t.type,
                  'Status': t.status || (t.type === '발주' ? 'PENDING' : 'COMPLETED'),
                  'Target': t.projectName || t.targetLocation || (t.supplierId ? activeSuppliers.find(s => s.id === t.supplierId)?.name : '') || '',
                  'Note': t.note || '',
                  'HeatNo': t.metadata?.heatNumbers?.join(', ') || ''
              };

              t.items.forEach(item => {
                  const m = activeMaterials.find(mat => mat.id === item.materialId);
                  const rowData: Record<string, string | number> = {
                      ...commonData,
                      'ItemName': m?.name || '미등록',
                      'ItemSpec': m?.spec || '',
                      'Quantity': item.quantity,
                      'Unit': m?.unit || ''
                  };
                  rows.push(columns.map(col => escapeCsv(rowData[col])));
              });
          });

      } else {
          // Compact View (Standard)
          // Simplified implementation for brevity as Expanded is preferred for analysis
          const historyMap: Record<string, { label: string, getValue: (t: Transaction) => string | number }> = {
            'Date': { label: '날짜', getValue: t => new Date(t.date).toLocaleString() },
            'Type': { label: '구분', getValue: t => t.type },
            'Status': { label: '상태', getValue: t => t.status || (t.type === '발주' ? 'PENDING' : 'COMPLETED') },
            'Target': { label: '현장/거래처/위치', getValue: t => t.projectName || t.targetLocation || (t.supplierId ? activeSuppliers.find(s => s.id === t.supplierId)?.name : '') || '' },
            'Items': { label: '품목 내역', getValue: t => t.items.map(i => {
                const m = activeMaterials.find(mat => mat.id === i.materialId);
                return `${m?.name || '미등록'}(${i.quantity})`;
            }).join('; ') },
            'Note': { label: '메모', getValue: t => t.note || '' },
            'HeatNo': { label: 'Heat No.', getValue: t => t.metadata?.heatNumbers?.join(', ') || '' }
          };

          const columns = selectedColumns && selectedColumns.length > 0 ? selectedColumns : Object.keys(historyMap).filter(k => k !== 'ItemName' && k !== 'ItemSpec' && k !== 'Quantity' && k !== 'Unit'); // Filter out item specifics
          headerLabels = columns.map((col: string) => historyMap[col]?.label || col);

          rows = filteredTransactions.map(t => {
            return columns.map((col: string) => escapeCsv(historyMap[col]?.getValue(t)));
          });
      }
    }

    // Excel 내보내기 (동적 import로 번들 최적화)
    if (format === 'xlsx') {
      // rows에서 escapeCsv 처리된 값들을 원본으로 되돌리기 위해 rawRows 사용
      const rawRows = rows.map(row => row.map(cell => {
        // 따옴표로 감싸진 값의 경우 원본으로
        if (typeof cell === 'string' && cell.startsWith('"') && cell.endsWith('"')) {
          return cell.slice(1, -1).replace(/""/g, '"');
        }
        return cell;
      }));

      // ExcelJS 동적 import - Excel 내보내기 시에만 로드
      const ExcelJS = await import('exceljs');
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Sheet1');

      // 헤더 추가
      worksheet.addRow(headerLabels);

      // 데이터 추가
      rawRows.forEach(row => {
        worksheet.addRow(row);
      });

      // 열 너비 자동 조정
      worksheet.columns.forEach((column, colIndex) => {
        const maxLength = Math.max(
          headerLabels[colIndex]?.length || 0,
          ...rawRows.map(row => String(row[colIndex] || '').length)
        );
        column.width = Math.min(maxLength + 2, 50);
      });

      // 파일 다운로드
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = document.createElement('a');
      const xlsxUrl = URL.createObjectURL(blob);
      link.href = xlsxUrl;
      link.download = `${filename || 'export'}.xlsx`;
      link.click();
      // 메모리 누수 방지
      setTimeout(() => URL.revokeObjectURL(xlsxUrl), 100);
    } else {
      // CSV 내보내기
      let csvContent = "\uFEFF";
      csvContent += headerLabels.join(',') + '\n';
      rows.forEach(row => {
        csvContent += row.join(',') + '\n';
      });

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `${filename || 'export'}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      // 메모리 누수 방지
      setTimeout(() => URL.revokeObjectURL(url), 100);
    }
  };

  return (
    <AppLayout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      isSidebarOpen={isSidebarOpen}
      setIsSidebarOpen={setIsSidebarOpen}
      onOpenNewTransaction={() => { setTxModalInitialData(null); setTxModalEditData(null); setTxModalDate(null); setIsTxModalOpen(true); }}
      onOpenTrash={() => setIsTrashBinOpen(true)}
      onOpenCloud={() => setIsCloudModalOpen(true)}
      onOpenGuide={() => setIsGuideModalOpen(true)}
      isCloudConnected={isCloudConnected}
      transactions={activeTransactions}
    >
        {/* Top Bar (Desktop) */}
        {activeTab !== 'manual' && (
            <div className="hidden md:flex justify-between items-center px-4 md:px-6 py-2 w-full shrink-0">
                <div className="flex items-center gap-2 text-slate-400 text-sm">
                    <span className="font-medium hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer" onClick={() => setActiveTab('dashboard')}>홈</span>
                    <span>/</span>
                    <span className="font-bold text-slate-800 dark:text-slate-100">{{ dashboard: '대시보드', inventory: '자재 현황', orders: '발주 관리', quantity: '물량 현황', history: '입출고 이력', documents: '성적서 관리', suppliers: '거래처 관리', manual: '사용 매뉴얼', updates: '업데이트 내역' }[activeTab] || activeTab}</span>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={openBackupModal} className="p-2 text-slate-500 hover:bg-white dark:hover:bg-slate-700 hover:shadow-sm rounded-lg transition-all" title="백업/복구"><Save size={18} /></button>
                    <div className="h-4 w-px bg-slate-300 dark:bg-slate-600 mx-1"></div>
                    <button onClick={() => setIsImportModalOpen(true)} className="p-2 text-slate-500 hover:bg-white dark:hover:bg-slate-700 hover:shadow-sm rounded-lg transition-all" title="가져오기"><Download size={18} /></button>
                    <button onClick={() => setIsExportModalOpen(true)} className="p-2 text-slate-500 hover:bg-white dark:hover:bg-slate-700 hover:shadow-sm rounded-lg transition-all" title="내보내기"><Upload size={18} /></button>
                    <div className="h-4 w-px bg-slate-300 dark:bg-slate-600 mx-1"></div>
                    {/* Theme Toggle */}
                    <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg" data-testid="theme-toggle">
                      <button
                        onClick={() => setTheme('light')}
                        className={`p-1.5 rounded-md transition-all ${theme === 'light' ? 'bg-white dark:bg-slate-600 shadow-sm text-brand-500' : 'text-slate-400 hover:text-slate-600'}`}
                        title="라이트 모드"
                      >
                        <Sun size={16} />
                      </button>
                      <button
                        onClick={() => setTheme('system')}
                        className={`p-1.5 rounded-md transition-all ${theme === 'system' ? 'bg-white dark:bg-slate-600 shadow-sm text-brand-500' : 'text-slate-400 hover:text-slate-600'}`}
                        title="시스템 설정"
                      >
                        <Monitor size={16} />
                      </button>
                      <button
                        onClick={() => setTheme('dark')}
                        className={`p-1.5 rounded-md transition-all ${theme === 'dark' ? 'bg-white dark:bg-slate-600 shadow-sm text-brand-500' : 'text-slate-400 hover:text-slate-600'}`}
                        title="다크 모드"
                      >
                        <Moon size={16} />
                      </button>
                    </div>
                    <div className="h-4 w-px bg-slate-300 dark:bg-slate-600 mx-1"></div>
                    <button onClick={() => setIsGuideModalOpen(true)} className="p-2 text-slate-500 hover:text-blue-600 transition-colors" title="도움말"><BookOpen size={20} /></button>
                </div>
            </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth">
          <Suspense fallback={<div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div></div>}>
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
