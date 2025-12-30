
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, Package, ShoppingCart, ArrowUpRight, ArrowDownLeft, ArrowRightLeft, Users, LayoutDashboard, History, ArrowRight, X, Phone } from 'lucide-react';
import { Material, Supplier, TransactionType } from '../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  materials: Material[];
  suppliers: Supplier[];
  onNavigate: (tab: 'dashboard' | 'inventory' | 'orders' | 'history' | 'suppliers') => void;
  onAction: (type: TransactionType) => void;
  onSelectMaterial: (material: Material) => void;
}

type CommandItemType = 'nav' | 'action' | 'material' | 'supplier';

interface CommandItem {
  id: string;
  type: CommandItemType;
  label: string;
  subLabel?: string;
  icon: React.ReactNode;
  action: () => void;
  keywords: string[];
}

const CommandPalette: React.FC<CommandPaletteProps> = ({ 
  isOpen, 
  onClose, 
  materials, 
  suppliers, 
  onNavigate, 
  onAction, 
  onSelectMaterial 
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Reset when opened
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Generate Items List
  const items: CommandItem[] = useMemo(() => {
    const list: CommandItem[] = [];

    // 1. Navigation
    list.push({ id: 'nav-dash', type: 'nav', label: '대시보드 이동', icon: <LayoutDashboard size={18} />, action: () => onNavigate('dashboard'), keywords: ['dashboard', 'home', '메인'] });
    list.push({ id: 'nav-inv', type: 'nav', label: '자재 현황 이동', icon: <Package size={18} />, action: () => onNavigate('inventory'), keywords: ['inventory', 'stock', '재고'] });
    list.push({ id: 'nav-ord', type: 'nav', label: '발주 관리 이동', icon: <ShoppingCart size={18} />, action: () => onNavigate('orders'), keywords: ['order', 'purchase', '발주'] });
    list.push({ id: 'nav-hist', type: 'nav', label: '입출고 이력 이동', icon: <History size={18} />, action: () => onNavigate('history'), keywords: ['history', 'log', '기록'] });
    list.push({ id: 'nav-sup', type: 'nav', label: '거래처 관리 이동', icon: <Users size={18} />, action: () => onNavigate('suppliers'), keywords: ['supplier', 'vendor', '업체'] });

    // 2. Actions
    list.push({ id: 'act-out', type: 'action', label: '출고(사용) 등록', icon: <ArrowDownLeft size={18} className="text-orange-500"/>, action: () => onAction(TransactionType.OUTBOUND), keywords: ['outbound', 'use', '불출', '사용'] });
    list.push({ id: 'act-in', type: 'action', label: '입고 등록', icon: <ArrowUpRight size={18} className="text-green-500"/>, action: () => onAction(TransactionType.INBOUND), keywords: ['inbound', 'receive', '입고'] });
    list.push({ id: 'act-ord', type: 'action', label: '발주 신청', icon: <ShoppingCart size={18} className="text-blue-500"/>, action: () => onAction(TransactionType.ORDER), keywords: ['order', 'buy', '구매'] });
    list.push({ id: 'act-mov', type: 'action', label: '재고 이동', icon: <ArrowRightLeft size={18} className="text-purple-500"/>, action: () => onAction(TransactionType.TRANSFER), keywords: ['transfer', 'move', '이동'] });

    // 3. Materials
    materials.forEach(m => {
        list.push({
            id: `mat-${m.id}`,
            type: 'material',
            label: m.name,
            subLabel: `${m.spec} | 재고: ${m.quantity}${m.unit}`,
            icon: <Package size={16} className="text-slate-400" />,
            action: () => onSelectMaterial(m),
            keywords: [m.name, m.spec, m.category]
        });
    });

    // 4. Suppliers
    suppliers.forEach(s => {
        list.push({
            id: `sup-${s.id}`,
            type: 'supplier',
            label: s.name,
            subLabel: s.contactPerson ? `${s.contactPerson} (${s.phone})` : s.phone,
            icon: <Users size={16} className="text-slate-400" />,
            action: () => onNavigate('suppliers'), // Simple nav for now
            keywords: [s.name, s.contactPerson, s.phone].filter(Boolean) as string[]
        });
    });

    return list;
  }, [materials, suppliers, onNavigate, onAction, onSelectMaterial]);

  // Filter Items
  const filteredItems = useMemo(() => {
      if (!query) return items.slice(0, 10); // Default showing top items
      const lowerQuery = query.toLowerCase();
      return items.filter(item => {
          return item.label.toLowerCase().includes(lowerQuery) || 
                 item.subLabel?.toLowerCase().includes(lowerQuery) ||
                 item.keywords.some(k => k.toLowerCase().includes(lowerQuery));
      }).slice(0, 20); // Limit results
  }, [query, items]);

  // Handle Keyboard
  useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
          if (!isOpen) return;

          if (e.key === 'ArrowDown') {
              e.preventDefault();
              setSelectedIndex(prev => Math.min(prev + 1, filteredItems.length - 1));
          } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setSelectedIndex(prev => Math.max(prev - 1, 0));
          } else if (e.key === 'Enter') {
              e.preventDefault();
              if (filteredItems[selectedIndex]) {
                  filteredItems[selectedIndex].action();
                  onClose();
              }
          } else if (e.key === 'Escape') {
              onClose();
          }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredItems, selectedIndex, onClose]);

  // Adjust scroll
  useEffect(() => {
      if (listRef.current) {
          const selectedElement = listRef.current.children[selectedIndex] as HTMLElement;
          if (selectedElement) {
              selectedElement.scrollIntoView({ block: 'nearest' });
          }
      }
  }, [selectedIndex]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-start justify-center pt-[15vh] p-4">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity" onClick={onClose} />
      
      <div className="relative w-full max-w-xl bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col animate-scale-in ring-1 ring-slate-900/5">
        <div className="flex items-center border-b border-slate-100 px-4 py-3">
            <Search className="text-slate-400 w-5 h-5 mr-3" />
            <input 
                ref={inputRef}
                type="text" 
                value={query}
                onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
                className="flex-1 text-lg outline-none placeholder:text-slate-400 text-slate-800"
                placeholder="어떤 작업을 하시겠습니까? (자재, 거래처, 메뉴 검색)"
                autoComplete="off"
            />
            <div className="hidden md:flex items-center gap-1">
                <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-bold text-slate-400 bg-slate-100 border border-slate-200 rounded">ESC</kbd>
            </div>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 custom-scrollbar" ref={listRef}>
            {filteredItems.length === 0 ? (
                <div className="py-8 text-center text-slate-500 text-sm">
                    검색 결과가 없습니다.
                </div>
            ) : (
                filteredItems.map((item, idx) => (
                    <button
                        key={item.id}
                        onClick={() => { item.action(); onClose(); }}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                            idx === selectedIndex ? 'bg-blue-50 text-blue-900' : 'text-slate-700 hover:bg-slate-50'
                        }`}
                    >
                        <div className={`flex items-center justify-center w-8 h-8 rounded-lg shrink-0 ${
                            idx === selectedIndex ? 'bg-white shadow-sm' : 'bg-slate-100'
                        }`}>
                            {item.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="font-medium flex items-center gap-2">
                                {item.label}
                                {item.type === 'action' && idx === selectedIndex && <ArrowRight size={14} className="opacity-50" />}
                            </div>
                            {item.subLabel && (
                                <div className={`text-xs truncate ${idx === selectedIndex ? 'text-blue-600/70' : 'text-slate-400'}`}>
                                    {item.subLabel}
                                </div>
                            )}
                        </div>
                        {item.type === 'nav' && idx === selectedIndex && <span className="text-[10px] font-bold uppercase tracking-wider opacity-50">Go To</span>}
                        {item.type === 'action' && idx === selectedIndex && <span className="text-[10px] font-bold uppercase tracking-wider opacity-50">Run</span>}
                    </button>
                ))
            )}
        </div>
        
        <div className="bg-slate-50 border-t border-slate-100 px-4 py-2 text-[10px] text-slate-400 flex justify-between items-center">
            <span>
                <strong>↑↓</strong> 이동
                <span className="mx-2">·</span>
                <strong>Enter</strong> 선택
            </span>
            <span>Command Palette</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
