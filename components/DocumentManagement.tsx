
import React, { useState, useMemo, useRef } from 'react';
import { Transaction, Material, Supplier, TransactionType } from '../types';
import {
  FileText, Search, Calendar, Filter, CheckSquare, Square,
  Upload, ExternalLink, Download, Clock, Package, Users,
  CheckCircle2, AlertCircle, Loader2, X, Trash2, ArrowRight, ListFilter, Sparkles, Tag, Building2, SearchCode, RefreshCw, LayoutGrid, List, ChevronDown, ChevronUp
} from 'lucide-react';
import { analyzeTestReport } from '../services/geminiService';
import { withRetry, getErrorMessage } from '../utils';
import HighlightText from './ui/HighlightText';
import { useMaterialMap } from '../hooks/useMaterialMap';
import { useSupplierMap } from '../hooks/useSupplierMap';

interface DocumentManagementProps {
  transactions: Transaction[];
  materials: Material[];
  suppliers: Supplier[];
  onUpdateTransaction: (id: string, updates: Partial<Transaction>) => void;
  onFileUpload?: (file: File) => Promise<string>;
}

type ViewMode = 'library' | 'quick-reg' | 'unregistered';
type DisplayType = 'grid' | 'table';

// Expandable Heat Number List Component
const HeatNumberList = ({ numbers, searchTerm }: { numbers: string[], searchTerm: string }) => {
    const [expanded, setExpanded] = useState(false);

    if (!numbers || numbers.length === 0) {
        return <span className="text-slate-300 dark:text-slate-600 text-[11px]">미등록</span>;
    }

    const isSearching = !!searchTerm;
    const LIMIT = 10;

    // Always show all if searching, otherwise respect expansion state
    const shouldTruncate = !isSearching && !expanded && numbers.length > LIMIT;
    const displayNumbers = shouldTruncate ? numbers.slice(0, LIMIT) : numbers;
    const remaining = numbers.length - LIMIT;

    return (
        <div className="flex flex-col items-start gap-1.5 w-full">
            <div className="flex flex-wrap gap-1 max-h-[120px] overflow-y-auto custom-scrollbar w-full">
                {displayNumbers.map((hn, idx) => (
                    <span key={idx} className="bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold break-all border border-blue-100 dark:border-blue-800">
                        <HighlightText text={hn} term={searchTerm} />
                    </span>
                ))}
            </div>
            {!isSearching && numbers.length > LIMIT && (
                <button
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setExpanded(!expanded); }}
                    className="text-[10px] font-bold text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1 bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded-full border border-slate-200/60 dark:border-slate-600 hover:border-blue-200 dark:hover:border-blue-800 transition-colors"
                >
                    {expanded ? (
                        <>접기 <ChevronUp size={10} /></>
                    ) : (
                        <>+{remaining}개 더보기 <ChevronDown size={10} /></>
                    )}
                </button>
            )}
        </div>
    );
};

const DocumentManagement: React.FC<DocumentManagementProps> = ({
  transactions,
  materials,
  suppliers,
  onUpdateTransaction,
  onFileUpload
}) => {
  const materialMap = useMaterialMap(materials);
  const supplierMap = useSupplierMap(suppliers);

  const [viewMode, setViewMode] = useState<ViewMode>('library');
  const [displayType, setDisplayType] = useState<DisplayType>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [heatSearchTerm, setHeatSearchTerm] = useState('');
  const [targetDate, setTargetDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedTxIds, setSelectedTxIds] = useState<Set<string>>(new Set());
  const [isUploading, setIsUploading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // Item Expansion State
  const [expandedTxIds, setExpandedTxIds] = useState<Set<string>>(new Set());
  
  // 파일 교체(수정)을 위한 상태
  const [replacingId, setReplacingId] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getMaterialName = (id: string) => materialMap.get(id)?.name || '미등록';
  const getSupplierName = (id?: string) => (id ? supplierMap.get(id)?.name : undefined) || '-';

  const toggleItemExpand = (id: string) => {
      setExpandedTxIds(prev => {
          const next = new Set(prev);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
      });
  };

  const reportTransactions = useMemo(() => {
    return transactions
      .filter(t => !!t.documentUrl && !t.deletedAt)
      .filter(t => {
        const term = searchTerm.toLowerCase();
        const heatTerm = heatSearchTerm.toLowerCase();
        
        const matMatch = t.items.some(i => {
            const m = materialMap.get(i.materialId);
            if (!m) return false;
            return m.name.toLowerCase().includes(term) || m.spec.toLowerCase().includes(term);
        });
        const supMatch = getSupplierName(t.supplierId).toLowerCase().includes(term);
        
        const heatMatch = !heatTerm || (t.metadata?.heatNumbers?.some(hn => hn.toLowerCase().includes(heatTerm)));
        
        return (matMatch || supMatch) && heatMatch;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, searchTerm, heatSearchTerm, materials]);

  const unregisteredTransactions = useMemo(() => {
    return transactions
      .filter(t => t.type === TransactionType.INBOUND && !t.documentUrl && !t.deletedAt)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions]);

  const inboundForDate = useMemo(() => {
    return transactions
      .filter(t => t.type === TransactionType.INBOUND && !t.deletedAt)
      .filter(t => {
          const txDate = new Date(t.date).toISOString().split('T')[0];
          return txDate === targetDate;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, targetDate]);

  const currentDisplayList = viewMode === 'unregistered' ? unregisteredTransactions : inboundForDate;

  const toggleSelection = (id: string) => {
    setSelectedTxIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedTxIds.size === currentDisplayList.length) setSelectedTxIds(new Set());
    else setSelectedTxIds(new Set(currentDisplayList.map(t => t.id)));
  };

  // URL을 Base64로 변환하는 헬퍼 함수
  const urlToBase64 = async (url: string): Promise<string> => {
      try {
          const response = await fetch(url, { mode: 'cors', cache: 'no-store' }); 
          if (!response.ok) {
              if (response.status === 403 || response.status === 401) throw new Error("ACCESS_DENIED");
              throw new Error(`HTTP_${response.status}`);
          }
          const blob = await response.blob();
          if (blob.size > 80 * 1024 * 1024) throw new Error("FILE_TOO_LARGE");

          return new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onloadend = () => {
                  const result = reader.result as string;
                  if (result) resolve(result);
                  else reject(new Error("EMPTY_RESULT"));
              };
              reader.onerror = () => reject(new Error("READER_ERROR"));
              reader.readAsDataURL(blob);
          });
      } catch (e: unknown) {
          console.error("File download/convert error:", e);
          const err = e instanceof Error ? e : new Error(String(e));
          if (err.message === "ACCESS_DENIED") throw err;
          if (err.message === "FILE_TOO_LARGE") throw err;
          if (err.name === 'TypeError' && (err.message === 'Failed to fetch' || err.message.includes('NetworkError'))) throw new Error("CORS_ERROR");
          throw new Error(`DOWNLOAD_FAILED: ${err.message}`);
      }
  };

  const handleRunAiAnalysis = async (tx: Transaction) => {
      if (!tx.documentUrl) return;
      setAnalyzingId(tx.id);
      setRetryCount(0);

      try {
          // 파일 데이터 준비 (재시도 적용)
          let fileData = tx.documentUrl;
          if (tx.documentUrl.startsWith('http')) {
              fileData = await withRetry(
                  () => urlToBase64(tx.documentUrl!),
                  {
                      maxRetries: 2,
                      initialDelayMs: 1000,
                      retryableErrors: ['CORS_ERROR', 'NETWORK_ERROR', 'Failed to fetch'],
                      onRetry: (attempt) => setRetryCount(attempt),
                  }
              );
          }

          // AI 분석 실행 (재시도 적용)
          const result = await withRetry(
              () => analyzeTestReport(fileData, 'application/pdf'),
              {
                  maxRetries: 3,
                  initialDelayMs: 2000,
                  maxDelayMs: 15000,
                  retryableErrors: ['RATE_LIMIT', 'SERVER_ERROR', 'TIMEOUT', 'NETWORK_ERROR'],
                  onRetry: (attempt, error, nextDelay) => {
                      setRetryCount(attempt);
                      console.log(`AI 분석 재시도 ${attempt}/3 (${nextDelay}ms 후): ${error.message}`);
                  },
              }
          );

          onUpdateTransaction(tx.id, {
              metadata: {
                  ...(tx.metadata || {}),
                  heatNumbers: result.heatNumbers,
                  isAIAnalyzed: true
              }
          });
      } catch (e: unknown) {
          console.error("AI Analysis Failed:", e);
          const userMessage = getErrorMessage(e instanceof Error ? e : String(e), 'ai');
          alert(userMessage);
      } finally {
          setAnalyzingId(null);
          setRetryCount(0);
      }
  };

  const handleReplaceClick = (id: string) => {
      setReplacingId(id);
      fileInputRef.current?.click();
  };

  const handleDeleteDocument = (id: string) => {
      if (window.confirm("성적서를 삭제하시겠습니까?\n(파일만 제거되며 입고 내역은 유지됩니다)")) {
          onUpdateTransaction(id, { 
              documentUrl: null, 
              metadata: undefined 
          });
      }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || (!replacingId && selectedTxIds.size === 0)) {
        setReplacingId(null);
        return;
    }

    if (file.type !== 'application/pdf') {
        alert('성적서는 PDF 파일만 업로드 가능합니다.');
        setReplacingId(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
    }

    setIsUploading(true);
    try {
        let url: string;
        if (onFileUpload) {
            url = await onFileUpload(file);
        } else {
            url = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result as string);
                reader.readAsDataURL(file);
            });
        }

        if (replacingId) {
            onUpdateTransaction(replacingId, { 
                documentUrl: url,
                metadata: undefined, 
            });
            alert("성적서가 교체되었습니다. 필요시 다시 AI 분석을 실행해주세요.");
        } else {
            for (const id of selectedTxIds) {
                onUpdateTransaction(id, { documentUrl: url });
            }
            alert(`${selectedTxIds.size}건의 품목에 성적서가 일괄 등록되었습니다.`);
            setSelectedTxIds(new Set());
            setViewMode('library');
        }
    } catch (error) {
        console.error("Upload failed", error);
        alert("업로드 중 오류가 발생했습니다.");
    } finally {
        setIsUploading(false);
        setReplacingId(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const openDocument = (url: string) => {
      window.open(url, '_blank');
  };

  return (
    <div className="p-4 md:p-6 space-y-6 pb-20 lg:pb-4 bg-slate-50 dark:bg-slate-900 animate-fade-in">

      {/* Header */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700">
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
          <div>
            <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-3">
              <FileText className="text-red-500" size={32} />
              성적서 관리 시스템
              <span className="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-[10px] font-bold px-2 py-0.5 rounded-full ml-1">Advanced AI</span>
            </h2>
            <p className="text-slate-500 dark:text-slate-400 mt-1">품질 보증서 및 자재 성적서 통합 보관함</p>
          </div>
          
          <div className="flex flex-wrap gap-3 w-full xl:w-auto">
             {viewMode === 'library' && (
                 <div className="flex bg-slate-100 dark:bg-slate-700 p-1 rounded-xl">
                     <button
                        onClick={() => setDisplayType('table')}
                        className={`p-2 rounded-lg transition-all ${displayType === 'table' ? 'bg-white dark:bg-slate-600 text-slate-800 dark:text-slate-100 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
                        title="리스트 뷰"
                     >
                         <List size={20} />
                     </button>
                     <button
                        onClick={() => setDisplayType('grid')}
                        className={`p-2 rounded-lg transition-all ${displayType === 'grid' ? 'bg-white dark:bg-slate-600 text-slate-800 dark:text-slate-100 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
                        title="그리드 뷰"
                     >
                         <LayoutGrid size={20} />
                     </button>
                 </div>
             )}

             <div className="flex bg-slate-100 dark:bg-slate-700 p-1 rounded-xl overflow-x-auto no-scrollbar flex-1 xl:flex-none">
                <button
                    onClick={() => { setViewMode('library'); setSelectedTxIds(new Set()); }}
                    className={`flex-1 xl:flex-none px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${viewMode === 'library' ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-slate-100 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
                >
                    보관함 ({reportTransactions.length})
                </button>
                <button
                    onClick={() => { setViewMode('unregistered'); setSelectedTxIds(new Set()); }}
                    className={`flex-1 xl:flex-none px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap flex items-center justify-center gap-2 ${viewMode === 'unregistered' ? 'bg-white dark:bg-slate-600 text-red-600 dark:text-red-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
                >
                    미등록 전체
                    {unregisteredTransactions.length > 0 && (
                        <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full min-w-[1.2rem]">{unregisteredTransactions.length}</span>
                    )}
                </button>
                <button
                    onClick={() => { setViewMode('quick-reg'); setSelectedTxIds(new Set()); }}
                    className={`flex-1 xl:flex-none px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap flex items-center justify-center gap-2 ${viewMode === 'quick-reg' ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
                >
                    <Calendar size={16} />
                    날짜별 등록
                </button>
             </div>
          </div>
        </div>
      </div>

      {viewMode === 'library' ? (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-[2]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                <input
                    type="text"
                    placeholder="자재명, 규격, 거래처 검색..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200/60 dark:border-slate-600 bg-white dark:bg-slate-800 dark:text-slate-100 shadow-sm focus:ring-2 focus:ring-red-500 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
            </div>
            <div className="relative flex-1">
                <SearchCode className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                <input
                    type="text"
                    placeholder="Heat/Lot No. 검색..."
                    value={heatSearchTerm}
                    onChange={(e) => setHeatSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200/60 dark:border-slate-600 bg-white dark:bg-slate-800 dark:text-slate-100 shadow-sm focus:ring-2 focus:ring-red-500 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
            </div>
          </div>

          {displayType === 'grid' ? (
              // GRID VIEW
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                 {reportTransactions.map(tx => {
                   const isExpanded = expandedTxIds.has(tx.id);
                   const ITEM_LIMIT = 3;
                   const visibleItems = isExpanded ? tx.items : tx.items.slice(0, ITEM_LIMIT);
                   const remainingItems = tx.items.length - ITEM_LIMIT;

                   return (
                   <div key={tx.id} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 shadow-sm hover:shadow-md transition-all group overflow-hidden flex flex-col">
                      <div className="p-4 bg-red-50/50 dark:bg-red-900/20 border-b border-red-50 dark:border-red-900/30 flex justify-between items-start">
                         <div className="flex items-center gap-2">
                            <div className="p-2 bg-white dark:bg-slate-700 rounded-lg shadow-sm text-red-500">
                               <FileText size={20} />
                            </div>
                            <div className="flex flex-col">
                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                    {new Date(tx.date).toLocaleDateString()}
                                </div>
                                {tx.metadata?.isAIAnalyzed && (
                                    <span className="text-[9px] text-blue-600 dark:text-blue-400 font-black flex items-center gap-0.5"><Sparkles size={8}/> AI ANALYZED</span>
                                )}
                            </div>
                         </div>
                         <button
                            onClick={() => openDocument(tx.documentUrl!)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                         >
                            <ExternalLink size={16} />
                         </button>
                      </div>

                      <div className="p-4 flex-1 space-y-3">
                         <div className="font-bold text-slate-800 dark:text-slate-100 leading-tight text-sm">
                            <ul className="list-disc pl-4 space-y-1">
                                {visibleItems.map((i, idx) => {
                                    const mat = materialMap.get(i.materialId);
                                    return <li key={idx} className="truncate"><HighlightText text={mat ? `${mat.name} (${mat.spec})` : '미등록'} term={searchTerm} /></li>;
                                })}
                            </ul>
                            {tx.items.length > ITEM_LIMIT && (
                                <button
                                    onClick={() => toggleItemExpand(tx.id)}
                                    className="text-xs text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 mt-1 flex items-center gap-1 font-medium pl-4"
                                >
                                    {isExpanded ? (
                                        <>접기 <ChevronUp size={10} /></>
                                    ) : (
                                        <>외 {remainingItems}건 더보기 <ChevronDown size={10} /></>
                                    )}
                                </button>
                            )}
                         </div>

                         <div className="space-y-1.5 bg-slate-50 dark:bg-slate-700/50 p-3 rounded-xl border border-slate-200/60 dark:border-slate-700">
                            <div className="flex flex-col gap-1">
                                <span className="text-slate-400 flex items-center gap-1 text-[11px]"><Tag size={10}/> Heat / Lot Numbers</span>
                                <HeatNumberList numbers={tx.metadata?.heatNumbers || []} searchTerm={heatSearchTerm} />
                            </div>
                         </div>

                         <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
                            <Users size={12} className="shrink-0" />
                            <span className="truncate"><HighlightText text={getSupplierName(tx.supplierId)} term={searchTerm} /></span>
                         </div>
                      </div>

                      <div className="p-3 border-t border-slate-200/60 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-700/30 flex gap-2">
                         <button
                            disabled={analyzingId === tx.id}
                            onClick={() => handleRunAiAnalysis(tx)}
                            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${tx.metadata?.isAIAnalyzed ? 'bg-slate-100 dark:bg-slate-700 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600' : 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/50'}`}
                         >
                            {analyzingId === tx.id ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                            {analyzingId === tx.id
                                ? (retryCount > 0 ? `재시도 ${retryCount}/3...` : '분석 중...')
                                : (tx.metadata?.isAIAnalyzed ? '재분석' : 'AI 분석')}
                         </button>

                         <div className="flex gap-1">
                            <button
                                onClick={() => handleReplaceClick(tx.id)}
                                disabled={isUploading}
                                className="px-3 py-2 bg-white dark:bg-slate-700 border border-slate-200/60 dark:border-slate-600 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-200 dark:hover:border-blue-800 transition-all flex items-center justify-center"
                                title="파일 교체"
                            >
                                <RefreshCw size={14} />
                            </button>
                            <button
                                onClick={() => handleDeleteDocument(tx.id)}
                                className="px-3 py-2 bg-white dark:bg-slate-700 border border-slate-200/60 dark:border-slate-600 rounded-lg text-slate-400 hover:bg-red-50 dark:hover:bg-red-900/30 hover:text-red-600 hover:border-red-200 dark:hover:border-red-800 transition-all flex items-center justify-center"
                                title="삭제"
                            >
                                <Trash2 size={14} />
                            </button>
                         </div>
                      </div>
                   </div>
                 );
                 })}
              </div>
          ) : (
              // TABLE VIEW
              <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700 overflow-hidden">
                  <div className="overflow-auto max-h-[calc(100vh-330px)]">
                      <table className="w-full text-left border-collapse">
                          <thead className="bg-slate-50/80 dark:bg-slate-700/80 backdrop-blur sticky top-0 z-30 border-b-2 border-slate-200/60 dark:border-slate-600">
                              <tr>
                                  <th className="p-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-24 border-r border-slate-200/60 dark:border-slate-700">날짜</th>
                                  <th className="p-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-32 border-r border-slate-200/60 dark:border-slate-700">상태</th>
                                  <th className="p-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider min-w-[250px] border-r border-slate-200/60 dark:border-slate-700">품목 내역</th>
                                  <th className="p-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-64 border-r border-slate-200/60 dark:border-slate-700">Heat / Lot 번호</th>
                                  <th className="p-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-40 border-r border-slate-200/60 dark:border-slate-700">거래처</th>
                                  <th className="p-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-48 text-center">관리</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/60 dark:divide-slate-700 text-sm">
                              {reportTransactions.map(tx => {
                                  const isExpanded = expandedTxIds.has(tx.id);
                                  const ITEM_LIMIT = 5;
                                  const visibleItems = isExpanded ? tx.items : tx.items.slice(0, ITEM_LIMIT);
                                  const remainingItems = tx.items.length - ITEM_LIMIT;

                                  return (
                                  <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors group bg-white dark:bg-slate-800">
                                      <td className="p-4 font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap align-top border-r border-slate-200/60 dark:border-slate-700">
                                          {new Date(tx.date).toLocaleDateString()}
                                      </td>
                                      <td className="p-4 align-top border-r border-slate-200/60 dark:border-slate-700">
                                          {tx.metadata?.isAIAnalyzed ? (
                                              <span className="inline-flex items-center gap-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-2 py-1 rounded text-[10px] font-bold border border-blue-200 dark:border-blue-800">
                                                  <Sparkles size={10} /> AI 분석됨
                                              </span>
                                          ) : (
                                              <span className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-2 py-1 rounded text-[10px] font-bold border border-slate-200/60 dark:border-slate-600">
                                                  미분석
                                              </span>
                                          )}
                                      </td>
                                      <td className="p-4 align-top border-r border-slate-200/60 dark:border-slate-700">
                                          <div className="flex flex-col gap-1">
                                              {visibleItems.map((i, idx) => {
                                                  const mat = materialMap.get(i.materialId);
                                                  const name = mat ? mat.name : '미등록';
                                                  const spec = mat ? mat.spec : '';
                                                  const isMatch = searchTerm && (name.toLowerCase().includes(searchTerm.toLowerCase()) || spec.toLowerCase().includes(searchTerm.toLowerCase()));

                                                  return (
                                                      <div key={idx} className={`flex items-baseline gap-2 ${isMatch ? 'text-blue-700 dark:text-blue-400 font-bold' : 'text-slate-700 dark:text-slate-200'}`}>
                                                          <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-500 shrink-0 self-center"></span>
                                                          <span className="font-medium"><HighlightText text={name} term={searchTerm} /></span>
                                                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono"><HighlightText text={spec} term={searchTerm} /></span>
                                                          <span className="text-xs text-slate-400">({i.quantity}{mat?.unit})</span>
                                                      </div>
                                                  );
                                              })}
                                              {tx.items.length > ITEM_LIMIT && (
                                                  <button
                                                      onClick={() => toggleItemExpand(tx.id)}
                                                      className="text-xs text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 mt-1 flex items-center gap-1 font-medium w-fit"
                                                  >
                                                      {isExpanded ? (
                                                          <>접기 <ChevronUp size={10} /></>
                                                      ) : (
                                                          <>+{remainingItems}개 더보기 <ChevronDown size={10} /></>
                                                      )}
                                                  </button>
                                              )}
                                          </div>
                                      </td>
                                      <td className="p-4 align-top border-r border-slate-200/60 dark:border-slate-700">
                                          <HeatNumberList numbers={tx.metadata?.heatNumbers || []} searchTerm={heatSearchTerm} />
                                      </td>
                                      <td className="p-4 align-top text-slate-600 dark:text-slate-300 border-r border-slate-200/60 dark:border-slate-700">
                                          <HighlightText text={getSupplierName(tx.supplierId)} term={searchTerm} />
                                      </td>
                                      <td className="p-4 align-top text-center">
                                          <div className="flex items-center justify-center gap-2">
                                               <button
                                                  disabled={analyzingId === tx.id}
                                                  onClick={() => handleRunAiAnalysis(tx)}
                                                  className={`p-2 rounded-lg transition-colors border ${tx.metadata?.isAIAnalyzed ? 'bg-white dark:bg-slate-700 border-slate-200/60 dark:border-slate-700 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-200 dark:hover:border-blue-800' : 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50'}`}
                                                  title={analyzingId === tx.id
                                                      ? (retryCount > 0 ? `재시도 중 (${retryCount}/3)` : '분석 중...')
                                                      : (tx.metadata?.isAIAnalyzed ? 'AI 재분석' : 'AI 분석 실행')}
                                               >
                                                  {analyzingId === tx.id ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                                               </button>
                                               <button
                                                  onClick={() => openDocument(tx.documentUrl!)}
                                                  className="p-2 bg-white dark:bg-slate-700 border border-slate-200/60 dark:border-slate-600 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-600 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                                                  title="PDF 보기"
                                               >
                                                  <ExternalLink size={16} />
                                               </button>
                                               <button
                                                  onClick={() => handleReplaceClick(tx.id)}
                                                  disabled={isUploading}
                                                  className="p-2 bg-white dark:bg-slate-700 border border-slate-200/60 dark:border-slate-600 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-600 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                                                  title="파일 교체"
                                               >
                                                  <RefreshCw size={16} />
                                               </button>
                                               <button
                                                  onClick={() => handleDeleteDocument(tx.id)}
                                                  className="p-2 bg-white dark:bg-slate-700 border border-slate-200/60 dark:border-slate-600 rounded-lg text-slate-400 hover:bg-red-50 dark:hover:bg-red-900/30 hover:text-red-600 hover:border-red-200 dark:hover:border-red-800 transition-colors"
                                                  title="삭제"
                                               >
                                                  <Trash2 size={16} />
                                               </button>
                                          </div>
                                      </td>
                                  </tr>
                                  );
                              })}
                          </tbody>
                      </table>
                  </div>
              </div>
          )}
        </div>
      ) : (
        <div className="space-y-6 animate-slide-up">
            <div className={`p-6 rounded-2xl shadow-sm border flex flex-col md:flex-row items-center justify-between gap-6 transition-colors ${viewMode === 'unregistered' ? 'bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-800/50' : 'bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800/50'}`}>
                <div className="flex items-center gap-4">
                    <div className={`p-3 bg-white dark:bg-slate-700 rounded-2xl shadow-sm ${viewMode === 'unregistered' ? 'text-red-600 dark:text-red-400' : 'text-blue-600 dark:text-blue-400'}`}>
                        {viewMode === 'unregistered' ? <ListFilter size={24} /> : <Calendar size={24} />}
                    </div>
                    <div>
                        <h3 className={`font-bold text-lg ${viewMode === 'unregistered' ? 'text-red-900 dark:text-red-300' : 'text-blue-900 dark:text-blue-300'}`}>
                            {viewMode === 'unregistered' ? '성적서 미등록 내역 전체' : '날짜별 일괄 등록'}
                        </h3>
                        <p className={`text-sm ${viewMode === 'unregistered' ? 'text-red-700/70 dark:text-red-400/70' : 'text-blue-700/70 dark:text-blue-400/70'}`}>
                            {viewMode === 'unregistered' ? '성적서가 등록되지 않은 모든 입고 내역입니다.' : '입고일을 선택하고 동일한 성적서를 공유하는 자재들을 선택하세요.'}
                        </p>
                    </div>
                </div>
                {viewMode === 'quick-reg' && (
                    <input
                        type="date"
                        value={targetDate}
                        onChange={(e) => setTargetDate(e.target.value)}
                        className="w-full md:w-48 px-4 py-3 rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-700 font-bold text-blue-900 dark:text-blue-300 focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
                    />
                )}
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700 overflow-hidden flex flex-col">
                <div className="p-5 border-b border-slate-200/60 dark:border-slate-700 flex justify-between items-center bg-slate-50/50 dark:bg-slate-700/50">
                    <div className="flex items-center gap-4">
                        <button onClick={toggleSelectAll} className="flex items-center gap-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                            {selectedTxIds.size > 0 && selectedTxIds.size === currentDisplayList.length ? <CheckSquare size={20} className="text-blue-600 dark:text-blue-400" /> : <Square size={20} />}
                            <span className="text-sm font-bold">전체 선택</span>
                        </button>
                    </div>

                    {selectedTxIds.size > 0 && (
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUploading}
                            className={`px-6 py-2.5 rounded-xl font-bold shadow-lg transition-all flex items-center gap-2 animate-scale-in text-white ${viewMode === 'unregistered' ? 'bg-red-600 shadow-red-500/30 hover:bg-red-700' : 'bg-blue-600 shadow-blue-500/30 hover:bg-blue-700'}`}
                        >
                            {isUploading ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
                            {selectedTxIds.size}개 품목 성적서 등록
                        </button>
                    )}
                </div>

                <div className="divide-y divide-slate-50 dark:divide-slate-700">
                    {currentDisplayList.length === 0 ? (
                        <div className="py-20 text-center">
                            <div className="inline-flex p-4 bg-slate-100 dark:bg-slate-700/50 rounded-full mb-4">
                                <Clock size={32} className="text-slate-300 dark:text-slate-500" />
                            </div>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">표시할 입고 내역이 없습니다.</p>
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">입고 처리 시 성적서가 여기에 표시됩니다.</p>
                        </div>
                    ) : (
                        currentDisplayList.map(tx => (
                            <div
                                key={tx.id}
                                onClick={() => toggleSelection(tx.id)}
                                className={`p-4 md:px-6 md:py-5 flex items-center gap-4 cursor-pointer transition-colors group ${selectedTxIds.has(tx.id) ? 'bg-brand-50/30 dark:bg-brand-500/25' : 'hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                            >
                                <div className={`transition-colors ${selectedTxIds.has(tx.id) ? 'text-blue-600 dark:text-blue-400' : 'text-slate-300 dark:text-slate-600 group-hover:text-slate-400 dark:group-hover:text-slate-500'}`}>
                                    {selectedTxIds.has(tx.id) ? <CheckSquare size={24} /> : <Square size={24} />}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <h4 className="font-bold text-slate-800 dark:text-slate-100 truncate mb-1">
                                        {tx.items.map(i => {
                                            const mat = materialMap.get(i.materialId);
                                            return mat ? `${mat.name} (${mat.spec})` : '미등록';
                                        }).join(', ')}
                                    </h4>
                                    <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                                        <span className="flex items-center gap-1 font-bold text-slate-400"><Calendar size={12}/> {new Date(tx.date).toLocaleDateString()}</span>
                                        <span className="flex items-center gap-1"><Users size={12}/> {getSupplierName(tx.supplierId)}</span>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
      )}

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        accept="application/pdf" 
        className="hidden" 
      />
    </div>
  );
};

export default DocumentManagement;
