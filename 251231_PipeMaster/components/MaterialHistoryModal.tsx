
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Material, Transaction, TransactionType, Supplier } from '../types';
import { X, History, ArrowDownLeft, ArrowUpRight, ShoppingCart, ArrowRightLeft, Calendar, Trash2, Filter, ChevronDown, RotateCcw, Clock, Image as ImageIcon, MapPin, HardHat, Users, ArrowRight, ZoomIn, ZoomOut } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface MaterialHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  material: Material | null;
  transactions: Transaction[];
  suppliers?: Supplier[]; 
  onDeleteTransaction?: (id: string) => void;
}

const MaterialHistoryModal: React.FC<MaterialHistoryModalProps> = ({ isOpen, onClose, material, transactions, suppliers = [], onDeleteTransaction }) => {
  const [filterType, setFilterType] = useState<TransactionType | 'ALL'>('ALL');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [viewImage, setViewImage] = useState<string | null>(null);

  // Image Viewer State
  const [zoomScale, setZoomScale] = useState(1);
  const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const imageContainerRef = useRef<HTMLDivElement>(null);

  const filterRef = useRef<HTMLDivElement>(null);

  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
        setFilterType('ALL');
        setIsFilterOpen(false);
        setViewImage(null);
    }
  }, [isOpen, material?.id]);

  useEffect(() => {
      if (viewImage) {
          setZoomScale(1);
          setPanPosition({ x: 0, y: 0 });
      }
  }, [viewImage]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setIsFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter transactions that include this material
  const relatedTransactions = useMemo(() => {
      if (!material) return [];
      return transactions.filter(tx => 
        tx.items.some(item => item.materialId === material.id) &&
        (filterType === 'ALL' || tx.type === filterType)
      ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()); // Descending order
  }, [transactions, material?.id, filterType]);

  if (!isOpen || !material) return null;

  const getSupplierName = (id?: string) => {
      if (!id) return null;
      return suppliers.find(s => s.id === id)?.name || id;
  };

  const getStockImpact = (type: TransactionType, quantity: number) => {
      switch(type) {
          case TransactionType.INBOUND:
          case TransactionType.RETURN:
              return { 
                  label: `+${quantity}`, 
                  colorClass: 'text-emerald-700 bg-emerald-50 border-emerald-200', 
                  textClass: 'text-emerald-600' 
              };
          case TransactionType.OUTBOUND:
              return { 
                  label: `-${quantity}`, 
                  colorClass: 'text-orange-700 bg-orange-50 border-orange-200', 
                  textClass: 'text-orange-600' 
              };
          case TransactionType.TRANSFER:
              return { 
                  label: `${quantity}`, 
                  colorClass: 'text-purple-700 bg-purple-50 border-purple-200', 
                  textClass: 'text-purple-600',
                  icon: <ArrowRight size={12} className="inline mx-0.5" />
              };
          case TransactionType.ORDER:
              return { 
                  label: `${quantity}`, 
                  colorClass: 'text-blue-700 bg-blue-50 border-blue-200', 
                  textClass: 'text-blue-600' 
              };
          default:
              return { 
                  label: `${quantity}`, 
                  colorClass: 'text-slate-700 bg-slate-50 border-slate-200', 
                  textClass: 'text-slate-600' 
              };
      }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      {/* Image Viewer Modal Overlay */}
      {viewImage && (
        <div className="fixed inset-0 z-70 bg-black/95 flex flex-col items-center justify-center p-4" onClick={() => setViewImage(null)}>
            <div 
                ref={imageContainerRef}
                className="relative w-full h-full flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing"
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => {
                    if(zoomScale > 1) {
                        setIsDragging(true);
                        dragStartRef.current = { x: e.clientX - panPosition.x, y: e.clientY - panPosition.y };
                    }
                }}
                onMouseMove={(e) => {
                    if(isDragging) {
                        setPanPosition({ x: e.clientX - dragStartRef.current.x, y: e.clientY - dragStartRef.current.y });
                    }
                }}
                onMouseUp={() => setIsDragging(false)}
                onMouseLeave={() => setIsDragging(false)}
                onTouchStart={(e) => {
                    if(zoomScale > 1) {
                        setIsDragging(true);
                        dragStartRef.current = { x: e.touches[0].clientX - panPosition.x, y: e.touches[0].clientY - panPosition.y };
                    }
                }}
                onTouchMove={(e) => {
                    if(isDragging) {
                        setPanPosition({ x: e.touches[0].clientX - dragStartRef.current.x, y: e.touches[0].clientY - dragStartRef.current.y });
                    }
                }}
                onTouchEnd={() => setIsDragging(false)}
                onWheel={(e) => {
                    e.stopPropagation();
                    if (!imageContainerRef.current) return;

                    const delta = e.deltaY > 0 ? -0.2 : 0.2;
                    const newScale = Math.min(Math.max(zoomScale + delta, 1), 5);
                    
                    if (newScale === 1) {
                        setZoomScale(1);
                        setPanPosition({ x: 0, y: 0 });
                        return;
                    }

                    // Mouse-centered zoom logic
                    const rect = imageContainerRef.current.getBoundingClientRect();
                    const mouseX = e.clientX - rect.left;
                    const mouseY = e.clientY - rect.top;
                    const centerX = rect.width / 2;
                    const centerY = rect.height / 2;
                    const relativeMouseX = mouseX - centerX;
                    const relativeMouseY = mouseY - centerY;

                    const scaleRatio = newScale / zoomScale;
                    const newPanX = relativeMouseX - (relativeMouseX - panPosition.x) * scaleRatio;
                    const newPanY = relativeMouseY - (relativeMouseY - panPosition.y) * scaleRatio;

                    setZoomScale(newScale);
                    setPanPosition({ x: newPanX, y: newPanY });
                }}
            >
                <img 
                    src={viewImage} 
                    alt="Evidence" 
                    className="max-w-full max-h-full object-contain transition-transform duration-100 ease-out"
                    style={{ 
                        transform: `translate(${panPosition.x}px, ${panPosition.y}px) scale(${zoomScale})`,
                    }}
                    draggable={false}
                />
            </div>
            
            <div className="absolute bottom-10 flex items-center gap-4 bg-white/10 backdrop-blur-md p-2 rounded-2xl border border-white/10 animate-slide-up" onClick={(e) => e.stopPropagation()}>
                <button 
                    onClick={() => {
                        const newScale = Math.max(zoomScale - 0.5, 1);
                        if (newScale === 1) {
                            setZoomScale(1);
                            setPanPosition({ x: 0, y: 0 });
                        } else {
                            const scaleRatio = newScale / zoomScale;
                            setZoomScale(newScale);
                            setPanPosition({ x: panPosition.x * scaleRatio, y: panPosition.y * scaleRatio });
                        }
                    }}
                    className="p-2 hover:bg-white/10 rounded-xl text-white transition-colors disabled:opacity-50"
                    disabled={zoomScale <= 1}
                >
                    <ZoomOut size={20} />
                </button>
                <span className="text-white text-xs font-mono w-8 text-center">{Math.round(zoomScale * 100)}%</span>
                <button 
                    onClick={() => {
                        const newScale = Math.min(zoomScale + 0.5, 5);
                        const scaleRatio = newScale / zoomScale;
                        setZoomScale(newScale);
                        setPanPosition({ x: panPosition.x * scaleRatio, y: panPosition.y * scaleRatio });
                    }}
                    className="p-2 hover:bg-white/10 rounded-xl text-white transition-colors disabled:opacity-50"
                    disabled={zoomScale >= 5}
                >
                    <ZoomIn size={20} />
                </button>
                <div className="w-px h-6 bg-white/20"></div>
                <button className="p-2 hover:bg-white/10 rounded-xl text-white/50 hover:text-white transition-colors" onClick={() => setViewImage(null)}>
                    <X size={20} />
                </button>
            </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[85vh] animate-scale-in">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900 rounded-t-2xl shrink-0">
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <History size={20} className="text-slate-500" />
              자재 이력 타임라인
            </h2>
            <div className="flex items-center gap-2 mt-1">
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{material.name}</span>
                <span className="text-xs text-slate-400">|</span>
                <span className="text-xs font-mono bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300">{material.spec}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors">
            <X size={20} className="text-slate-500" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 flex justify-between items-center shrink-0 relative z-10">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                총 <span className="text-slate-800 dark:text-slate-200 font-bold">{relatedTransactions.length}</span>건의 기록
            </div>
            <div className="relative" ref={filterRef}>
                <button
                    onClick={() => setIsFilterOpen(!isFilterOpen)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        filterType !== 'ALL' 
                        ? 'bg-brand-50 text-brand-700 border-brand-200' 
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                >
                    <Filter size={14} />
                    <span>{filterType === 'ALL' ? '전체 보기' : filterType}</span>
                    <ChevronDown size={12} className={`transition-transform ${isFilterOpen ? 'rotate-180' : ''}`} />
                </button>

                {isFilterOpen && (
                    <div className="absolute right-0 top-full mt-1 w-36 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden ring-1 ring-black/5 animate-scale-in origin-top-right">
                        <button
                            onClick={() => { setFilterType('ALL'); setIsFilterOpen(false); }}
                            className={`w-full text-left px-4 py-2.5 text-xs font-bold transition-colors ${
                                filterType === 'ALL' ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                            전체 보기
                        </button>
                        <div className="h-px bg-slate-100 my-0.5"></div>
                        {Object.values(TransactionType).map(t => (
                            <button
                                key={t}
                                onClick={() => { setFilterType(t); setIsFilterOpen(false); }}
                                className={`w-full text-left px-4 py-2.5 text-xs font-medium transition-colors flex items-center gap-2 ${
                                    filterType === t ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <span className={`w-1.5 h-1.5 rounded-full ${t === TransactionType.INBOUND ? 'bg-emerald-500' : t === TransactionType.OUTBOUND ? 'bg-orange-500' : t === TransactionType.ORDER ? 'bg-blue-500' : 'bg-slate-400'}`}></span>
                                {t}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>

        {/* Timeline Content */}
        <div className="p-0 overflow-y-auto flex-1 custom-scrollbar bg-slate-50/50 dark:bg-slate-900/50">
            {relatedTransactions.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-slate-400">
                    <div className="bg-slate-100 p-4 rounded-full mb-3">
                        <History size={32} className="opacity-40" />
                    </div>
                    <p className="text-sm font-medium">기록된 이력이 없습니다.</p>
                </div>
            ) : (
                <div className="p-5 space-y-0 relative">
                    {/* Vertical Timeline Line */}
                    <div className="absolute left-[39px] top-5 bottom-5 w-px bg-slate-200 dark:bg-slate-700"></div>

                    {relatedTransactions.map((tx, index) => {
                        const itemInfo = tx.items.find(i => i.materialId === material.id);
                        if (!itemInfo) return null;
                        
                        const impact = getStockImpact(tx.type, itemInfo.quantity);
                        const date = new Date(tx.date);
                        
                        return (
                            <div key={tx.id} className="relative pl-10 pb-6 last:pb-0 group">
                                {/* Timeline Dot */}
                                <div className={`absolute left-[35px] top-3 w-2.5 h-2.5 rounded-full border-2 border-white shadow-sm z-10 ${
                                    tx.type === '입고' || tx.type === '반납' ? 'bg-emerald-500' : 
                                    tx.type === '출고' ? 'bg-orange-500' : 
                                    tx.type === '발주' ? 'bg-blue-500' : 'bg-purple-500'
                                }`}></div>

                                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5">
                                    {/* Top Row: Date, Type, Quantity */}
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2">
                                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${impact.colorClass}`}>
                                                    {tx.type}
                                                </span>
                                                <span className="text-xs text-slate-400 font-mono flex items-center gap-1">
                                                    {date.toLocaleDateString()}
                                                    <span className="w-0.5 h-2.5 bg-slate-200"></span>
                                                    <Clock size={10} />
                                                    {date.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                                                </span>
                                            </div>
                                        </div>
                                        <div className={`text-base font-black ${impact.textClass} flex items-center`}>
                                            {impact.label} <span className="text-[10px] text-slate-400 font-normal ml-1 mt-1">{material.unit}</span>
                                        </div>
                                    </div>

                                    {/* Middle Row: Context Badges */}
                                    {(tx.projectName || tx.targetLocation || tx.supplierId) && (
                                        <div className="flex flex-wrap gap-2 mb-3">
                                            {tx.projectName && (
                                                <span className="inline-flex items-center gap-1 text-[10px] bg-orange-50 text-orange-700 px-2 py-1 rounded-md border border-orange-100 font-medium max-w-full truncate">
                                                    <HardHat size={12} /> {tx.projectName}
                                                </span>
                                            )}
                                            {tx.targetLocation && (
                                                <span className="inline-flex items-center gap-1 text-[10px] bg-purple-50 text-purple-700 px-2 py-1 rounded-md border border-purple-100 font-medium max-w-full truncate">
                                                    <MapPin size={12} /> {tx.targetLocation}
                                                </span>
                                            )}
                                            {tx.supplierId && (
                                                <span className="inline-flex items-center gap-1 text-[10px] bg-blue-50 text-blue-700 px-2 py-1 rounded-md border border-blue-100 font-medium max-w-full truncate">
                                                    <Users size={12} /> {getSupplierName(tx.supplierId)}
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    {/* Bottom Row: Note & Actions */}
                                    <div className="flex justify-between items-center pt-2 border-t border-slate-50 dark:border-slate-700 mt-1">
                                        <div className="text-xs text-slate-500 italic truncate flex-1 pr-4">
                                            {tx.note ? `"${tx.note}"` : <span className="opacity-30 text-[10px]">메모 없음</span>}
                                        </div>
                                        <div className="flex gap-1 shrink-0">
                                            {tx.imageUrl && (
                                                <button 
                                                    onClick={() => setViewImage(tx.imageUrl || null)} 
                                                    className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors border border-transparent hover:border-blue-100" 
                                                    title="사진 보기"
                                                >
                                                    <ImageIcon size={14} />
                                                </button>
                                            )}
                                            {onDeleteTransaction && (
                                                <button 
                                                    onClick={() => {
                                                        if(window.confirm('이 기록을 삭제하시겠습니까?')) onDeleteTransaction(tx.id);
                                                    }} 
                                                    className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
                                                    title="이력 삭제"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default MaterialHistoryModal;
